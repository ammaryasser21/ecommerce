import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import {
  PaymentCurrencyEnum,
  PaymentMethodsEnum,
} from '../../../common/interface/order.interface.js';

export class CreateOrderDto {
  @IsString()
  @IsNotEmpty()
  address: string;

  @IsString()
  @IsNotEmpty()
  phone: string;

  @IsString()
  @IsOptional()
  note?: string;

  @IsString()
  @IsOptional()
  coupon?: string;

  @IsEnum(PaymentMethodsEnum)
  payment_method: PaymentMethodsEnum;

  @IsEnum(PaymentCurrencyEnum)
  currency: PaymentCurrencyEnum;
}
