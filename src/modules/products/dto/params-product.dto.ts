import { IsMongoId, IsNotEmpty } from 'class-validator';

export class ParamsProductDto {
    @IsMongoId()
    @IsNotEmpty()
    id: string;
}