import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { BaseRepository } from './base.repository.js';
import { Cart } from '../models/cart.model.js';

@Injectable()
export class CartRepository extends BaseRepository<Cart> {

    constructor(
        @InjectModel(Cart.name)
        cartModel: Model<Cart>,
    ) {
        super(cartModel);
    }

}