import { IsNumber, IsOptional, IsPositive } from 'class-validator';

export class RefundTransactionDto {
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount?: number;
}
