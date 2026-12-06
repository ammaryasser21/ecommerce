import { Types } from 'mongoose';
import { IUser } from './user.interface.js';
import { IBrand } from './brand.interface.js';
export interface ICategory {
    _id?: Types.ObjectId;
    name: string;
    slug: string;
    image: string;
    createdBy: Types.ObjectId | IUser;
    updatedBy?: Types.ObjectId | IUser;
    brandIds:Types.ObjectId[];
    createdAt?: Date;
    updatedAt?: Date;
    DeletedAt?: Date;
}