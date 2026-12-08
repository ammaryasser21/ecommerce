import { Injectable, InternalServerErrorException } from '@nestjs/common';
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

    if (input.discountPercent && input.discountPercent > 0) {
      const coupon = await this.createCoupon({
        name: input.orderId,
        percent_off: input.discountPercent,
        currency,
      });
      discounts = [{ coupon: coupon.id }];
    }

    const session = await stripe.checkout.sessions.create({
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
    });

    return {
      sessionId: session.id,
      url: session.url,
    };
  }

  async createCoupon({
    name,
    percent_off,
    currency,
  }: {
    name: string;
    percent_off: number;
    currency: string;
  }): Promise<Stripe.Coupon> {
    const stripe = this.getClient();
    return stripe.coupons.create({
      percent_off,
      name: `Discount ${name}`,
      duration: 'once',
      currency: currency.toLowerCase(),
    });
  }

  async refundPayment(paymentIntentId: string) {
    const stripe = this.getClient();
    return stripe.refunds.create({
      payment_intent: paymentIntentId,
    });
  }
}
