import {
    MongooseModule,
    Prop,
    Schema,
    SchemaFactory,
} from '@nestjs/mongoose';

import { Types } from 'mongoose';
import { HydratedDocument } from 'mongoose';
import { ICategory } from '../common/interface/category.interface.js';
import { generateSlug } from '../common/utils/generate-slug.js';

export type CategoryHydratedDocument = HydratedDocument<ICategory>;

@Schema({
    timestamps: true,
    optimisticConcurrency: true,
    versionKey: 'version',
    strict: true,
    strictQuery: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
})
export class Category {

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
        type: [Types.ObjectId],
        ref: 'Brand',
    })
    brandIds: Types.ObjectId[];

    @Prop({
        type: Date,
    })
    DeletedAt: Date;
}

export const CategorySchema = SchemaFactory.createForClass(Category);

export const CategoryModel = MongooseModule.forFeatureAsync([
    {
        name: Category.name,
        useFactory: () => {
            const schema = CategorySchema;
            schema.pre('save', function () {
                if (this.isNew || this.isModified('name')) {
                    this.slug = generateSlug(this.name);
                }
            });

            schema.pre('findOneAndUpdate', function () {
                const update = this.getUpdate() as any;

                if (update.$set?.name) {
                    update.$set.slug = generateSlug(update.$set.name);
                }
            });
            return schema;
        }
    },
]);