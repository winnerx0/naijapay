import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString } from 'class-validator';

export class SimulateWebhookDto {
  @ApiProperty({
    description: 'Reference of an existing simulated transaction',
    example: 'nps_your-reference',
  })
  @IsString()
  transactionReference!: string;

  @ApiProperty({
    description: 'Webhook event to apply to the transaction',
    enum: ['charge.success', 'charge.failed', 'charge.reversed'],
    example: 'charge.success',
  })
  @IsIn(['charge.success', 'charge.failed', 'charge.reversed'])
  event!: 'charge.success' | 'charge.failed' | 'charge.reversed';
}
