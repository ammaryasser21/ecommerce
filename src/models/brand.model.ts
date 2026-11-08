import {
    MongooseModule,
    Prop,
    Schema,
    SchemaFactory,
} from '@nestjs/mongoose';

import { Types } from 'mongoose';
import { HydratedDocument } from 'mongoose';
import { IBrand } from '../common/interface/brand.interface.js';
import { IUser } from '../common/interface/user.interface.js';
import { generateSlug } from '../common/utils/generate-slug.js';

export type BrandHydratedDocument = HydratedDocument<IBrand>;

@Schema({
    timestamps: true,
    optimisticConcurrency: true,
    versionKey: 'version',
    strict: true,
    strictQuery: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
})
export class Brand {
    _id: Types.ObjectId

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
        allowNull: false
    })
    createdBy: Types.ObjectId | IUser;

    @Prop({
        type: Types.ObjectId,
        ref: 'User',
    })
    updatedBy: Types.ObjectId | IUser;

    @Prop({
        type: Date,
    })
    DeletedAt: Date;
}

export const BrandSchema = SchemaFactory.createForClass(Brand);

export const BrandMongooseModule = MongooseModule.forFeatureAsync([
    {
        name: Brand.name,
        useFactory: () => {
            const schema = BrandSchema;
            schema.pre('save', async function () {
                if (this.isNew || this.isModified('name')) {
                    this.slug = generateSlug(this.slug);
                }
            })
            return schema;
        }
    },
]);