import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { CartRepository } from '../../repository/cart.repository.js';
import { ProductRepository } from '../../repository/product.repository.js';
import type { UserHydratedDocument } from '../../models/user.model.js';
import { AddItemDto } from './dto/add-item.dto.js';
import { RemoveItemsDto } from './dto/remove-items.dto.js';

@Injectable()
export class CartService {
  constructor(
    private readonly cartRepository: CartRepository,
    private readonly productRepository: ProductRepository,
  ) {}

  async addItem(body: AddItemDto, user: UserHydratedDocument) {
    const quantity = body.quantity ?? 1;

    const product = await this.productRepository.findOne({
      _id: body.product_id,
      DeletedAt: { $exists: false },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    if (product.stock < quantity) {
      throw new BadRequestException('Insufficient product stock');
    }

    const cart = await this.cartRepository.findOne({ createdBy: user._id });

    if (!cart) {
      const createdCart = await this.cartRepository.create({
        createdBy: user._id,
        products: [
          {
            product_id: product._id,
            quantity,
          },
        ],
      });

      return {
        message: 'Item added to cart successfully',
        data: createdCart,
      };
    }

    const existingProduct = cart.products.find(
      (item) => item.product_id.toString() === product._id.toString(),
    );

    if (existingProduct) {
      const newQuantity = existingProduct.quantity + quantity;

      if (product.stock < newQuantity) {
        throw new BadRequestException('Insufficient product stock');
      }

      existingProduct.quantity = newQuantity;
    } else {
      cart.products.push({
        product_id: product._id,
        quantity,
      });
    }

    await cart.save();

    return {
      message: 'Item added to cart successfully',
      data: cart,
    };
  }

  async removeItem(body: RemoveItemsDto, user: UserHydratedDocument) {
    const cart = await this.cartRepository.findOne({ createdBy: user._id });

    if (!cart) {
      throw new NotFoundException('Cart not found');
    }

    const productObjectIds = body.product_ids.map(
      (id) => new Types.ObjectId(id),
    );

    const updatedCart = await this.cartRepository.findOneAndUpdate(
      { createdBy: user._id },
      {
        $pull: {
          products: {
            product_id: { $in: productObjectIds },
          },
        },
      },
    );

    return {
      message: 'Items removed from cart successfully',
      data: updatedCart,
    };
  }
}
