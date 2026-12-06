import { Module } from '@nestjs/common';
import { OrderService } from './order.service.js';
import { OrderController } from './order.controller.js';
import { OrderModel } from '../../models/order.model.js';
import { OrderRepository } from '../../repository/order.repository.js';

@Module({
  imports: [OrderModel],
  controllers: [OrderController],
  providers: [OrderService, OrderRepository],
})
export class OrderModule {}
