import { ConflictException, Injectable } from '@nestjs/common';
import { CouponRepository } from '../../repository/coupon.repository.js';
import type { UserHydratedDocument } from '../../models/user.model.js';
import { CreateCouponDto } from './dto/create-coupon.dto.js';
import { PaginationDTO } from '../../common/dto/pagination.dto.js';

@Injectable()
export class CouponService {
  constructor(private readonly couponRepo: CouponRepository) {}

  async create(
    { code, discount, end_date, start_date, type }: CreateCouponDto,
    user: UserHydratedDocument,
  ) {
    const existCoupon = await this.couponRepo.findOne({ code });

    if (existCoupon) {
      throw new ConflictException('code already exists');
    }

    const coupon = await this.couponRepo.create({
      code,
      discount,
      end_date,
      start_date,
      type,
      createdBy: user._id,
    });

    return coupon;
  }

  async findAll({ limit, page, search }: PaginationDTO) {
    return await this.couponRepo.paginate({
      filter: search ? { code: { $regex: search, $options: 'i' } } : {},
      limit,
      page,
    });
  }
}
