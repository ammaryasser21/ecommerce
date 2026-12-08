import {
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface PaymobBillingData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
}

export interface CreatePaymobSessionInput {
  orderId: string;
  amount: number;
  currency: string;
  billing: PaymobBillingData;
}

@Injectable()
export class PaymobService {
  private readonly baseUrl = 'https://accept.paymob.com/api';

  constructor(private readonly configService: ConfigService) {}

  private getConfig() {
    const apiKey = this.configService.get<string>('PAYMOB_API_KEY');
    const integrationId = this.configService.get<string>(
      'PAYMOB_INTEGRATION_ID',
    );
    const iframeId = this.configService.get<string>('PAYMOB_IFRAME_ID');

    if (!apiKey || !integrationId || !iframeId) {
      throw new InternalServerErrorException(
        'PAYMOB_API_KEY, PAYMOB_INTEGRATION_ID, and PAYMOB_IFRAME_ID must be configured in environment variables',
      );
    }

    return {
      apiKey,
      integrationId: Number(integrationId),
      iframeId,
    };
  }

  private async authenticate(apiKey: string): Promise<string> {
    const res = await fetch(`${this.baseUrl}/auth/tokens`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: apiKey }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new InternalServerErrorException(
        `Paymob authentication failed: ${errorText}`,
      );
    }

    const data = (await res.json()) as { token: string };
    return data.token;
  }

  private async registerOrder(params: {
    authToken: string;
    amountCents: number;
    currency: string;
    merchantOrderId: string;
  }): Promise<number> {
    const res = await fetch(`${this.baseUrl}/ecommerce/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        auth_token: params.authToken,
        delivery_needed: 'false',
        amount_cents: String(params.amountCents),
        currency: params.currency.toUpperCase(),
        merchant_order_id: params.merchantOrderId,
        items: [],
      }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new InternalServerErrorException(
        `Paymob order registration failed: ${errorText}`,
      );
    }

    const data = (await res.json()) as { id: number };
    return data.id;
  }

  private async generatePaymentKey(params: {
    authToken: string;
    amountCents: number;
    currency: string;
    paymobOrderId: number;
    integrationId: number;
    billing: PaymobBillingData;
  }): Promise<string> {
    const res = await fetch(`${this.baseUrl}/acceptance/payment_keys`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        auth_token: params.authToken,
        amount_cents: String(params.amountCents),
        expiration: 3600,
        order_id: params.paymobOrderId,
        currency: params.currency.toUpperCase(),
        integration_id: params.integrationId,
        billing_data: {
          apartment: 'NA',
          email: params.billing.email,
          floor: 'NA',
          first_name: params.billing.firstName || 'Customer',
          street: params.billing.address || 'NA',
          building: 'NA',
          phone_number: params.billing.phone || 'NA',
          shipping_method: 'NA',
          postal_code: 'NA',
          city: 'Cairo',
          country: 'EG',
          last_name: params.billing.lastName || 'User',
          state: 'NA',
        },
      }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new InternalServerErrorException(
        `Paymob payment key generation failed: ${errorText}`,
      );
    }

    const data = (await res.json()) as { token: string };
    return data.token;
  }

  async createCheckoutSession(input: CreatePaymobSessionInput) {
    const { apiKey, integrationId, iframeId } = this.getConfig();
    const amountCents = Math.round(input.amount * 100);

    const authToken = await this.authenticate(apiKey);
    const paymobOrderId = await this.registerOrder({
      authToken,
      amountCents,
      currency: input.currency,
      merchantOrderId: `${input.orderId}-${Date.now()}`,
    });

    const paymentToken = await this.generatePaymentKey({
      authToken,
      amountCents,
      currency: input.currency,
      paymobOrderId,
      integrationId,
      billing: input.billing,
    });

    const url = `${this.baseUrl}/acceptance/iframes/${iframeId}?payment_token=${paymentToken}`;

    return {
      paymobOrderId,
      paymentToken,
      url,
    };
  }
}
