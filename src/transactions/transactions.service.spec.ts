import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { TransactionsService } from './transactions.service';

function makeCreateDto(
  overrides: Partial<CreateTransactionDto>,
): CreateTransactionDto {
  return Object.assign(new CreateTransactionDto(), {
    amount: 1500,
    ...overrides,
  });
}

describe('TransactionsService', () => {
  let service: TransactionsService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [TransactionsService],
    }).compile();

    service = moduleRef.get(TransactionsService);
  });

  describe('create', () => {
    it('creates a transaction with default values', () => {
      const tx = service.create(makeCreateDto({ amount: 1500 }));

      expect(tx.reference).toMatch(/^nps_[a-z0-9]+$/);
      expect(tx.amount).toBe(1500);
      expect(tx.currency).toBe('NGN');
      expect(tx.status).toBe('successful');
      expect(tx.gateway).toBe('paystack');
      expect(tx.customerEmail).toBeUndefined();
      expect(tx.refundedAmount).toBe(0);
      expect(tx.createdAt).toBe(tx.updatedAt);
      expect(() => new Date(tx.createdAt).toISOString()).not.toThrow();
    });

    it('uppercases currency and preserves explicit fields', () => {
      const tx = service.create(
        makeCreateDto({
          amount: 250.5,
          currency: 'usd',
          outcome: 'failed',
          gateway: 'flutterwave',
          customerEmail: 'dev@example.com',
        }),
      );

      expect(tx.amount).toBe(250.5);
      expect(tx.currency).toBe('USD');
      expect(tx.status).toBe('failed');
      expect(tx.gateway).toBe('flutterwave');
      expect(tx.customerEmail).toBe('dev@example.com');
    });
  });

  describe('findAll and findOne', () => {
    it('returns an empty list initially and includes created transactions', () => {
      expect(service.findAll()).toEqual([]);

      const first = service.create(makeCreateDto({ amount: 1000 }));
      const second = service.create(makeCreateDto({ amount: 2000 }));

      expect(service.findAll()).toEqual([first, second]);
    });

    it('finds an existing transaction by reference', () => {
      const created = service.create(makeCreateDto({ amount: 1200 }));

      expect(service.findOne(created.reference)).toEqual(created);
    });

    it('throws NotFoundException for an unknown reference', () => {
      expect(() => service.findOne('nps_missing')).toThrow(NotFoundException);
    });
  });

  describe('refund', () => {
    it('refunds the full remaining amount when amount is omitted', () => {
      const created = service.create(makeCreateDto({ amount: 1500 }));

      const { transaction, refund } = service.refund(created.reference, {});

      expect(refund.reference).toMatch(/^rfd_[a-f0-9]{32}$/);
      expect(refund.transactionReference).toBe(created.reference);
      expect(refund.amount).toBe(1500);
      expect(transaction.refundedAmount).toBe(1500);
      expect(transaction.status).toBe('refunded');
    });

    it('keeps status successful on partial refund and marks refunded once fully refunded', () => {
      const created = service.create(makeCreateDto({ amount: 100.3 }));

      const first = service.refund(created.reference, { amount: 50.1 });
      expect(first.refund.amount).toBe(50.1);
      expect(first.transaction.refundedAmount).toBe(50.1);
      expect(first.transaction.status).toBe('successful');

      const second = service.refund(created.reference, { amount: 50.2 });
      expect(second.refund.amount).toBe(50.2);
      expect(second.transaction.refundedAmount).toBe(100.3);
      expect(second.transaction.status).toBe('refunded');
    });

    it('throws NotFoundException for an unknown transaction', () => {
      expect(() => service.refund('nps_missing', { amount: 100 })).toThrow(
        NotFoundException,
      );
    });

    it('rejects refunds for failed transactions', () => {
      const failed = service.create(
        makeCreateDto({ amount: 1000, outcome: 'failed' }),
      );

      expect(() => service.refund(failed.reference, {})).toThrow(
        BadRequestException,
      );
    });

    it('rejects refunds for reversed transactions', () => {
      const created = service.create(makeCreateDto({ amount: 1000 }));
      service.reverse(created.reference);

      expect(() => service.refund(created.reference, {})).toThrow(
        BadRequestException,
      );
    });

    it('rejects refunds exceeding the remaining amount', () => {
      const created = service.create(makeCreateDto({ amount: 1000 }));
      service.refund(created.reference, { amount: 600 });

      expect(() => service.refund(created.reference, { amount: 500 })).toThrow(
        BadRequestException,
      );
    });

    it('rejects refunds on an already fully refunded transaction', () => {
      const created = service.create(makeCreateDto({ amount: 500 }));
      service.refund(created.reference, {});

      expect(() => service.refund(created.reference, {})).toThrow(
        BadRequestException,
      );
    });
  });

  describe('reverse', () => {
    it('reverses an unrefunded successful transaction', () => {
      const created = service.create(makeCreateDto({ amount: 2500 }));

      const reversed = service.reverse(created.reference);

      expect(reversed.status).toBe('reversed');
    });

    it('throws NotFoundException for an unknown transaction', () => {
      expect(() => service.reverse('nps_missing')).toThrow(NotFoundException);
    });

    it('rejects reversing non-successful transactions', () => {
      const failed = service.create(
        makeCreateDto({ amount: 1000, outcome: 'failed' }),
      );
      expect(() => service.reverse(failed.reference)).toThrow(
        BadRequestException,
      );

      const refunded = service.create(makeCreateDto({ amount: 1000 }));
      service.refund(refunded.reference, {});
      expect(() => service.reverse(refunded.reference)).toThrow(
        BadRequestException,
      );

      const reversed = service.create(makeCreateDto({ amount: 1000 }));
      service.reverse(reversed.reference);
      expect(() => service.reverse(reversed.reference)).toThrow(
        BadRequestException,
      );
    });

    it('rejects reversing a partially refunded transaction', () => {
      const created = service.create(makeCreateDto({ amount: 1000 }));
      service.refund(created.reference, { amount: 200 });

      expect(() => service.reverse(created.reference)).toThrow(
        BadRequestException,
      );
    });
  });

  describe('updateStatus', () => {
    it('updates the status of an unrefunded transaction', () => {
      const created = service.create(makeCreateDto({ amount: 1000, outcome: 'pending' }));

      const updated = service.updateStatus(created.reference, 'failed');

      expect(updated.status).toBe('failed');
    });

    it('throws NotFoundException for an unknown transaction', () => {
      expect(() => service.updateStatus('nps_missing', 'failed')).toThrow(
        NotFoundException,
      );
    });

    it('rejects status changes on transactions with refunds', () => {
      const created = service.create(makeCreateDto({ amount: 1000 }));
      service.refund(created.reference, { amount: 100 });

      expect(() => service.updateStatus(created.reference, 'failed')).toThrow(
        BadRequestException,
      );
    });
  });
});
