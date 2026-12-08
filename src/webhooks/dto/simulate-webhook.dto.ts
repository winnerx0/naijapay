import { IsIn, IsString } from 'class-validator';

export class SimulateWebhookDto {
  @IsString()
  transactionReference!: string;

  @IsIn(['charge.success', 'charge.failed', 'charge.reversed'])
  event!: 'charge.success' | 'charge.failed' | 'charge.reversed';
}
