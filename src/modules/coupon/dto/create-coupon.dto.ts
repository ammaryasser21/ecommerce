import { Type } from 'class-transformer';
import {
  IsDate,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsString,
  Min,
} from 'class-validator';
import { CouponDiscountType } from '../../../common/interface/coupon.interface.js';
import { IsValidCouponDiscount } from '../../../common/decorators/coupon-discount.decorator.js';
import { IsValidDate } from '../../../common/decorators/valid-date.decorator.js';

export class CreateCouponDto {
  @IsString()
  @IsNotEmpty()
  code: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsNotEmpty()
  @IsValidCouponDiscount()
  discount: number;

  @IsEnum(CouponDiscountType)
  type: CouponDiscountType;

  @Type(() => Date)
  @IsDate()
  @IsValidDate('now')
  start_date: Date;

  @Type(() => Date)
  @IsDate()
  @IsValidDate('start_date')
  end_date: Date;
}
