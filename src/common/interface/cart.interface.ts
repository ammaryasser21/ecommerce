import { Types } from 'mongoose';
import { IUser } from './user.interface.js';
import { IProduct } from './product.interface.js';

export interface ICartProduct {
    product_id: Types.ObjectId | IProduct;
    quantity: number;
}

export interface ICart {
    _id?: Types.ObjectId;
    createdBy: Types.ObjectId | IUser;
    products: ICartProduct[];

    createdAt?: Date;
    updatedAt?: Date;
}