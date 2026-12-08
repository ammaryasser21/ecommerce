import { Module } from '@nestjs/common';
import { StripeService } from './stripe.service.js';
import { PaymobService } from './paymob.service.js';

@Module({
  providers: [StripeService, PaymobService],
  exports: [StripeService, PaymobService],
})
export class PaymentModule {}
