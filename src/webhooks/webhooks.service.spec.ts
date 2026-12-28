import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { CreateTransactionDto } from '../transactions/dto/create-transaction.dto';
import { TransactionsModule } from '../transactions/transactions.module';
import { TransactionsService } from '../transactions/transactions.service';
import { WebhooksController } from './webhooks.controller';
import { WebhooksService } from './webhooks.service';

describe('WebhooksService', () => {
  let transactions: TransactionsService;
  let webhooks: WebhooksService;
  let controller: WebhooksController;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [TransactionsModule],
      controllers: [WebhooksController],
      providers: [WebhooksService],
    }).compile();

    transactions = moduleRef.get(TransactionsService);
    webhooks = moduleRef.get(WebhooksService);
    controller = moduleRef.get(WebhooksController);
  });

  it.each([
    ['charge.success', 'successful'],
    ['charge.failed', 'failed'],
    ['charge.reversed', 'reversed'],
  ] as const)(
    'applies %s event and returns formatted webhook payload',
    (event, expectedStatus) => {
      const tx = transactions.create(
        Object.assign(new CreateTransactionDto(), {
          amount: 1500,
          currency: 'NGN',
          gateway: 'paystack',
          outcome: event === 'charge.reversed' ? 'successful' : 'pending',
        }),
      );

      const payload = controller.simulate({
        transactionReference: tx.reference,
        event,
      });

      expect(payload.id).toMatch(/^evt_[a-f0-9]{32}$/);
      expect(payload.event).toBe(event);
      expect(() => new Date(payload.createdAt).toISOString()).not.toThrow();
      expect(payload.data).toEqual({
        reference: tx.reference,
        amount: 1500,
        currency: 'NGN',
        status: expectedStatus,
        gateway: 'paystack',
      });
      expect(transactions.findOne(tx.reference).status).toBe(expectedStatus);
    },
  );

  it('throws NotFoundException when transaction does not exist', () => {
    expect(() =>
      webhooks.simulate({
        transactionReference: 'nps_missing',
        event: 'charge.success',
      }),
    ).toThrow(NotFoundException);
  });

  it('throws BadRequestException when simulating webhook on a refunded transaction', () => {
    const tx = transactions.create(
      Object.assign(new CreateTransactionDto(), { amount: 1000 }),
    );
    transactions.refund(tx.reference, { amount: 250 });

    expect(() =>
      webhooks.simulate({
        transactionReference: tx.reference,
        event: 'charge.reversed',
      }),
    ).toThrow(BadRequestException);
  });
});
