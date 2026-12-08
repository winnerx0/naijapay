import { Transaction } from '../transactions/transaction.types';

export interface GatewayAdapter {
  readonly name: string;
  formatTransaction(transaction: Transaction): Record<string, unknown>;
}
