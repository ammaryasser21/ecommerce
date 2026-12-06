import { Types } from 'mongoose';
import { IUser } from './user.interface.js';
import { IBrand } from './brand.interface.js';
export interface IProduct {
    _id?: Types.ObjectId;
    name: string;
    slug: string;
    image: string;
    description:string;
    gallery?:string[];

    createdBy: Types.ObjectId | IUser;
    updatedBy?: Types.ObjectId | IUser;

    brandId:Types.ObjectId;
    categoryId:Types.ObjectId;

    price:number;
    final_price:number;

    stock:number;
    rating?:number;

    createdAt?: Date;
    updatedAt?: Date;
    DeletedAt?: Date;
}