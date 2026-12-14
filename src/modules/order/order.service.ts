import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Types, type Connection } from 'mongoose';
import type Stripe from 'stripe';
import { OrderRepository } from '../../repository/order.repository.js';
import { CartRepository } from '../../repository/cart.repository.js';
import { CouponRepository } from '../../repository/coupon.repository.js';
import { ProductRepository } from '../../repository/product.repository.js';
import { StripeService } from '../../common/modules/payment/stripe.service.js';
import type { UserHydratedDocument } from '../../models/user.model.js';
import type { CouponHydratedDocument } from '../../models/coupon.model.js';
import {
  CouponDiscountType,
  type ICoupon,
} from '../../common/interface/coupon.interface.js';
import type { IProduct } from '../../common/interface/product.interface.js';
import {
  OrderStatus,
  PaymentMethodsEnum,
  type IOrderProduct,
} from '../../common/interface/order.interface.js';
import { CreateOrderDto } from './dto/create-order.dto.js';

@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name);

  constructor(
    @InjectConnection() private readonly connection: Connection,
    private readonly orderRepo: OrderRepository,
    private readonly cartRepo: CartRepository,
    private readonly couponRepo: CouponRepository,
    private readonly productRepo: ProductRepository,
    private readonly stripeService: StripeService,
  ) {}

  async create(createOrderDto: CreateOrderDto, user: UserHydratedDocument) {
    const userId = user._id;
    const session = await this.connection.startSession();

    try {
      return await session.withTransaction(async () => {
        // 1. Atomically claim and clear the user's cart to prevent duplicate concurrent checkouts
        const cart = await this.cartRepo.findOneAndUpdate(
          {
            createdBy: userId,
            'products.0': { $exists: true },
          },
          {
            $set: { products: [] },
          },
          {
            new: false,
            session,
          },
        );

        if (!cart || cart.products.length === 0) {
          throw new BadRequestException('Cart is empty');
        }

        // 2. Atomically claim the coupon (if provided) so the same user cannot redeem it twice concurrently
        let coupon: CouponHydratedDocument | null = null;
        if (createOrderDto.coupon) {
          const now = new Date();

          coupon = await this.couponRepo.findOneAndUpdate(
            {
              code: createOrderDto.coupon,
              start_date: { $lte: now },
              end_date: { $gte: now },
              DeletedAt: { $exists: false },
              'usedBy.userId': { $ne: userId },
            },
            {
              $push: {
                usedBy: { userId, usedAt: now },
              },
            },
            { session },
          );

          if (!coupon) {
            const existingCoupon = await this.couponRepo.findOne(
              {
                code: createOrderDto.coupon,
                start_date: { $lte: now },
                end_date: { $gte: now },
                DeletedAt: { $exists: false },
              },
              undefined,
              { session },
            );

            throw new BadRequestException(
              existingCoupon
                ? 'Coupon is already used'
                : 'Invalid or expired coupon',
            );
          }
        }

        // 3. Sort products by ID to prevent lock-order deadlocks, then atomically decrement stock
        const sortedProducts = [...cart.products].sort((a, b) =>
          a.product_id.toString().localeCompare(b.product_id.toString()),
        );

        const orderProducts: IOrderProduct[] = [];
        let totalPrice = 0;

        for (const item of sortedProducts) {
          const updatedProduct = await this.productRepo.findOneAndUpdate(
            {
              _id: item.product_id,
              DeletedAt: { $exists: false },
              stock: { $gte: item.quantity },
            },
            {
              $inc: { stock: -item.quantity },
            },
            { session },
          );

          if (!updatedProduct) {
            throw new BadRequestException(
              `Product ${item.product_id.toString()} does not exist or has insufficient stock`,
            );
          }

          const unitPrice = updatedProduct.final_price ?? updatedProduct.price;
          const lineTotal = item.quantity * unitPrice;

          orderProducts.push({
            product_id: updatedProduct._id,
            quantity: item.quantity,
            price: unitPrice,
            totalPrice: lineTotal,
          });

          totalPrice += lineTotal;
        }

        // 4. Calculate discount and final price
        let discountPercent = 0;
        let finalPrice = totalPrice;

        if (coupon) {
          if (coupon.type === CouponDiscountType.PERCENTAGE) {
            discountPercent = coupon.discount;
            finalPrice = Math.max(
              0,
              totalPrice - (totalPrice * coupon.discount) / 100,
            );
          } else {
            finalPrice = Math.max(0, totalPrice - coupon.discount);
            discountPercent =
              totalPrice > 0
                ? Math.min(
                    100,
                    Number(((coupon.discount / totalPrice) * 100).toFixed(2)),
                  )
                : 0;
          }
        }

        // 5. Create the order within the same transaction (auto-rolls back everything on any failure)
        const order = await this.orderRepo.create(
          {
            userId,
            couponId: coupon?._id,
            phone: createOrderDto.phone,
            address: createOrderDto.address,
            note: createOrderDto.note,
            totalPrice,
            discountPercent,
            finalPrice,
            status:
              createOrderDto.payment_method === PaymentMethodsEnum.CASH
                ? OrderStatus.PLACED
                : OrderStatus.PENDING,
            products: orderProducts,
            payment_method: createOrderDto.payment_method,
            currency: createOrderDto.currency,
          },
          { session },
        );

        return {
          message: 'Order created successfully',
          data: order,
        };
      });
    } finally {
      await session.endSession();
    }
  }

  async confirmOrder(orderId: string) {
    const order = await this.orderRepo.findOneAndUpdate(
      {
        _id: orderId,
        status: OrderStatus.PENDING,
        DeletedAt: { $exists: false },
      },
      {
        status: OrderStatus.PLACED,
      },
    );

    if (!order) {
      throw new BadRequestException('Order not found or cannot be confirmed');
    }

    return {
      message: 'Order confirmed successfully',
      data: order,
    };
  }

  async checkOutPayment(orderId: string, user: UserHydratedDocument) {
    const order = await this.orderRepo.findOne(
      {
        _id: orderId,
        userId: user._id,
        DeletedAt: { $exists: false },
        paidAt: { $exists: false },
      },
      undefined,
      {
        populate: [
          {
            path: 'products.product_id',
            select: 'name description',
          },
          {
            path: 'couponId',
            select: 'type discount',
          },
        ],
      },
    );

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException('Only pending orders can be checked out');
    }

    if (order.payment_method === PaymentMethodsEnum.CASH) {
      throw new BadRequestException(
        'Cash orders do not require online payment checkout',
      );
    }

    if (order.payment_method === PaymentMethodsEnum.STRIPE) {
      // Reuse existing open Stripe Checkout Session to prevent duplicate sessions
      if (order.intentId?.startsWith('cs_')) {
        try {
          const existingSession =
            await this.stripeService.retrieveCheckoutSession(order.intentId);
          if (existingSession.status === 'open' && existingSession.url) {
            return {
              message: 'Stripe checkout session retrieved',
              data: {
                provider: PaymentMethodsEnum.STRIPE,
                sessionId: existingSession.id,
                url: existingSession.url,
              },
            };
          }
        } catch {
          // Session not found or inaccessible; fall through to create a new one
        }
      }

      const lineItems = order.products.map((item) => {
        const populated = item.product_id as Partial<IProduct>;
        return {
          name: populated?.name ?? 'Product',
          description: populated?.description,
          unitAmount: item.price,
          quantity: item.quantity,
        };
      });

      const populatedCoupon = order.couponId as Partial<ICoupon> | undefined;
      const isFixedCoupon = populatedCoupon?.type === CouponDiscountType.FIXED;
      const discountAmount = isFixedCoupon
        ? Math.max(0, Number((order.totalPrice - order.finalPrice).toFixed(2)))
        : undefined;

      const session = await this.stripeService.createCheckoutSession({
        orderId: order._id.toString(),
        customerEmail: user.email,
        currency: order.currency,
        lineItems,
        discountPercent: isFixedCoupon ? undefined : order.discountPercent,
        discountAmount,
      });

      await this.orderRepo.updateOne(
        { _id: order._id },
        { intentId: session.sessionId },
      );

      return {
        message: 'Stripe checkout session created',
        data: {
          provider: PaymentMethodsEnum.STRIPE,
          sessionId: session.sessionId,
          url: session.url,
        },
      };
    }

    throw new BadRequestException('Unsupported payment method');
  }

  async handleStripeWebhook(
    rawBody: Buffer | undefined,
    signature: string | undefined,
  ) {
    if (!rawBody || !signature) {
      throw new BadRequestException(
        'Missing raw request body or stripe-signature header',
      );
    }

    const event = this.stripeService.constructWebhookEvent(rawBody, signature);

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const orderId = session.metadata?.orderId;

        if (!orderId || session.payment_status !== 'paid') {
          break;
        }

        const order = await this.orderRepo.findOne({
          _id: orderId,
          status: OrderStatus.PENDING,
          paidAt: { $exists: false },
        });

        if (!order) {
          break;
        }

        // Defense-in-depth: verify paid amount and currency match the stored order
        const expectedAmountCents = Math.round(order.finalPrice * 100);
        const expectedCurrency = order.currency.toLowerCase();

        if (
          session.amount_total !== expectedAmountCents ||
          session.currency?.toLowerCase() !== expectedCurrency
        ) {
          this.logger.error(
            `Stripe webhook mismatch for order ${orderId}: expected ${expectedAmountCents} ${expectedCurrency}, got ${session.amount_total} ${session.currency}`,
          );
          throw new BadRequestException(
            'Payment amount or currency does not match order',
          );
        }

        const paymentIntentId =
          typeof session.payment_intent === 'string'
            ? session.payment_intent
            : session.payment_intent?.id;

        await this.orderRepo.findOneAndUpdate(
          {
            _id: orderId,
            status: OrderStatus.PENDING,
            paidAt: { $exists: false },
          },
          {
            status: OrderStatus.PLACED,
            paidAt: new Date(),
            ...(paymentIntentId ? { intentId: paymentIntentId } : {}),
          },
        );
        break;
      }

      case 'checkout.session.expired': {
        const session = event.data.object as Stripe.Checkout.Session;
        const orderId = session.metadata?.orderId;
        if (!orderId) break;

        const dbSession = await this.connection.startSession();
        try {
          await dbSession.withTransaction(async () => {
            const expiredOrder = await this.orderRepo.findOneAndUpdate(
              {
                _id: orderId,
                status: OrderStatus.PENDING,
                paidAt: { $exists: false },
              },
              {
                status: OrderStatus.CANCELLED,
              },
              { session: dbSession },
            );

            if (!expiredOrder) return;

            for (const item of expiredOrder.products) {
              await this.productRepo.findOneAndUpdate(
                { _id: item.product_id },
                { $inc: { stock: item.quantity } },
                { session: dbSession },
              );
            }

            if (expiredOrder.couponId) {
              const couponObjectId =
                expiredOrder.couponId instanceof Types.ObjectId
                  ? expiredOrder.couponId
                  : expiredOrder.couponId._id;

              if (couponObjectId) {
                await this.couponRepo.findOneAndUpdate(
                  { _id: couponObjectId },
                  { $pull: { usedBy: { userId: expiredOrder.userId } } },
                  { session: dbSession },
                );
              }
            }
          });
        } finally {
          await dbSession.endSession();
        }
        break;
      }

      case 'charge.refunded': {
        const charge = event.data.object as Stripe.Charge;
        const paymentIntentId =
          typeof charge.payment_intent === 'string'
            ? charge.payment_intent
            : charge.payment_intent?.id;

        if (paymentIntentId) {
          await this.orderRepo.findOneAndUpdate(
            {
              intentId: paymentIntentId,
              refundedAt: { $exists: false },
            },
            {
              refundedAt: new Date(),
              status: OrderStatus.CANCELLED,
            },
          );
        }
        break;
      }

      default:
        break;
    }

    return { received: true };
  }
}
