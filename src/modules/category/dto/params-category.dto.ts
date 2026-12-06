import { IsMongoId, IsNotEmpty } from 'class-validator';

export class ParamsCategoryDto {
    @IsMongoId()
    @IsNotEmpty()
    id: string;
}