
import {
    IsString,
    IsNotEmpty,
    MinLength,
    MaxLength,
    IsMongoId,
    IsArray,
    ArrayUnique,
    IsOptional,
    IsNumber,
    Min,
    Max,
    IsPositive,
} from 'class-validator';

import { Type } from 'class-transformer';
import { ParseJsonArray } from '../../../common/decorators/parse-json.decorator.js';

export class CreateProductDto {

    @IsString()
    @IsNotEmpty()
    @MinLength(2)
    @MaxLength(50)
    name: string;

    @IsString()
    @IsNotEmpty()
    image: string;

    @IsString()
    @IsNotEmpty()
    @MinLength(10)
    description: string;

    @ParseJsonArray()
    @IsArray()
    @ArrayUnique()
    @IsString({ each: true })
    @IsOptional()
    gallery?: string[];

    @IsMongoId()
    brandId: string;

    @IsMongoId()
    categoryId: string;

    @Type(() => Number)
    @IsNumber()
    @IsPositive()
    @IsNotEmpty()
    price: number;


    @Type(() => Number)
    @IsNumber()
    @IsPositive()
    @IsNotEmpty()
    final_price: number;


    @Type(() => Number)
    @IsNumber()
    @Min(0)
    stock: number;
}

