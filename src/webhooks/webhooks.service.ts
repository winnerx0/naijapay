import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { TransactionsService } from '../transactions/transactions.service';
import { SimulateWebhookDto } from './dto/simulate-webhook.dto';

@Injectable()
export class WebhooksService {
  constructor(private readonly transactions: TransactionsService) {}

  simulate(input: SimulateWebhookDto) {
    const statusByEvent = {
      'charge.success': 'successful',
      'charge.failed': 'failed',
      'charge.reversed': 'reversed',
    } as const;
    const transaction = this.transactions.updateStatus(
      input.transactionReference,
      statusByEvent[input.event],
    );
    return {
      id: `evt_${randomUUID().replace(/-/g, '')}`,
      event: input.event,
      createdAt: new Date().toISOString(),
      data: {
        reference: transaction.reference,
        amount: transaction.amount,
        currency: transaction.currency,
        status: transaction.status,
        gateway: transaction.gateway,
      },
    };
  }
}
