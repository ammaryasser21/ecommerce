import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { BaseRepository } from './base.repository.js';
import { IProduct } from '../common/interface/product.interface.js';
import { Product } from '../models/product.model.js';

@Injectable()
export class ProductRepository extends BaseRepository<Product> {

    constructor(
        @InjectModel(Product.name)
        productModel: Model<Product>,
    ) {
        super(productModel);
    }

}