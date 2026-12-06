import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { CouponDiscountType } from '../interface/coupon.interface.js';

@ValidatorConstraint({ name: 'CouponDiscount', async: false })
export class CouponDiscount implements ValidatorConstraintInterface {
  validate(value: number, args: ValidationArguments) {
    const discountType = (args.object as { type?: CouponDiscountType }).type;
    if (discountType === CouponDiscountType.PERCENTAGE && value > 100) {
      return false;
    }

    return true;
  }

  defaultMessage(_args: ValidationArguments) {
    return 'Discount percentage cannot exceed 100';
  }
}

export function IsValidCouponDiscount(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'CouponDiscount',
      target: object.constructor,
      propertyName,
      constraints: [],
      options: validationOptions,
      validator: CouponDiscount,
    });
  };
}
