import { INestApplication } from '@nestjs/common';
import { createApp } from '../main';

describe('Payment lifecycle over HTTP', () => {
  let app: INestApplication;
  let base: string;

  beforeAll(async () => {
    app = await createApp();
    await app.listen(0, '127.0.0.1');
    base = await app.getUrl();
  });

  afterAll(async () => {
    await app?.close();
  });

  function post(path: string, body: object) {
    return fetch(base + '/api' + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  it('settles pending payments and rejects conflicting events and over-refunds', async () => {
    const created = await post('/transactions', { amount: 0.3, outcome: 'pending' });
    expect(created.status).toBe(201);
    const { reference, status } = await created.json();
    expect(status).toBe('pending');

    const event = (name: string) => post('/webhooks/simulate', {
      transactionReference: reference,
      event: name,
    });
    expect((await event('charge.success')).status).toBe(201);
    expect((await event('charge.success')).status).toBe(201);
    expect((await event('charge.failed')).status).toBe(400);

    const refund = (amount: number) => post('/transactions/' + reference + '/refunds', { amount });
    expect((await refund(0.1)).status).toBe(201);
    expect((await event('charge.reversed')).status).toBe(400);
    expect((await refund(0.21)).status).toBe(400);
    const finalRefund = await refund(0.2);
    expect(finalRefund.status).toBe(201);
    expect((await finalRefund.json()).transaction).toMatchObject({
      status: 'refunded',
      refundedAmount: 0.3,
    });
  });
});
