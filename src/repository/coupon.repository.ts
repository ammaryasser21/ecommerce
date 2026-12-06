import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { BaseRepository } from './base.repository.js';
import { Coupon } from '../models/coupon.model.js';
import type { ICoupon } from '../common/interface/coupon.interface.js';

@Injectable()
export class CouponRepository extends BaseRepository<ICoupon> {
  constructor(
    @InjectModel(Coupon.name)
    couponModel: Model<ICoupon>,
  ) {
    super(couponModel);
  }
}
