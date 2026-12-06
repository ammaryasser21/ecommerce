import {
    MongooseModule,
    Prop,
    raw,
    Schema,
    SchemaFactory,
} from '@nestjs/mongoose';
import { Types, HydratedDocument } from 'mongoose';
import type { ICart, ICartProduct } from '../common/interface/cart.interface.js';

export type CartHydratedDocument = HydratedDocument<ICart>;

@Schema({
    timestamps: true,
    optimisticConcurrency: true,
    versionKey: 'version',
    strict: true,
    strictQuery: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
})
export class Cart implements ICart {
    _id: Types.ObjectId;

    @Prop({
        type: Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true,
    })
    createdBy: Types.ObjectId;

    @Prop({
        type: [
            raw({
                product_id: {
                    type: Types.ObjectId,
                    ref: 'Product',
                    required: true,
                },
                quantity: {
                    type: Number,
                    required: true,
                    min: 1,
                    default: 1,
                },
            }),
        ],
        default: [],
    })
    products: ICartProduct[];
}

export const CartSchema = SchemaFactory.createForClass(Cart);

export const CartModel = MongooseModule.forFeature([
    {
        name: Cart.name,
        schema: CartSchema,
    },
]);