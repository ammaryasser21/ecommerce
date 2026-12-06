import { PartialType } from '@nestjs/mapped-types';
import { CreateCategoryDto } from './create-category.dto.js';
import { ArrayUnique, IsArray, IsMongoId, IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';

export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {

    @Transform(({ value }) => {
        if (typeof value !== 'string') return value;

        try {
            return JSON.parse(value);
        } catch {
            return [value];
        }
    })
    @IsArray()
    @ArrayUnique()
    @IsMongoId({ each: true })
    @IsOptional()
    remove_brandIds?: string[]
}
