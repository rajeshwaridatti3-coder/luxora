# LUXORA — Full-stack fashion commerce

A full-stack fashion commerce take-home implementation built with React, Express, PostgreSQL and Prisma. The storefront uses a Editorial Luxe direction: black, ivory and sharp red accents, magazine-style campaign photography and high-contrast fashion merchandising; the API owns pricing, filtering, coupon validation, checkout and inventory consistency.

## Feature coverage

### Customer storefront
- Bold fashion-editorial homepage with campaign tiles, animated marquee, featured collection and responsive layouts.
- Search, category, price-range, size, colour and in-stock filters, sorting, pagination and product detail pages.
- 500 seeded catalogue entries across nine fashion categories (generated studio editions reuse curated product templates and imagery).
- Dedicated gift-voucher page with selectable values, recipient details and account-saved demo voucher codes (no real payment).
- Size/colour variant and stock selection.
- Persistent customer accounts, cart quantity updates and removal.
- Coupon validation, delivery address, server-calculated shipping and totals.
- Explicit mock UPI/card payment success or decline and COD.
- Order confirmation, order history, order detail and eligible customer cancellation.

### Admin studio
- Paid order value, order, customer and active product metrics.
- Product creation, editing, activation/deactivation and variant management.
- Inventory list and stock adjustments with auditable inventory movements.
- Order status management with validated transitions and cancellation stock restoration.
- Customer directory and customer order-history details.

### Backend and reliability
- Versioned REST API, Zod validation, consistent error envelope and request IDs.
- JWT authentication, bcrypt password hashing, customer/admin authorization.
- Server-side product price, coupon, shipping and stock calculations.
- Serializable checkout transaction with conditional stock decrement and bounded retry.
- Unique idempotency keys, same-customer replay, cross-customer replay rejection.
- Atomic order cancellation, stock restoration and mock refund/payment-state handling.
- PostgreSQL constraints/indexes, Prisma schema, seed data and OpenAPI spec.
- Unit tests plus PostgreSQL-backed concurrency, idempotency, decline and cancellation integration tests.

## Requirements
- Node.js 20+
- npm 10+
- Docker Desktop (recommended) or PostgreSQL 15+

## Run with Docker Compose (recommended)

1. Copy `.env.example` to `.env` in the repository root.
2. Replace both JWT secrets with long random values (at least 32 characters for the access secret).
3. Start the full stack:

```bash
docker compose up --build
```

4. Open the storefront at `http://localhost:5173`; API health is `http://localhost:4000/health`.

Compose waits for PostgreSQL health, applies the Prisma schema, and seeds demo accounts/products when `SEED_DEMO_DATA=true` (the local default). For a public deployment, set `SEED_DEMO_DATA=false`, use a managed database and unique production credentials, and do not expose the database port publicly.

## Run locally without Docker for the app

Start PostgreSQL separately, then:

```bash
# From the repository root
cp .env.example .env
npm install
npm run db:generate
npm run db:migrate -w server
npm run db:seed
npm run dev
```

Open `http://localhost:5173`. Ensure `.env` contains a working local `DATABASE_URL` and a strong `JWT_ACCESS_SECRET`.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Customer | `customer@luxora.demo` | `LuxoraDemo!2026` |
| Admin | `admin@luxora.demo` | `LuxoraAdmin!2026` |

These are local demo credentials only. Never publish these credentials or seed demo accounts into a public production environment.

## Mock payment boundary

UPI and card are simulated outcomes only. The UI explicitly tells the user that no real payment credentials are collected and no money is charged. A successful simulated payment is recorded as `PAID`; cancellation marks it `REFUNDED` as a mock state only. A declined payment creates no order and leaves cart and stock unchanged. COD is recorded as payment `PENDING` and becomes `CANCELLED` if the order is cancelled. No live gateway, actual charge or actual refund is connected.

## Tests

```bash
npm test
```

This runs deterministic unit tests for commerce rules. The PostgreSQL integration suite exercises the real Express routes and database transactions, including simultaneous final-unit purchases, idempotent replay, cross-account key reuse, declined payment rollback, COD cancellation and paid-order mock refund:

```bash
# Point this at a dedicated disposable PostgreSQL database with the schema applied.
# Do not point integration tests at production or a database containing user data.
DATABASE_URL="postgresql://user:password@localhost:5432/luxora_test?schema=public" npm run db:generate
DATABASE_URL="postgresql://user:password@localhost:5432/luxora_test?schema=public" npm run db:migrate -w server
TEST_DATABASE_URL="postgresql://user:password@localhost:5432/luxora_test?schema=public" npm run test:integration
```

The integration suite is skipped when `TEST_DATABASE_URL` is absent. Run it against PostgreSQL before submission; the test code is included but a successful run must be confirmed in your environment.

## API documentation and system design
- OpenAPI: `server/openapi.yaml`
- Architecture, schema, API boundaries, concurrency, cancellation, security and scale: `docs/SYSTEM_DESIGN.md`
- Database schema: `server/prisma/schema.prisma`

## Deployment configuration

The included Docker Compose file is a self-hostable single-host deployment baseline, not a managed production platform. For a hosted deployment:

1. Provision managed PostgreSQL and apply committed Prisma migrations.
2. Deploy the API container with `DATABASE_URL`, `JWT_ACCESS_SECRET`, `CLIENT_URL`, `NODE_ENV=production`, and `SEED_DEMO_DATA=false`.
3. Build the client with `VITE_API_URL` set to the public HTTPS API base URL (for example `https://api.example.com/api/v1`). This is a build-time Vite variable.
4. Set `CLIENT_URL` to the exact HTTPS storefront origin for CORS.
5. Enable TLS, database backups, monitoring/log collection, secret rotation and restricted network access.
6. Run unit and PostgreSQL integration tests against a staging database before promoting a release.

The server Docker image uses `prisma db push` for convenient initial local Compose startup. For a production release, generate and commit a Prisma migration directory with `npx prisma migrate dev --name <change>` during development, then use `npx prisma migrate deploy` in the release process. Never run `db push` as a substitute for reviewed production migrations.

## Known boundary

The project implements the assignment's explicitly permitted mock payment flow. It is not connected to a real payment provider, email service, image-upload service or managed hosting account. Those require external credentials/services and should not be represented as already integrated. All core customer/admin flows and backend business rules are implemented in this repository; run the build and database integration suite before calling a deployment submission-ready.
