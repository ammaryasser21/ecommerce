import { Module } from '@nestjs/common';
import { ProductService } from './products.service.js';
import { ProductController } from './products.controller.js';
import { BrandRepository } from '../../repository/brand.repository.js';
import { ProductRepository } from '../../repository/product.repository.js';
import { BrandModel } from '../../models/brand.model.js';
import { CategoryModel } from '../../models/category.model.js';
import { S3Module } from '../../common/modules/s3/s3.module.js';
import { ProductModel } from '../../models/product.model.js';
import { CategoryRepository } from '../../repository/category.repository.js';

@Module({
  imports:[
        BrandModel,
        CategoryModel,
        ProductModel,
        S3Module
  ],
  controllers: [ProductController],
  providers: [
    ProductService,
    BrandRepository,
    ProductRepository,
    CategoryRepository
  ],
})
export class ProductsModule {}
