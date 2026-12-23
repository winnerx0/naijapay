import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { CreateTransactionDto } from '../transactions/dto/create-transaction.dto';
import { TransactionsModule } from '../transactions/transactions.module';
import { TransactionsService } from '../transactions/transactions.service';
import { AdaptersController } from './adapters.controller';
import { AdaptersService } from './adapters.service';
import { FlutterwaveAdapter } from './flutterwave.adapter';
import { PaystackAdapter } from './paystack.adapter';

describe('AdaptersService and gateway adapters', () => {
  let transactions: TransactionsService;
  let adapters: AdaptersService;
  let controller: AdaptersController;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [TransactionsModule],
      controllers: [AdaptersController],
      providers: [AdaptersService],
    }).compile();

    transactions = moduleRef.get(TransactionsService);
    adapters = moduleRef.get(AdaptersService);
    controller = moduleRef.get(AdaptersController);
  });

  it('lists supported gateway adapters', () => {
    expect(controller.list()).toEqual(['paystack', 'flutterwave']);
  });

  it('formats a transaction for paystack in kobo (case-insensitive)', () => {
    const tx = transactions.create(
      Object.assign(new CreateTransactionDto(), {
        amount: 19.99,
        currency: 'NGN',
        customerEmail: 'pay@example.com',
      }),
    );

    expect(controller.format('PAYSTACK', tx.reference)).toEqual({
      gateway: 'paystack',
      request: {
        email: 'pay@example.com',
        amount: 1999,
        currency: 'NGN',
        reference: tx.reference,
        metadata: { simulator: 'naijapay-sandbox' },
      },
    });
  });

  it('formats a transaction for flutterwave in major units', () => {
    const tx = transactions.create(
      Object.assign(new CreateTransactionDto(), {
        amount: 1500.5,
        currency: 'NGN',
        gateway: 'flutterwave',
        customerEmail: 'flw@example.com',
      }),
    );

    expect(controller.format('flutterwave', tx.reference)).toEqual({
      gateway: 'flutterwave',
      request: {
        tx_ref: tx.reference,
        amount: 1500.5,
        currency: 'NGN',
        customer: { email: 'flw@example.com' },
        meta: { simulator: 'naijapay-sandbox' },
      },
    });
  });

  it('falls back to customer@example.com when customerEmail is omitted', () => {
    const tx = transactions.create(
      Object.assign(new CreateTransactionDto(), { amount: 500 }),
    );

    expect(new PaystackAdapter().formatTransaction(tx).email).toBe(
      'customer@example.com',
    );
    expect(new FlutterwaveAdapter().formatTransaction(tx).customer).toEqual({
      email: 'customer@example.com',
    });
  });

  it('throws NotFoundException for an unknown gateway', () => {
    const tx = transactions.create(
      Object.assign(new CreateTransactionDto(), { amount: 500 }),
    );

    expect(() => adapters.format('unknown', tx.reference)).toThrow(
      NotFoundException,
    );
  });

  it('throws NotFoundException for an unknown transaction reference', () => {
    expect(() => adapters.format('paystack', 'nps_missing')).toThrow(
      NotFoundException,
    );
  });
});
