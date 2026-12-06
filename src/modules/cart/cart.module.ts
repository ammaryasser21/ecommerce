import { Module } from '@nestjs/common';
import { CartService } from './cart.service.js';
import { CartController } from './cart.controller.js';
import { CartModel } from '../../models/cart.model.js';
import { ProductModel } from '../../models/product.model.js';
import { CartRepository } from '../../repository/cart.repository.js';
import { ProductRepository } from '../../repository/product.repository.js';

@Module({
  imports: [CartModel, ProductModel],
  controllers: [CartController],
  providers: [CartService, CartRepository, ProductRepository],
})
export class CartModule {}
