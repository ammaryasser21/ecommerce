import { Types } from 'mongoose';
import { IUser } from './user.interface.js';
import { IProduct } from './product.interface.js';
import { ICoupon } from './coupon.interface.js';

export enum OrderStatus {
  PENDING = 'pending',
  PLACED = 'placed',
  ON_THE_WAY = 'on_the_way',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum PaymentMethodsEnum {
  STRIPE = 'stripe',
  PAYMOB = 'paymob',
  CASH = 'cash',
}

export enum PaymentCurrencyEnum {
  EGP = 'EGP',
  USD = 'USD',
  EUR = 'EUR',
}

export interface IOrderProduct {
  product_id: Types.ObjectId | IProduct;
  quantity: number;
  price: number;
  totalPrice: number;
}

export interface IOrderCancel {
  userId: Types.ObjectId;
  time: Date;
  note?: string;
}

export interface IOrder {
  _id?: Types.ObjectId;

  userId: Types.ObjectId | IUser;
  couponId?: Types.ObjectId | ICoupon;

  intentId?: string;
  phone: string;
  address: string;
  note?: string;

  totalPrice: number;
  discountPercent?: number;
  finalPrice: number;

  status: OrderStatus;

  cancel?: IOrderCancel;

  paidAt?: Date;
  refundedAt?: Date;

  products: IOrderProduct[];

  payment_method: PaymentMethodsEnum;
  currency: PaymentCurrencyEnum;

  createdAt?: Date;
  updatedAt?: Date;
  DeletedAt?: Date;
}
