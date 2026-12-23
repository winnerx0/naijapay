import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsIn,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Length,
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
    description: 'Three-letter ISO currency code',
    default: 'NGN',
    example: 'NGN',
    minLength: 3,
    maxLength: 3,
  })
  @IsOptional()
  @IsString()
  @Length(3, 3)
  currency = 'NGN';

  @ApiPropertyOptional({
    description: 'Simulated transaction outcome',
    enum: ['successful', 'failed'],
    default: 'successful',
    example: 'successful',
  })
  @IsOptional()
  @IsIn(['successful', 'failed'])
  outcome: 'successful' | 'failed' = 'successful';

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
