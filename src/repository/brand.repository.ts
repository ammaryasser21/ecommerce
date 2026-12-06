import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { BaseRepository } from './base.repository.js';
import { Brand } from '../models/brand.model.js';
import { IBrand } from '../common/interface/brand.interface.js';

@Injectable()
export class BrandRepository extends BaseRepository<IBrand> {

    constructor(
        @InjectModel(Brand.name)
        brandModel: Model<IBrand>,
    ) {
        super(brandModel);
    }

}