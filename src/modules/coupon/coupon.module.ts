import { Module } from '@nestjs/common';
import { CouponService } from './coupon.service.js';
import { CouponController } from './coupon.controller.js';
import { CouponModel } from '../../models/coupon.model.js';
import { CouponRepository } from '../../repository/coupon.repository.js';

@Module({
  imports: [CouponModel],
  controllers: [CouponController],
  providers: [CouponService, CouponRepository],
})
export class CouponModule {}
