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
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount!: number;

  @IsOptional()
  @IsString()
  @Length(3, 3)
  currency = 'NGN';

  @IsOptional()
  @IsIn(['successful', 'failed'])
  outcome: 'successful' | 'failed' = 'successful';

  @IsOptional()
  @IsIn(['paystack', 'flutterwave'])
  gateway = 'paystack';

  @IsOptional()
  @IsEmail()
  customerEmail?: string;
}
