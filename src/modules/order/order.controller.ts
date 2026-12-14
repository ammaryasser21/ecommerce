import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  type RawBodyRequest,
} from '@nestjs/common';
import type { Request } from 'express';
import { OrderService } from './order.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { ConfirmOrderDto } from './dto/confirm-order.dto.js';
import { CheckoutOrderDto } from './dto/checkout-order.dto.js';
import { RequireRoles } from '../../common/decorators/roles.decorator.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { Role } from '../../common/enums/role.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import type { UserHydratedDocument } from '../../models/user.model.js';

@Controller('order')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post()
  @RequireRoles(Role.ADMIN, Role.USER)
  create(
    @Body() createOrderDto: CreateOrderDto,
    @CurrentUser() user: UserHydratedDocument,
  ) {
    return this.orderService.create(createOrderDto, user);
  }

  @Post('confirm')
  @RequireRoles(Role.ADMIN)
  confirmOrder(@Body() { orderId }: ConfirmOrderDto) {
    return this.orderService.confirmOrder(orderId);
  }

  @Post('checkout')
  @RequireRoles(Role.ADMIN, Role.USER)
  checkOutPayment(
    @Body() { orderId }: CheckoutOrderDto,
    @CurrentUser() user: UserHydratedDocument,
  ) {
    return this.orderService.checkOutPayment(orderId, user);
  }

  @Public()
  @Post('webhook/stripe')
  @HttpCode(HttpStatus.OK)
  stripeWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature?: string,
  ) {
    return this.orderService.handleStripeWebhook(req.rawBody, signature);
  }
}
