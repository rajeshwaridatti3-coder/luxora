# LUXORA — Fashion, Curated.

<p align="center">
  **A Full-Stack Fashion E-Commerce Platform**
  <br />
  Discover. Explore. Shop with confidence.
</p>

<p align="center">
  <a href="https://client-zeta-navy-82.vercel.app">Live Storefront</a> ·
  <a href="https://luxora-s371.onrender.com/health">API Health</a> ·
  <a href="https://github.com/rajeshwaridatti3-coder/luxora">GitHub Repository</a>
</p>

---

## 1. About the Project

**LUXORA** is a full-stack fashion e-commerce application designed around a modern, editorial-inspired shopping experience.

The platform brings together a customer storefront and an administrative studio, supported by a REST API and a PostgreSQL database. Customers can explore collections, discover products, manage their shopping carts, apply discounts, and place orders. Administrators can manage products, inventory, orders, and customer information through a dedicated dashboard.

The visual identity combines a black, ivory, and red palette with fashion-focused imagery, clean layouts, and responsive interactions.

Beyond the interface, LUXORA focuses on important commerce engineering concerns such as server-side price calculation, stock validation, secure authentication, checkout consistency, and idempotent order handling.

## 2. Live Application

| Component | URL |
|---|---|
| Customer Storefront | https://client-zeta-navy-82.vercel.app |
| Backend API | https://luxora-s371.onrender.com |
| API Health Check | https://luxora-s371.onrender.com/health |
| Source Code | https://github.com/rajeshwaridatti3-coder/luxora |

> **Deployment note:** The storefront homepage and backend health endpoint are deployed. Some direct frontend routes and the complete hosted customer/admin journey may still require verification.

## 3. Key Features

### Customer Storefront

- Fashion-focused homepage with campaign sections, featured collections, and promotional content.
- Product discovery with search, category, price, size, colour, and stock filters.
- Sorting, pagination, and detailed product pages.
- Product variant selection with size, colour, and stock availability.
- Persistent customer accounts and shopping carts.
- Cart quantity updates and item removal.
- Coupon validation and server-calculated shipping and order totals.
- Delivery address management during checkout.
- Simulated UPI/card payment outcomes and Cash on Delivery.
- Order confirmation, order history, order details, and eligible order cancellation.
- Gift-voucher page with selectable values and recipient details.

### Admin Studio

- Dashboard metrics for order value, orders, customers, and active products.
- Product creation, editing, activation, and deactivation.
- Product variant management.
- Inventory overview and stock adjustments.
- Auditable inventory movement records.
- Order listing and status management.
- Customer directory and customer order-history details.
- Role-based access to administrative operations.

### Backend and Commerce Logic

- Versioned REST API.
- Request validation using Zod.
- JWT-based authentication and role-based authorization.
- Password hashing using bcrypt.
- Server-side product pricing, coupon validation, shipping, and stock calculations.
- Transaction-safe checkout and conditional stock decrement.
- Bounded retry for checkout transaction conflicts.
- Idempotency-key handling to prevent duplicate order creation.
- Order cancellation with inventory restoration.
- Consistent API error responses and request IDs.

## 4. Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, JavaScript, Vite |
| Routing | React Router |
| Data Fetching | TanStack Query, Axios |
| Client State | Zustand |
| UI Icons | Lucide React |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT, bcrypt |
| Validation | Zod |
| Testing | Vitest, Supertest |
| API Documentation | OpenAPI |
| Containerization | Docker, Docker Compose |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| Database Hosting | PostgreSQL-compatible managed database |

## 5. Application Architecture

LUXORA follows a client-server architecture with a clear separation between the storefront, backend services, and persistent data layer.

```text
                 CUSTOMER / ADMIN
                        |
                        v
              REACT STOREFRONT
              (Vite + React)
                        |
                 HTTP / REST API
                        |
                        v
               EXPRESS BACKEND
                        |
          +-------------+-------------+
          |             |             |
          v             v             v
       AUTH          PRODUCTS       ORDERS
          |             |             |
          +-------------+-------------+
                        |
                        v
                  PRISMA ORM
                        |
                        v
                  POSTGRESQL
```

