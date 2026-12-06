import { Types } from 'mongoose';
import { IUser } from './user.interface.js';

export enum CouponDiscountType {
  FIXED = 'fixed',
  PERCENTAGE = 'percentage',
}

export interface ICoupon {
  _id?: Types.ObjectId;
  discount: number;
  type: CouponDiscountType;

  start_date: Date;
  end_date: Date;

  code: string;

  createdBy: Types.ObjectId | IUser;
  updatedBy?: Types.ObjectId | IUser;

  usedBy: { userId: Types.ObjectId; usedAt: Date }[];

  createdAt?: Date;
  updatedAt?: Date;
  DeletedAt?: Date;
}
