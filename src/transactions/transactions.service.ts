import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { RefundTransactionDto } from './dto/refund-transaction.dto';
import { Refund, Transaction, TransactionStatus } from './transaction.types';

type StoredTransaction = Omit<Transaction, 'amount' | 'refundedAmount'> & {
  amountMinor: number;
  refundedMinor: number;
};

const transitions: Record<TransactionStatus, readonly TransactionStatus[]> = {
  pending: ['successful', 'failed'],
  successful: ['reversed', 'refunded'],
  failed: [],
  refunded: [],
  reversed: [],
};

function toMinor(amount: number): number {
  const minor = Math.round(amount * 100);
  if (minor < 1 || minor > 1_000_000_000_000 || amount !== minor / 100) {
    throw new BadRequestException('Amount must be between 0.01 and 10000000000 with up to two decimals');
  }
  return minor;
}

function toTransaction(record: StoredTransaction): Transaction {
  const { amountMinor, refundedMinor, ...transaction } = record;
  return { ...transaction, amount: amountMinor / 100, refundedAmount: refundedMinor / 100 };
}

@Injectable()
export class TransactionsService {
  private readonly transactions = new Map<string, StoredTransaction>();
  private readonly refunds = new Map<string, Refund>();

  create(input: CreateTransactionDto): Transaction {
    const currency = input.currency?.toUpperCase();
    if (currency !== 'NGN' && currency !== 'USD') {
      throw new BadRequestException('Currency must be NGN or USD');
    }
    const now = new Date().toISOString();
    const transaction: StoredTransaction = {
      reference: this.generateReference(),
      amountMinor: toMinor(input.amount),
      currency,
      status: input.outcome,
      gateway: input.gateway,
      customerEmail: input.customerEmail,
      refundedMinor: 0,
      createdAt: now,
      updatedAt: now,
    };
    this.transactions.set(transaction.reference, transaction);
    return toTransaction(transaction);
  }

  findAll(): Transaction[] {
    return Array.from(this.transactions.values(), toTransaction);
  }

  findOne(reference: string): Transaction {
    return toTransaction(this.findRecord(reference));
  }

  private findRecord(reference: string): StoredTransaction {
    const transaction = this.transactions.get(reference);
    if (!transaction) {
      throw new NotFoundException(`Transaction ${reference} was not found`);
    }
    return transaction;
  }

  refund(
    reference: string,
    input: RefundTransactionDto,
  ): { transaction: Transaction; refund: Refund } {
    const transaction = this.findRecord(reference);
    if (!['successful', 'refunded'].includes(transaction.status)) {
      throw new BadRequestException(
        'Only successful transactions can be refunded',
      );
    }

    const remaining = transaction.amountMinor - transaction.refundedMinor;
    const amount = input.amount === undefined ? remaining : toMinor(input.amount);
    if (remaining <= 0 || amount > remaining) {
      throw new BadRequestException(
        `Refund amount exceeds the remaining refundable amount (${remaining / 100} ${transaction.currency})`,
      );
    }

    const now = new Date().toISOString();
    const refund: Refund = {
      reference: `rfd_${randomUUID().replace(/-/g, '')}`,
      transactionReference: reference,
      amount: amount / 100,
      createdAt: now,
    };
    transaction.refundedMinor += amount;
    if (transaction.refundedMinor === transaction.amountMinor) {
      this.transition(transaction, 'refunded');
    }
    transaction.updatedAt = now;
    this.refunds.set(refund.reference, refund);
    return { transaction: toTransaction(transaction), refund };
  }

  reverse(reference: string): Transaction {
    const transaction = this.findRecord(reference);
    if (transaction.status !== 'successful') {
      throw new BadRequestException('Only successful transactions can be reversed');
    }
    this.transition(transaction, 'reversed');
    return toTransaction(transaction);
  }

  updateStatus(
    reference: string,
    status: 'successful' | 'failed' | 'reversed',
  ): Transaction {
    const transaction = this.findRecord(reference);
    this.transition(transaction, status);
    return toTransaction(transaction);
  }

  private transition(transaction: StoredTransaction, status: TransactionStatus): void {
    if (transaction.status === status) {
      return;
    }
    if (
      !transitions[transaction.status].includes(status) ||
      (status === 'reversed' && transaction.refundedMinor > 0)
    ) {
      throw new BadRequestException(`Cannot change transaction from ${transaction.status} to ${status}`);
    }
    transaction.status = status;
    transaction.updatedAt = new Date().toISOString();
  }

  private generateReference(): string {
    return `nps_${Date.now().toString(36)}${randomUUID()
      .replace(/-/g, '')
      .slice(0, 12)}`;
  }
}
