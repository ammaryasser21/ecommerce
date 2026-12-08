import { IsMongoId, IsNotEmpty } from 'class-validator';

export class CheckoutOrderDto {
  @IsMongoId()
  @IsNotEmpty()
  orderId: string;
}
