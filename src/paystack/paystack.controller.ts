import {
  BadRequestException,
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { createHmac, randomUUID } from 'node:crypto';
import { TransactionsService } from '../transactions/transactions.service';
import { Transaction } from '../transactions/transaction.types';

function paymentData(transaction: Transaction) {
  return {
    reference: transaction.reference,
    amount: Math.round(transaction.amount * 100),
    currency: transaction.currency,
    status: transaction.status === 'successful' ? 'success' : transaction.status,
    domain: 'test',
    customer: { email: transaction.customerEmail ?? 'customer@example.com' },
  };
}

interface SuccessEvent {
  id: string;
  body: string;
}

@ApiTags('paystack')
@Controller('paystack')
export class PaystackController {
  private readonly events = new Map<string, SuccessEvent>();

  constructor(private readonly transactions: TransactionsService) {}

  @Get('transaction/verify/:reference')
  @ApiOperation({ summary: 'Verify a simulated Paystack payment' })
  verify(@Param('reference') reference: string) {
    const transaction = this.findPayment(reference);
    return { status: true, message: 'Verification successful', data: paymentData(transaction) };
  }

  @Post('transactions/:reference/deliver-success')
  @HttpCode(200)
  @ApiOperation({ summary: 'Deliver or replay a Paystack charge.success webhook' })
  async deliverSuccess(@Param('reference') reference: string) {
    this.findPayment(reference);
    const { url, secret } = this.receiverConfig();

    let event = this.events.get(reference);
    if (!event) {
      const transaction = this.transactions.updateStatus(reference, 'successful');
      event = {
        id: `evt_${randomUUID()}`,
        body: JSON.stringify({ event: 'charge.success', data: paymentData(transaction) }),
      };
      this.events.set(reference, event);
    }

    const signature = createHmac('sha512', secret).update(event.body).digest('hex');
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-paystack-signature': signature,
          'x-naijapay-event-id': event.id,
        },
        body: event.body,
        redirect: 'error',
        signal: AbortSignal.timeout(3_000),
      });
      await response.body?.cancel();
      return { id: event.id, delivered: response.ok, receiverStatus: response.status };
    } catch {
      return { id: event.id, delivered: false, receiverStatus: null };
    }
  }

  private findPayment(reference: string): Transaction {
    const transaction = this.transactions.findOne(reference);
    if (transaction.gateway !== 'paystack') {
      throw new NotFoundException('Paystack transaction not found');
    }
    return transaction;
  }

  private receiverConfig() {
    const secret = process.env.NAIJAPAY_PAYSTACK_WEBHOOK_SECRET;
    const url = URL.canParse(process.env.NAIJAPAY_PAYSTACK_WEBHOOK_URL ?? '')
      ? new URL(process.env.NAIJAPAY_PAYSTACK_WEBHOOK_URL!)
      : null;
    if (!url || !secret) {
      throw new ServiceUnavailableException('Configure the Paystack webhook URL and test secret');
    }
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      !['127.0.0.1', '[::1]'].includes(url.hostname) ||
      url.username || url.password || url.hash
    ) {
      throw new BadRequestException('The Paystack webhook URL must use a loopback HTTP(S) address');
    }
    return { url, secret };
  }
}
