import { Type } from 'class-transformer';
import { IsInt, IsMongoId, IsNotEmpty, IsOptional, Min } from 'class-validator';

export class AddItemDto {
  @IsMongoId()
  @IsNotEmpty()
  product_id: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  quantity?: number = 1;
}
