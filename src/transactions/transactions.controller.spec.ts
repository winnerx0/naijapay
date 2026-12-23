import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { RefundTransactionDto } from './dto/refund-transaction.dto';
import { TransactionsController } from './transactions.controller';
import { TransactionsService } from './transactions.service';

describe('TransactionsController', () => {
  let controller: TransactionsController;
  let pipe: ValidationPipe;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [TransactionsController],
      providers: [TransactionsService],
    }).compile();

    controller = moduleRef.get(TransactionsController);
    pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    });
  });

  it('creates, lists, fetches, refunds, and reverses a transaction', async () => {
    const createBody = (await pipe.transform(
      { amount: 2000, customerEmail: 'buyer@example.com' },
      { type: 'body', metatype: CreateTransactionDto },
    )) as CreateTransactionDto;

    const created = controller.create(createBody);
    expect(controller.findAll()).toEqual([created]);
    expect(controller.findOne(created.reference)).toEqual(created);

    const refundBody = (await pipe.transform(
      { amount: 500 },
      { type: 'body', metatype: RefundTransactionDto },
    )) as RefundTransactionDto;
    const refunded = controller.refund(created.reference, refundBody);
    expect(refunded.transaction.refundedAmount).toBe(500);
    expect(refunded.transaction.status).toBe('successful');

    const second = controller.create(
      (await pipe.transform(
        { amount: 1000 },
        { type: 'body', metatype: CreateTransactionDto },
      )) as CreateTransactionDto,
    );
    expect(controller.reverse(second.reference).status).toBe('reversed');
  });

  it('rejects invalid CreateTransactionDto payloads via ValidationPipe', async () => {
    await expect(
      pipe.transform(
        { amount: -50, gateway: 'stripe' },
        { type: 'body', metatype: CreateTransactionDto },
      ),
    ).rejects.toThrow(BadRequestException);

    await expect(
      pipe.transform(
        { amount: 500, unexpected: true },
        { type: 'body', metatype: CreateTransactionDto },
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects invalid RefundTransactionDto payloads via ValidationPipe', async () => {
    await expect(
      pipe.transform(
        { amount: 10.123 },
        { type: 'body', metatype: RefundTransactionDto },
      ),
    ).rejects.toThrow(BadRequestException);
  });
});