**Frontend:** Provides the customer shopping experience and administrative interface.

**Backend:** Handles authentication, validation, product operations, cart workflows, checkout, inventory, and order management.

**Database:** Stores users, products, variants, inventory, carts, orders, and related commerce records.

**Prisma:** Provides database access and schema management between the Express application and PostgreSQL.

For additional engineering details, see [`docs/SYSTEM_DESIGN.md`](docs/SYSTEM_DESIGN.md).

## 6. Project Structure

```text
luxora/
│
├── client/                     # React storefront and admin UI
│   ├── src/
│   ├── public/
│   ├── Dockerfile
│   └── package.json
│
├── server/                     # Express backend
│   ├── src/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── seed.js
│   │   └── MIGRATIONS.md
│   ├── Dockerfile
│   ├── openapi.yaml
│   └── package.json
│
├── docs/
│   └── SYSTEM_DESIGN.md
│
├── .env.example
├── docker-compose.yml
├── package.json
└── README.md
```

## 7. Getting Started

### Prerequisites

Install the following before running the project:

- Node.js 20 or later
- npm 10 or later
- Docker Desktop (recommended), or PostgreSQL 15+
- Git

### Option A — Run with Docker Compose

Docker Compose is the recommended way to start the complete application locally.

**Step 1: Clone the repository**

```bash
git clone https://github.com/rajeshwaridatti3-coder/luxora.git
cd luxora/luxora
```

**Step 2: Configure environment variables**

Copy the example environment file:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Update the JWT secrets with strong, unique values.

**Step 3: Start the application**

```bash
docker compose up --build
```

**Step 4: Open the application**

| Service | Local URL |
|---|---|
| Storefront | http://localhost:5173 |
| Backend API | http://localhost:4000 |
| Health Check | http://localhost:4000/health |

Docker Compose starts PostgreSQL and the application services. The local configuration can initialize the schema and seed demo data when `SEED_DEMO_DATA=true`.

### Option B — Run Without Docker

Start a local PostgreSQL instance first.

**Step 1: Clone and enter the project**

```bash
git clone https://github.com/rajeshwaridatti3-coder/luxora.git
cd luxora/luxora
```

**Step 2: Install dependencies**

```bash
npm install
```

**Step 3: Configure environment variables**

Copy `.env.example` to `.env` and configure your local PostgreSQL connection and JWT secrets.

**Step 4: Generate Prisma Client**

```bash
npm run db:generate
```

**Step 5: Apply the development database schema**

```bash
npm run db:migrate -w server
```

**Step 6: Seed demo data**

```bash
npm run db:seed
```

**Step 7: Start frontend and backend**

```bash
npm run dev
```

The storefront will be available at `http://localhost:5173` and the API at `http://localhost:4000`.

## 8. Environment Variables

