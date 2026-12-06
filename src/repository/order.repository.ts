import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { BaseRepository } from './base.repository.js';
import { Order } from '../models/order.model.js';
import type { IOrder } from '../common/interface/order.interface.js';

@Injectable()
export class OrderRepository extends BaseRepository<IOrder> {
  constructor(
    @InjectModel(Order.name)
    orderModel: Model<IOrder>,
  ) {
    super(orderModel);
  }
}
