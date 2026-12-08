import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';
import { OrderRepository } from '../../repository/order.repository.js';
import { CartRepository } from '../../repository/cart.repository.js';
import { CouponRepository } from '../../repository/coupon.repository.js';
import { ProductRepository } from '../../repository/product.repository.js';
import { StripeService } from '../../common/modules/payment/stripe.service.js';
import { PaymobService } from '../../common/modules/payment/paymob.service.js';
import type { UserHydratedDocument } from '../../models/user.model.js';
import type { CouponHydratedDocument } from '../../models/coupon.model.js';
import { CouponDiscountType } from '../../common/interface/coupon.interface.js';
import type { IProduct } from '../../common/interface/product.interface.js';
import {
  OrderStatus,
  PaymentMethodsEnum,
  type IOrderProduct,
} from '../../common/interface/order.interface.js';
import { CreateOrderDto } from './dto/create-order.dto.js';

@Injectable()
export class OrderService {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    private readonly orderRepo: OrderRepository,
    private readonly cartRepo: CartRepository,
    private readonly couponRepo: CouponRepository,
    private readonly productRepo: ProductRepository,
    private readonly stripeService: StripeService,
    private readonly paymobService: PaymobService,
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
        populate: {
          path: 'products.product_id',
          select: 'name description',
        },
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
      const lineItems = order.products.map((item) => {
        const populated = item.product_id as Partial<IProduct>;
        return {
          name: populated?.name ?? 'Product',
          description: populated?.description,
          unitAmount: item.price,
          quantity: item.quantity,
        };
      });

      const session = await this.stripeService.createCheckoutSession({
        orderId: order._id.toString(),
        customerEmail: user.email,
        currency: order.currency,
        lineItems,
        discountPercent: order.discountPercent,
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

    if (order.payment_method === PaymentMethodsEnum.PAYMOB) {
      const session = await this.paymobService.createCheckoutSession({
        orderId: order._id.toString(),
        amount: order.finalPrice,
        currency: order.currency,
        billing: {
          firstName: user.fname,
          lastName: user.lname,
          email: user.email,
          phone: order.phone,
          address: order.address,
        },
      });

      await this.orderRepo.updateOne(
        { _id: order._id },
        { intentId: String(session.paymobOrderId) },
      );

      return {
        message: 'Paymob checkout session created',
        data: {
          provider: PaymentMethodsEnum.PAYMOB,
          paymobOrderId: session.paymobOrderId,
          url: session.url,
        },
      };
    }

    throw new BadRequestException('Unsupported payment method');
  }
}
