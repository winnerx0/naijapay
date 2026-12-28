export type TransactionStatus =
  | 'pending'
  | 'successful'
  | 'failed'
  | 'refunded'
  | 'reversed';

export interface Transaction {
  reference: string;
  amount: number;
  currency: string;
  status: TransactionStatus;
  gateway: string;
  customerEmail?: string;
  refundedAmount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Refund {
  reference: string;
  transactionReference: string;
  amount: number;
  createdAt: string;
}
