# NaijaPay Sandbox

A local NestJS payment-gateway simulator for Nigerian fintech development. It
simulates transaction outcomes, emits webhook payloads, generates references,
and formats transaction requests for Paystack and Flutterwave. This is a
development simulator: state is kept in memory and is cleared when the process
restarts; it does not call real payment gateways.

## Requirements

- Node.js 20 or newer
- npm

## Run locally

```bash
npm install
npm run start:dev
```

The API listens on `http://localhost:3000/api`. Set `PORT` to change the port.
Interactive Swagger UI docs are available at `http://localhost:3000/api/docs`
(OpenAPI JSON at `http://localhost:3000/api/docs-json`).

## Run with Docker

```bash
docker compose up --build
```

The API is available at `http://localhost:3000/api`. To use a different host
port, run `PORT=4000 docker compose up --build`. Stop the container with
`docker compose down`. Transaction state is in memory and is lost when the
container restarts.

## API

All amounts are expressed in the currency's major unit (for example, `1500`
NGN means ₦1,500). Requests and responses use JSON.

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/transactions` | Create a simulated transaction |
| `GET` | `/api/transactions` | List transactions |
| `GET` | `/api/transactions/:reference` | Fetch a transaction |
| `POST` | `/api/transactions/:reference/refunds` | Refund all or part of a successful transaction |
| `POST` | `/api/transactions/:reference/reversal` | Reverse an unrefunded successful transaction |
| `POST` | `/api/webhooks/simulate` | Apply an event and return its webhook payload |
| `GET` | `/api/adapters` | List supported gateway adapters |
| `GET` | `/api/adapters/:gateway/transactions/:reference` | Format a transaction for a gateway |

### Create a transaction

```bash
curl -X POST http://localhost:3000/api/transactions \
  -H 'Content-Type: application/json' \
  -d '{
    "amount": 1500,
    "currency": "NGN",
    "outcome": "successful",
    "gateway": "paystack",
    "customerEmail": "dev@example.com"
  }'
```

`amount` is required. `currency` defaults to `NGN`, `outcome` defaults to
`successful`, and `gateway` defaults to `paystack`. Outcomes can be `pending`, `successful`, or `failed`. Supported currencies
are NGN and USD (case insensitive). Amounts range from 0.01 to 10,000,000,000
with up to two decimal places. Supported gateways are Paystack and Flutterwave.

### Refund and reversal

Omit `amount` to refund the remaining transaction balance. For a partial refund,
pass `{"amount": 500}`. Refunds cannot exceed the remaining amount. A fully
refunded transaction has status `refunded`; partial refunds keep status
`successful`. Reversal is allowed only for successful transactions with no
refunds.

### Simulate a webhook

```bash
curl -X POST http://localhost:3000/api/webhooks/simulate \
  -H 'Content-Type: application/json' \
  -d '{
    "transactionReference": "nps_your-reference",
    "event": "charge.success"
  }'
```

Events are `charge.success`, `charge.failed`, and `charge.reversed`. A pending
payment can succeed or fail. An unrefunded successful payment can reverse.
An event repeating the current status leaves the transaction unchanged. An
out-of-order event that would contradict a terminal status returns HTTP 400. The
simulator updates the transaction status and returns an event ID and a
gateway-neutral payload; it does not make an outbound HTTP request.

### Gateway request format

After creating a transaction, request its gateway-specific shape:

```bash
curl http://localhost:3000/api/adapters/paystack/transactions/nps_your-reference
curl http://localhost:3000/api/adapters/flutterwave/transactions/nps_your-reference
```

The Paystack adapter converts major units to kobo, while Flutterwave receives
the amount in major units.

## Scenario support

| Scenario | Paystack | Flutterwave |
| --- | --- | --- |
| Immediate success or failure | Generic simulator | Generic simulator |
| Refund and reversal | Generic simulator | Generic simulator |
| Create-request formatting | Kobo | Major units |
| Webhook payload preview | Gateway-neutral | Gateway-neutral |
| Pending payment | Generic simulator | Generic simulator |
| Outbound webhook delivery | Planned | Planned |

See [CONTRIBUTING.md](CONTRIBUTING.md) to contribute a scenario. The project is
licensed under the [MIT License](LICENSE).
