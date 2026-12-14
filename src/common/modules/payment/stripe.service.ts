import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';

export interface StripeCheckoutLineItem {
  name: string;
  description?: string;
  unitAmount: number;
  quantity: number;
}

export interface CreateStripeSessionInput {
  orderId: string;
  customerEmail: string;
  currency: string;
  lineItems: StripeCheckoutLineItem[];
  discountPercent?: number;
  discountAmount?: number;
  metadata?: Record<string, string>;
}

@Injectable()
export class StripeService {
  private stripeClient: Stripe | null = null;

  constructor(private readonly configService: ConfigService) {}

  private getClient(): Stripe {
    if (!this.stripeClient) {
      const secretKey = this.configService.get<string>('STRIPE_SECRET_KEY');
      if (!secretKey) {
        throw new InternalServerErrorException(
          'STRIPE_SECRET_KEY is not configured in environment variables',
        );
      }
      this.stripeClient = new Stripe(secretKey);
    }
    return this.stripeClient;
  }

  async createCheckoutSession(input: CreateStripeSessionInput) {
    const stripe = this.getClient();
    const currency = input.currency.toLowerCase();

    const successUrl =
      this.configService.get<string>('STRIPE_SUCCESS_URL') ??
      'http://localhost:5000/order/payment/success?session_id={CHECKOUT_SESSION_ID}';
    const cancelUrl =
      this.configService.get<string>('STRIPE_CANCEL_URL') ??
      'http://localhost:5000/order/payment/cancel';

    let discounts: Stripe.Checkout.SessionCreateParams.Discount[] | undefined;

    if (input.discountAmount && input.discountAmount > 0) {
      const coupon = await this.createCoupon({
        name: input.orderId,
        amount_off: Math.round(input.discountAmount * 100),
        currency,
      });
      discounts = [{ coupon: coupon.id }];
    } else if (input.discountPercent && input.discountPercent > 0) {
      const coupon = await this.createCoupon({
        name: input.orderId,
        percent_off: input.discountPercent,
        currency,
      });
      discounts = [{ coupon: coupon.id }];
    }

    const session = await stripe.checkout.sessions.create(
      {
        mode: 'payment',
        customer_email: input.customerEmail,
        line_items: input.lineItems.map((item) => ({
          quantity: item.quantity,
          price_data: {
            currency,
            unit_amount: Math.round(item.unitAmount * 100),
            product_data: {
              name: item.name,
              ...(item.description ? { description: item.description } : {}),
            },
          },
        })),
        discounts,
        metadata: {
          orderId: input.orderId,
          ...input.metadata,
        },
        success_url: successUrl,
        cancel_url: cancelUrl,
      },
      {
        idempotencyKey: `checkout-${input.orderId}`,
      },
    );

    return {
      sessionId: session.id,
      url: session.url,
    };
  }

  async retrieveCheckoutSession(
    sessionId: string,
  ): Promise<Stripe.Checkout.Session> {
    const stripe = this.getClient();
    return stripe.checkout.sessions.retrieve(sessionId);
  }

  async createCoupon({
    name,
    percent_off,
    amount_off,
    currency,
  }: {
    name: string;
    percent_off?: number;
    amount_off?: number;
    currency: string;
  }): Promise<Stripe.Coupon> {
    const stripe = this.getClient();
    const normalizedCurrency = currency.toLowerCase();

    if (amount_off && amount_off > 0) {
      return stripe.coupons.create({
        amount_off,
        currency: normalizedCurrency,
        name: `Discount ${name}`,
        duration: 'once',
      });
    }

    return stripe.coupons.create({
      percent_off,
      name: `Discount ${name}`,
      duration: 'once',
      currency: normalizedCurrency,
    });
  }

  constructWebhookEvent(rawBody: Buffer, signature: string): Stripe.Event {
    const stripe = this.getClient();
    const webhookSecret = this.configService.get<string>(
      'STRIPE_WEBHOOK_SECRET',
    );

    if (!webhookSecret) {
      throw new InternalServerErrorException(
        'STRIPE_WEBHOOK_SECRET is not configured in environment variables',
      );
    }

    try {
      return stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Invalid webhook signature';
      throw new BadRequestException(`Webhook Error: ${message}`);
    }
  }

  async refundPayment(paymentIntentId: string) {
    const stripe = this.getClient();
    return stripe.refunds.create({
      payment_intent: paymentIntentId,
    });
  }
}
