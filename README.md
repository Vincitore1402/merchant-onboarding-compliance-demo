# merchant-onboarding-compliance-demo

Small production-style fintech/compliance backend demo built with Node.js, TypeScript, Fastify, PostgreSQL, Drizzle ORM, Kafka, and gRPC.

## What it does

The service manages merchant onboarding and basic compliance evaluation.

- `POST /merchants` creates a merchant, writes an audit log, and publishes `merchant.created`
- `GET /merchants/:id` returns the merchant with recent onboarding checks and audit logs
- `POST /merchants/:id/evaluate` calls an internal gRPC `RulesService`, stores the decision, updates merchant status, writes an audit log, and publishes `merchant.evaluated`
- `GET /health` returns a basic liveness response
- `GET /ready` checks PostgreSQL and Kafka connectivity
- `GET /metrics` exposes a minimal Prometheus-style text endpoint

## Stack

- Node.js 20+
- TypeScript
- Fastify
- PostgreSQL
- Drizzle ORM + SQL migrations
- Kafka via Redpanda in Docker Compose
- gRPC + Protobuf
- Pino structured logging
- Docker Compose

## Project structure

```text
.
├── docker-compose.yml
├── Dockerfile
├── drizzle.config.ts
├── package.json
├── proto/
│   └── rules.proto
├── scripts/
│   ├── grpc-generate-placeholder.js
│   └── seed.ts
└── src/
    ├── app/
    │   ├── container.ts
    │   ├── context.ts
    │   └── server.ts
    ├── config/
    │   └── env.ts
    ├── infrastructure/
    │   ├── db/
    │   │   ├── client.ts
    │   │   ├── migrations/
    │   │   └── schema.ts
    │   ├── grpc/
    │   │   ├── proto.ts
    │   │   ├── rules.client.ts
    │   │   └── rules.server.ts
    │   └── kafka/
    │       ├── event-bus.ts
    │       ├── kafka.ts
    │       ├── merchant-evaluated.consumer.ts
    │       ├── topics.ts
    │       └── types.ts
    ├── lib/
    │   ├── errors.ts
    │   ├── logger.ts
    │   ├── metrics.ts
    │   └── utils.ts
    ├── modules/
    │   ├── health/
    │   ├── merchant/
    │   └── metrics/
    └── index.ts
```

## Prerequisites

- Node.js 20+
- `pnpm` via Corepack or global install
- Docker + Docker Compose

## Environment

Copy the example file:

```bash
cp .env.example .env
```

Key variables:

- `DATABASE_URL`
- `KAFKA_BROKERS`
- `GRPC_RULES_TARGET`
- `RESTRICTED_COUNTRIES`
- `MANUAL_REVIEW_KEYWORDS`

## Local install and run

Install dependencies:

```bash
corepack enable
pnpm install
```

Start infrastructure only:

```bash
docker compose up -d postgres kafka
```

Run migrations:

```bash
pnpm db:migrate
```

Start the app locally:

```bash
pnpm dev
```

The API will be available at `http://localhost:3000` and the internal gRPC service will listen on `localhost:50051`.

## Full Docker Compose run

To run everything, including the app:

```bash
docker compose up --build
```

This starts:

- `postgres` on `localhost:5432`
- `kafka` via Redpanda on `localhost:9094`
- `app` on `localhost:3000`

The app container runs migrations before boot.

## Database workflow

Generate migration files after schema changes:

```bash
pnpm db:generate
```

Apply migrations:

```bash
pnpm db:migrate
```

Optional seed:

```bash
pnpm seed
```

## Useful scripts

```bash
pnpm dev
pnpm build
pnpm start
pnpm db:generate
pnpm db:migrate
pnpm grpc:generate
pnpm seed
pnpm lint
```

## API examples

Create a merchant:

```bash
curl -X POST http://localhost:3000/merchants \
  -H 'content-type: application/json' \
  -H 'x-actor: onboarding-api' \
  -d '{
    "externalId": "ext_merchant_001",
    "legalName": "Acme Payments LLC",
    "country": "US"
  }'
```

Fetch a merchant:

```bash
curl http://localhost:3000/merchants/<merchant-id>
```

Evaluate a merchant:

```bash
curl -X POST http://localhost:3000/merchants/<merchant-id>/evaluate \
  -H 'x-actor: compliance-analyst'
```

Health and readiness:

```bash
curl http://localhost:3000/health
curl http://localhost:3000/ready
curl http://localhost:3000/metrics
```

## gRPC flow

The `/merchants/:id/evaluate` endpoint does not hardcode rules in the route handler. It calls an internal gRPC `RulesService` defined in [proto/rules.proto](/Users/Ruslan/Projects/merchant-onboarding-compliance-demo/proto/rules.proto).

Rules behavior:

- restricted country => `rejected`
- suspicious legal-name keyword => `manual_review`
- otherwise => `approved`

The gRPC server runs inside the same Node.js process for simplicity, but the client/server split is real and can be moved to separate services later.

## Observability

- Fastify request logging uses Pino
- `x-correlation-id` is accepted and echoed back
- `/health` and `/ready` support liveness/readiness checks
- `/metrics` exposes simple counters

## Kafka notes

- Produces `merchant.created`
- Produces `merchant.evaluated`
- Consumes `merchant.evaluated` and logs it
- Consumer keeps a small in-memory processed-event cache to demonstrate idempotency awareness
- Producer has a simple retry loop around publish

## Outbox note

This demo publishes Kafka events directly after database writes to keep the implementation compact. In a stricter production system, replace this with a transactional outbox to avoid dual-write consistency issues between PostgreSQL and Kafka.
