import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { BaseRepository } from './base.repository.js';
import { Category } from '../models/category.model.js';
import { ICategory } from '../common/interface/category.interface.js';

@Injectable()
export class CategoryRepository extends BaseRepository<ICategory> {

    constructor(
        @InjectModel(Category.name)
        categoryModel: Model<ICategory>,
    ) {
        super(categoryModel);
    }

}