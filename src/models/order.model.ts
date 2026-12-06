import {
  MongooseModule,
  Prop,
  raw,
  Schema,
  SchemaFactory,
} from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import {
  OrderStatus,
  PaymentCurrencyEnum,
  PaymentMethodsEnum,
  type IOrder,
  type IOrderCancel,
  type IOrderProduct,
} from '../common/interface/order.interface.js';

export type OrderHydratedDocument = HydratedDocument<IOrder>;

@Schema({
  timestamps: true,
  optimisticConcurrency: true,
  versionKey: 'version',
  strict: true,
  strictQuery: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
})
export class Order implements IOrder {
  _id: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
  })
  userId: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'Coupon',
  })
  couponId?: Types.ObjectId;

  @Prop({
    type: String,
    trim: true,
  })
  intentId?: string;

  @Prop({
    type: String,
    required: true,
    trim: true,
  })
  phone: string;

  @Prop({
    type: String,
    required: true,
    trim: true,
  })
  address: string;

  @Prop({
    type: String,
    trim: true,
  })
  note?: string;

  @Prop({
    type: Number,
    required: true,
    min: 0,
  })
  totalPrice: number;

  @Prop({
    type: Number,
    min: 0,
    max: 100,
    default: 0,
  })
  discountPercent?: number;

  @Prop({
    type: Number,
    required: true,
    min: 0,
  })
  finalPrice: number;

  @Prop({
    type: String,
    enum: Object.values(OrderStatus),
    required: true,
    default: OrderStatus.PENDING,
  })
  status: OrderStatus;

  @Prop(
    raw({
      userId: {
        type: Types.ObjectId,
        ref: 'User',
      },
      time: {
        type: Date,
      },
      note: {
        type: String,
        trim: true,
      },
    }),
  )
  cancel?: IOrderCancel;

  @Prop({
    type: Date,
  })
  paidAt?: Date;

  @Prop({
    type: Date,
  })
  refundedAt?: Date;

  @Prop({
    type: [
      raw({
        product_id: {
          type: Types.ObjectId,
          ref: 'Product',
          required: true,
        },
        quantity: {
          type: Number,
          required: true,
          min: 1,
        },
        price: {
          type: Number,
          required: true,
          min: 0,
        },
        totalPrice: {
          type: Number,
          required: true,
          min: 0,
        },
      }),
    ],
    required: true,
    default: [],
  })
  products: IOrderProduct[];

  @Prop({
    type: String,
    enum: Object.values(PaymentMethodsEnum),
    required: true,
    default: PaymentMethodsEnum.CASH,
  })
  payment_method: PaymentMethodsEnum;

  @Prop({
    type: String,
    enum: Object.values(PaymentCurrencyEnum),
    required: true,
    default: PaymentCurrencyEnum.EGP,
  })
  currency: PaymentCurrencyEnum;

  @Prop({
    type: Date,
  })
  DeletedAt?: Date;
}

export const OrderSchema = SchemaFactory.createForClass(Order);

export const OrderModel = MongooseModule.forFeature([
  {
    name: Order.name,
    schema: OrderSchema,
  },
]);
