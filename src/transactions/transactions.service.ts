import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { RefundTransactionDto } from './dto/refund-transaction.dto';
import { Refund, Transaction } from './transaction.types';

@Injectable()
export class TransactionsService {
  private readonly transactions = new Map<string, Transaction>();
  private readonly refunds = new Map<string, Refund>();

  create(input: CreateTransactionDto): Transaction {
    const now = new Date().toISOString();
    const transaction: Transaction = {
      reference: this.generateReference(),
      amount: input.amount,
      currency: input.currency.toUpperCase(),
      status: input.outcome,
      gateway: input.gateway,
      customerEmail: input.customerEmail,
      refundedAmount: 0,
      createdAt: now,
      updatedAt: now,
    };
    this.transactions.set(transaction.reference, transaction);
    return transaction;
  }

  findAll(): Transaction[] {
    return [...this.transactions.values()];
  }

  findOne(reference: string): Transaction {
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
    const transaction = this.findOne(reference);
    if (!['successful', 'refunded'].includes(transaction.status)) {
      throw new BadRequestException(
        'Only successful transactions can be refunded',
      );
    }

    const remaining = Number(
      (transaction.amount - transaction.refundedAmount).toFixed(2),
    );
    const amount = input.amount ?? remaining;
    if (remaining <= 0 || amount > remaining) {
      throw new BadRequestException(
        `Refund amount exceeds the remaining refundable amount (${remaining} ${transaction.currency})`,
      );
    }

    const now = new Date().toISOString();
    const refund: Refund = {
      reference: `rfd_${randomUUID().replace(/-/g, '')}`,
      transactionReference: reference,
      amount,
      createdAt: now,
    };
    transaction.refundedAmount = Number(
      (transaction.refundedAmount + amount).toFixed(2),
    );
    transaction.status =
      transaction.refundedAmount === transaction.amount
        ? 'refunded'
        : 'successful';
    transaction.updatedAt = now;
    this.refunds.set(refund.reference, refund);
    return { transaction, refund };
  }

  reverse(reference: string): Transaction {
    const transaction = this.findOne(reference);
    if (transaction.status !== 'successful') {
      throw new BadRequestException(
        'Only successful transactions can be reversed',
      );
    }
    if (transaction.refundedAmount > 0) {
      throw new BadRequestException(
        'Transactions with refunds cannot be reversed',
      );
    }
    transaction.status = 'reversed';
    transaction.updatedAt = new Date().toISOString();
    return transaction;
  }

  updateStatus(
    reference: string,
    status: 'successful' | 'failed' | 'reversed',
  ): Transaction {
    const transaction = this.findOne(reference);
    if (transaction.refundedAmount > 0) {
      throw new BadRequestException(
        'Cannot change the status of a transaction with refunds',
      );
    }
    transaction.status = status;
    transaction.updatedAt = new Date().toISOString();
    return transaction;
  }

  private generateReference(): string {
    return `nps_${Date.now().toString(36)}${randomUUID()
      .replace(/-/g, '')
      .slice(0, 12)}`;
  }
}