Create your local `.env` file using `.env.example`.

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_ACCESS_SECRET` | Secret used to sign access tokens |
| `JWT_REFRESH_SECRET` | Secret used to sign refresh tokens |
| `CLIENT_URL` | Frontend origin allowed by backend CORS |
| `PORT` | Backend server port |
| `NODE_ENV` | Application environment |
| `VITE_API_URL` | Frontend API base URL |
| `SEED_DEMO_DATA` | Enables or disables demo data seeding |

**Security guidelines**

- Never commit `.env` files or production secrets.
- Use separate, strong access and refresh token secrets.
- Keep production credentials in the hosting provider's environment settings.
- Do not use local demo credentials in a public production environment.

## 9. Database and Migrations

LUXORA uses PostgreSQL with Prisma ORM.

The Prisma schema is maintained at:

```text
server/prisma/schema.prisma
```

The seed script is located at:

```text
server/prisma/seed.js
```

Generate Prisma Client:

```bash
npm run db:generate
```

Create and apply a development migration:

```bash
npm run db:migrate -w server
```

Seed the local database:

```bash
npm run db:seed
```

For production deployments, generate and commit reviewed Prisma migration files during development, then apply them using:

```bash
npx prisma migrate deploy
```

Do not use `prisma db push` as a replacement for reviewed production migrations.

## 10. API Documentation

LUXORA exposes a versioned REST API.

Base path:

```text
/api/v1
```

The OpenAPI specification is available at:

[`server/openapi.yaml`](server/openapi.yaml)

The API covers the following areas:

- Authentication and user accounts
- Product catalogue and categories
- Product search and filtering
- Shopping cart
- Coupons and discounts
- Checkout and payments
- Customer orders
- Administrative product management
- Inventory management
- Customer management

The backend validates incoming requests and uses a consistent error-response structure.

## 11. Testing

Run the unit test suite:

```bash
npm test
```

Run the PostgreSQL integration tests:

```bash
npm run test:integration
```

The integration suite is designed to exercise important commerce scenarios, including:

- Concurrent attempts to purchase the final available unit.
- Idempotent checkout replay.
- Reuse of an idempotency key across different customers.
- Declined payment rollback.
- Cash-on-Delivery order cancellation.
- Paid-order cancellation and mock refund state.

**Important:** Integration tests require a dedicated disposable PostgreSQL database configured through `TEST_DATABASE_URL`. They are skipped when that variable is absent. Never run integration tests against production data.

## 12. Checkout and Payment Behaviour

The application includes a clearly labelled simulated payment flow.

- UPI and card payments simulate success or decline outcomes.
- No real payment credentials are collected.
- No actual payment is charged.
- A successful simulated payment is recorded as `PAID`.
- A declined payment does not create an order and leaves cart and stock unchanged.
- Cash on Delivery is recorded as `PENDING`.
- Cancellation updates the relevant order and mock payment states.

LUXORA is not connected to a live payment gateway.

## 13. Deployment

The project uses separate hosting for its frontend and backend.

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | Managed PostgreSQL |

### Frontend

The frontend is built using Vite.

Set the following build-time variable in the frontend hosting environment:

```env
VITE_API_URL=https://your-backend-domain/api/v1
```

### Backend

Configure the backend environment with:

```env
DATABASE_URL=your_postgresql_connection_string
JWT_ACCESS_SECRET=your_access_secret
JWT_REFRESH_SECRET=your_refresh_secret
CLIENT_URL=https://your-frontend-domain
NODE_ENV=production
PORT=4000
SEED_DEMO_DATA=false
```

Use HTTPS, managed database backups, restricted database access, secure secrets, and appropriate monitoring for hosted deployments.

## 14. Documentation

Additional project documentation:

| Document | Purpose |
|---|---|
| [`docs/SYSTEM_DESIGN.md`](docs/SYSTEM_DESIGN.md) | Architecture, data model, API design, security, inventory consistency, and scalability |
| [`server/openapi.yaml`](server/openapi.yaml) | API specification |
| [`server/prisma/schema.prisma`](server/prisma/schema.prisma) | Database schema |
| [`.env.example`](.env.example) | Environment configuration template |
| [`docker-compose.yml`](docker-compose.yml) | Local multi-service setup |

## 15. Current Limitations

The following boundaries are intentional and should be considered when evaluating the application:

- UPI and card payments are simulated; no live payment provider is integrated.
- No real payment charges or refunds are processed.
- Email notifications are not connected to an external email service.
- Product image uploads are not connected to an external image-storage service.
- Production demo accounts are not assumed to exist; hosted credentials must be provisioned and verified separately.
- A production release should use committed Prisma migrations and a verified database migration workflow.

## 16. Future Improvements

Potential next steps include:

- Integration with a real payment gateway.
- Email notifications for order updates.
- Cloud-based product image storage.
- Automated end-to-end browser testing.
- Advanced analytics and reporting.
- Improved caching and search infrastructure for larger catalogues.
- CI/CD checks for builds, tests, and database migrations.

---

<p align="center">
  **LUXORA**
  <br />
  *A considered shopping experience, built with thoughtful engineering.*
</p>
