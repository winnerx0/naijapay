import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsIn,
  IsNumber,
  IsOptional,
  IsPositive,
  Matches,
} from 'class-validator';

export class CreateTransactionDto {
  @ApiProperty({
    description: 'Transaction amount in the currency major unit (max 2 decimal places)',
    example: 1500,
    minimum: 0.01,
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount!: number;

  @ApiPropertyOptional({
    description: 'Supported currency code (case insensitive)',
    default: 'NGN',
    example: 'NGN',
    enum: ['NGN', 'USD'],
  })
  @IsOptional()
  @Matches(/^(NGN|USD)$/i)
  currency = 'NGN';

  @ApiPropertyOptional({
    description: 'Simulated transaction outcome',
    enum: ['pending', 'successful', 'failed'],
    default: 'successful',
    example: 'successful',
  })
  @IsOptional()
  @IsIn(['pending', 'successful', 'failed'])
  outcome: 'pending' | 'successful' | 'failed' = 'successful';

  @ApiPropertyOptional({
    description: 'Target payment gateway',
    enum: ['paystack', 'flutterwave'],
    default: 'paystack',
    example: 'paystack',
  })
  @IsOptional()
  @IsIn(['paystack', 'flutterwave'])
  gateway = 'paystack';

  @ApiPropertyOptional({
    description: 'Customer email address',
    example: 'dev@example.com',
  })
  @IsOptional()
  @IsEmail()
  customerEmail?: string;
}
