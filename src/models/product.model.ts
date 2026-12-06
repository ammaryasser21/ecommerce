
import {
    MongooseModule,
    Prop,
    Schema,
    SchemaFactory,
} from '@nestjs/mongoose';

import { Types, HydratedDocument } from 'mongoose';
import { IProduct } from '../common/interface/product.interface.js';
import { generateSlug } from '../common/utils/generate-slug.js';

export type ProductHydratedDocument = HydratedDocument<IProduct>;

@Schema({
    timestamps: true,
    optimisticConcurrency: true,
    versionKey: 'version',
    strict: true,
    strictQuery: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
})
export class Product implements IProduct {

    @Prop({
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 50,
    })
    name: string;

    @Prop({
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
    })
    slug: string;

    @Prop({
        type: String,
        required: true,
        trim: true,
    })
    image: string;

    @Prop({
        type: String,
        required: true,
        trim: true,
    })
    description: string;

    @Prop({
        type: [String],
        default: [],
    })
    gallery: string[];

    @Prop({
        type: Types.ObjectId,
        ref: 'User',
        required: true,
    })
    createdBy: Types.ObjectId;

    @Prop({
        type: Types.ObjectId,
        ref: 'User',
    })
    updatedBy: Types.ObjectId;

    @Prop({
        type: Types.ObjectId,
        ref: 'Brand',
        required: true,
    })
    brandId: Types.ObjectId;

    @Prop({
        type: Types.ObjectId,
        ref: 'Category',
        required: true,
    })
    categoryId: Types.ObjectId;

    @Prop({
        type: Number,
        required: true,
        min: 0,
    })
    price: number;

    @Prop({
        type: Number,
        required: true,
        min: 0,
    })
    final_price: number;

    @Prop({
        type: Number,
        required: true,
        min: 0,
        default: 0,
    })
    stock: number;

    @Prop({
        type: Number,
        min: 0,
        max: 5,
        default: 0,
    })
    rating: number;

    @Prop({
        type: Date,
    })
    DeletedAt: Date;
}

export const ProductSchema = SchemaFactory.createForClass(Product);

export const ProductModel = MongooseModule.forFeatureAsync([
    {
        name: Product.name,
        useFactory: () => {
            const schema = ProductSchema;

            schema.pre('save', function () {
                if (this.isNew || this.isModified('name')) {
                    this.slug = generateSlug(this.name);
                }
            });

            schema.pre('findOneAndUpdate', function () {
                const update = this.getUpdate() as Record<string, any>;

                const name = update.$set?.name ?? update.name;

                if (name !== undefined) {
                    const slug = generateSlug(name);

                    if (update.$set) {
                        update.$set.slug = slug;
                    } else {
                        update.slug = slug;
                    }
                }
            });

            return schema;
        },
    },
]);
