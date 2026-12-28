import { INestApplication } from '@nestjs/common';
import { createHmac } from 'node:crypto';
import { createServer, Server } from 'node:http';
import { AddressInfo } from 'node:net';
import { createApp } from '../main';

describe('Paystack merchant workflow over HTTP', () => {
  let app: INestApplication;
  let receiver: Server;
  const secret = 'local-test-secret';
  const originalUrl = process.env.NAIJAPAY_PAYSTACK_WEBHOOK_URL;
  const originalSecret = process.env.NAIJAPAY_PAYSTACK_WEBHOOK_SECRET;

  afterAll(async () => {
    await app?.close();
    if (receiver?.listening) {
      await new Promise<void>((resolve, reject) => {
        receiver.close((error) => error ? reject(error) : resolve());
      });
    }
    if (originalUrl === undefined) delete process.env.NAIJAPAY_PAYSTACK_WEBHOOK_URL;
    else process.env.NAIJAPAY_PAYSTACK_WEBHOOK_URL = originalUrl;
    if (originalSecret === undefined) delete process.env.NAIJAPAY_PAYSTACK_WEBHOOK_SECRET;
    else process.env.NAIJAPAY_PAYSTACK_WEBHOOK_SECRET = originalSecret;
  });

  it('retries a failed delivery and records a duplicated payment once', async () => {
    const attempts: { id: string | undefined; body: string }[] = [];
    const paid = new Set<string>();
    receiver = createServer(async (req, res) => {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const body = Buffer.concat(chunks).toString();
      if (req.headers['x-paystack-signature'] !== createHmac('sha512', secret).update(body).digest('hex')) {
        res.writeHead(401).end();
        return;
      }
      attempts.push({ id: req.headers['x-naijapay-event-id'] as string, body });
      if (attempts.length === 1) {
        res.writeHead(503).end();
        return;
      }
      paid.add(JSON.parse(body).data.reference);
      res.writeHead(204).end();
    });
    await new Promise<void>((resolve) => receiver.listen(0, '127.0.0.1', resolve));
    process.env.NAIJAPAY_PAYSTACK_WEBHOOK_URL =
      `http://127.0.0.1:${(receiver.address() as AddressInfo).port}/webhook`;
    process.env.NAIJAPAY_PAYSTACK_WEBHOOK_SECRET = secret;

    app = await createApp();
    await app.listen(0, '127.0.0.1');
    const base = (await app.getUrl()) + '/api';
    const created = await fetch(base + '/transactions', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ amount: 15.01, outcome: 'pending' }),
    });
    expect(created.status).toBe(201);
    const { reference } = await created.json();
    const verify = async () => (await fetch(base + '/paystack/transaction/verify/' + reference)).json();
    expect((await verify()).data).toMatchObject({ status: 'pending', amount: 1501 });
    const deliver = async () => (await fetch(
      base + '/paystack/transactions/' + reference + '/deliver-success',
      { method: 'POST' },
    )).json();

    const failed = await deliver();
    expect(failed).toMatchObject({ delivered: false, receiverStatus: 503 });
    expect(failed.id).toMatch(/^evt_/);
    expect(await deliver()).toEqual({ id: failed.id, delivered: true, receiverStatus: 204 });
    expect(await deliver()).toEqual({ id: failed.id, delivered: true, receiverStatus: 204 });
    expect(attempts).toHaveLength(3);
    for (const attempt of attempts) {
      expect(attempt).toEqual(attempts[0]);
      expect(attempt.id).toBe(failed.id);
    }
    expect(JSON.parse(attempts[0].body)).toMatchObject({
      event: 'charge.success',
      data: { reference, status: 'success', amount: 1501, currency: 'NGN' },
    });
    expect([...paid]).toEqual([reference]);
    expect((await verify()).data.status).toBe('success');
  });
});
