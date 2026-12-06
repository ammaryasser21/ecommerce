
import { Module } from '@nestjs/common';
import { CategoryService } from './category.service.js';
import { CategoryController } from './category.controller.js';
import { BrandModel } from '../../models/brand.model.js';
import { S3Module } from '../../common/modules/s3/s3.module.js';
import { BrandRepository } from '../../repository/brand.repository.js';
import { CategoryRepository } from '../../repository/category.repository.js';
import { CategoryModel } from '../../models/category.model.js';

@Module({
  imports:[
        BrandModel,
        S3Module,
        CategoryModel
  ],
  controllers: [CategoryController],
  providers: [
    CategoryService,
    BrandRepository,
    CategoryRepository
  ],
})
export class CategoryModule {}
