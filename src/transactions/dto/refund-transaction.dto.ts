import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsPositive } from 'class-validator';

export class RefundTransactionDto {
  @ApiPropertyOptional({
    description:
      'Partial refund amount in the currency major unit. Omit to refund the remaining balance.',
    example: 500,
    minimum: 0.01,
  })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount?: number;
}
