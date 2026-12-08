import { GatewayAdapter } from './gateway-adapter.interface';
import { Transaction } from '../transactions/transaction.types';

export class PaystackAdapter implements GatewayAdapter {
  readonly name = 'paystack';

  formatTransaction(transaction: Transaction): Record<string, unknown> {
    return {
      email: transaction.customerEmail ?? 'customer@example.com',
      amount: Math.round(transaction.amount * 100),
      currency: transaction.currency,
      reference: transaction.reference,
      metadata: { simulator: 'naijapay-sandbox' },
    };
  }
}
