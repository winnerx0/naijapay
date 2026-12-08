import { GatewayAdapter } from './gateway-adapter.interface';
import { Transaction } from '../transactions/transaction.types';

export class FlutterwaveAdapter implements GatewayAdapter {
  readonly name = 'flutterwave';

  formatTransaction(transaction: Transaction): Record<string, unknown> {
    return {
      tx_ref: transaction.reference,
      amount: transaction.amount,
      currency: transaction.currency,
      customer: {
        email: transaction.customerEmail ?? 'customer@example.com',
      },
      meta: { simulator: 'naijapay-sandbox' },
    };
  }
}
