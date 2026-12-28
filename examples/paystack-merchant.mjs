import { createHmac, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';

const secret = process.env.NAIJAPAY_PAYSTACK_WEBHOOK_SECRET;
if (!secret) throw new Error('Set NAIJAPAY_PAYSTACK_WEBHOOK_SECRET to a local test secret');

const paidOrders = new Set();
let failNext = process.env.FAIL_FIRST_DELIVERY === '1';
const port = Number(process.env.MERCHANT_PORT ?? 3100);

createServer(async (request, response) => {
  if (request.method === 'GET' && request.url === '/orders') {
    response.setHeader('content-type', 'application/json');
    response.end(JSON.stringify([...paidOrders]));
    return;
  }
  if (request.method !== 'POST' || request.url !== '/webhook') {
    response.writeHead(404).end();
    return;
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 16_384) {
      response.writeHead(413).end();
      return;
    }
    chunks.push(chunk);
  }
  const body = Buffer.concat(chunks);
  const expected = createHmac('sha512', secret).update(body).digest();
  const signature = Buffer.from(request.headers['x-paystack-signature'] ?? '', 'hex');
  if (signature.length !== expected.length || !timingSafeEqual(signature, expected)) {
    response.writeHead(401).end();
    return;
  }

  let event;
  try {
    event = JSON.parse(body);
  } catch {
    response.writeHead(400).end();
    return;
  }
  if (event?.event !== 'charge.success' || typeof event.data?.reference !== 'string') {
    response.writeHead(400).end();
    return;
  }

  if (failNext) {
    failNext = false;
    response.writeHead(503).end();
    return;
  }
  paidOrders.add(event.data.reference);
  response.writeHead(204).end();
}).listen(port, '127.0.0.1', () => console.log(`Merchant ready on http://127.0.0.1:${port}`));
