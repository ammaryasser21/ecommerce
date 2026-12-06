import {
  MongooseModule,
  Prop,
  raw,
  Schema,
  SchemaFactory,
} from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import {
  CouponDiscountType,
  type ICoupon,
} from '../common/interface/coupon.interface.js';

export type CouponHydratedDocument = HydratedDocument<ICoupon>;

@Schema({
  timestamps: true,
  optimisticConcurrency: true,
  versionKey: 'version',
  strict: true,
  strictQuery: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
})
export class Coupon implements ICoupon {
  _id: Types.ObjectId;

  @Prop({
    type: String,
    required: true,
    unique: true,
    trim: true,
  })
  code: string;

  @Prop({
    type: Number,
    required: true,
    min: 0,
  })
  discount: number;

  @Prop({
    type: String,
    enum: Object.values(CouponDiscountType),
    required: true,
    default: CouponDiscountType.PERCENTAGE,
  })
  type: CouponDiscountType;

  @Prop({
    type: Date,
    required: true,
  })
  start_date: Date;

  @Prop({
    type: Date,
    required: true,
  })
  end_date: Date;

  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
  })
  createdBy: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'User',
  })
  updatedBy?: Types.ObjectId;

  @Prop({
    type: [
      raw({
        userId: {
          type: Types.ObjectId,
          ref: 'User',
          required: true,
        },
        usedAt: {
          type: Date,
          required: true,
          default: Date.now,
        },
      }),
    ],
    default: [],
  })
  usedBy: { userId: Types.ObjectId; usedAt: Date }[];

  @Prop({
    type: Date,
  })
  DeletedAt?: Date;
}

export const CouponSchema = SchemaFactory.createForClass(Coupon);

export const CouponModel = MongooseModule.forFeature([
  {
    name: Coupon.name,
    schema: CouponSchema,
  },
]);
