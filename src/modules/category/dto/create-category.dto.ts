import { Transform } from 'class-transformer';
import {
    IsString,
    IsNotEmpty,
    MinLength,
    MaxLength,
    IsMongoId,
    IsArray,
    ArrayUnique,
    isMongoId,
    IsOptional,
} from 'class-validator';
import { ParseJsonArray } from '../../../common/decorators/parse-json.decorator.js';

export class CreateCategoryDto {
    @IsString()
    @IsNotEmpty()
    @MinLength(2)
    @MaxLength(50)
    name: string;

    @ParseJsonArray()
    @IsArray()
    @ArrayUnique()
    @IsMongoId({each:true})
    @IsOptional()
    brandIds?:string[]
}
