import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CouponService } from './coupon.service.js';
import { CreateCouponDto } from './dto/create-coupon.dto.js';
import { RequireRoles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../common/enums/role.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import type { UserHydratedDocument } from '../../models/user.model.js';
import { PaginationDTO } from '../../common/dto/pagination.dto.js';

@Controller('coupon')
export class CouponController {
  constructor(private readonly couponService: CouponService) {}

  @Post()
  @RequireRoles(Role.ADMIN)
  create(
    @Body() body: CreateCouponDto,
    @CurrentUser() user: UserHydratedDocument,
  ) {
    return this.couponService.create(body, user);
  }

  @Get()
  @RequireRoles(Role.ADMIN, Role.USER)
  findAll(@Query() query: PaginationDTO) {
    return this.couponService.findAll(query);
  }
}
