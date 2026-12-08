import { Module } from '@nestjs/common';
import { OrderService } from './order.service.js';
import { OrderController } from './order.controller.js';
import { OrderModel } from '../../models/order.model.js';
import { CartModel } from '../../models/cart.model.js';
import { CouponModel } from '../../models/coupon.model.js';
import { ProductModel } from '../../models/product.model.js';
import { OrderRepository } from '../../repository/order.repository.js';
import { CartRepository } from '../../repository/cart.repository.js';
import { CouponRepository } from '../../repository/coupon.repository.js';
import { ProductRepository } from '../../repository/product.repository.js';
import { PaymentModule } from '../../common/modules/payment/payment.module.js';

@Module({
  imports: [OrderModel, CartModel, CouponModel, ProductModel, PaymentModule],
  controllers: [OrderController],
  providers: [
    OrderService,
    OrderRepository,
    CartRepository,
    CouponRepository,
    ProductRepository,
  ],
})
export class OrderModule {}
