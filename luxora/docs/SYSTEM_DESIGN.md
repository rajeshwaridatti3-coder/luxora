# LUXORA — System design and engineering decisions

## 1. Architecture
The application is a React single-page storefront and admin studio backed by a versioned Express API. TanStack Query owns server-state fetching/cache invalidation; Zustand stores the signed-in user and small UI/cart indicators. The API validates request payloads with Zod, applies authentication and role checks, and uses Prisma to persist data in PostgreSQL. The database is authoritative for price, coupon eligibility and stock.

## 2. Data model
- `User` has `CUSTOMER` or `ADMIN` role; a user owns one cart, saved addresses and orders.
- `Category` has many `Product` records. Products own size/colour `ProductVariant` rows; SKU is unique and stock is an integer.
- `Cart` and `CartItem` persist the customer's selected variants. Cart prices are not trusted at checkout.
- `Coupon` stores its code, type/value, active window, minimum subtotal, maximum discount and usage limit/count.
- `Order` stores a unique order number and unique idempotency key, immutable delivery-address JSON snapshot, integer-paise totals and status. `OrderItem` stores a purchase-time snapshot of product name, SKU, size, colour, price and quantity.
- `Payment` is one-to-one with an order. This assignment build deliberately records simulated UPI/card results and COD status; it is not a payment gateway.
- `InventoryMovement` is an append-only record of stock deltas for checkout, cancellation and admin adjustments. There is no separate order-status-history table in this version.

All money is integer paise. Foreign keys, unique constraints and indexes support data integrity and common lookup paths.

## 3. API boundaries
Routes live under `/api/v1`. Public routes expose categories and active product search/detail. Authenticated customer routes manage cart, coupon validation, checkout, order history/detail and eligible cancellation. Admin routes expose metrics, product CRUD/deactivation, variant editing, inventory adjustment, order transitions and customer details. Zod validation errors return 400; authentication 401; role violations 403; missing records 404; business/stock/idempotency conflicts 409; mock payment decline 402. Errors share `{ error: { code, message, details } }`; responses include `X-Request-ID` for log correlation.

## 4. Checkout and concurrency
Checkout re-reads cart items and product prices inside a PostgreSQL `Serializable` transaction. For every cart line it executes a conditional update equivalent to `UPDATE ProductVariant SET stock = stock - quantity WHERE id = ? AND stock >= quantity`. If any row count is zero, the transaction aborts. Order, order-item snapshots, payment record, inventory movements, coupon usage and cart clearing commit together or roll back together. Serialization conflicts are retried a bounded number of times. A unique idempotency key replays the original order for the same customer and rejects reuse by another account.

For the final-unit scenario, two independent transactions may race, but the database's row-level write conflict/serializable validation prevents both decrements from committing. The losing request retries and then observes insufficient stock. The integration test `server/src/commerce.integration.test.js` exercises this against a disposable PostgreSQL database.

## 5. Cancellation and payment consistency
Customers may cancel only `PENDING` or `CONFIRMED` orders; admins can use the same legal transition graph. The status transition is conditional and the stock restoration, positive inventory movements and payment-state update occur in the same transaction. A simulated paid UPI/card payment becomes `REFUNDED` (a mock state only); pending COD becomes `CANCELLED`. A second cancellation cannot restore stock again because `CANCELLED` is terminal. Shipped and delivered orders cannot be cancelled through this flow. No actual refunds or external payment calls occur.

## 6. Security
Passwords are bcrypt-hashed. Access tokens are short-lived JWTs; admin endpoints require an ADMIN role. Helmet headers, a restrictive content security policy, CORS allow-list, JSON body size limit, rate limiting, Zod validation and Prisma parameterization are applied. Production startup requires a configured 32-character JWT secret. Real payment credentials are neither collected nor stored. Never commit `.env` or real secrets.

## 7. Deployment and scale
Docker Compose runs PostgreSQL, API and Nginx-served client. The API container synchronizes the Prisma schema on first start and can seed demo data when `SEED_DEMO_DATA=true`; disable demo seeding for public deployments. Set `VITE_API_URL` at client build time and `CLIENT_URL` at API runtime to the actual HTTPS origins. For production, use managed PostgreSQL, TLS, strong secrets, backups, restricted database network access, monitoring, and CI migrations. This take-home container uses `prisma db push` for convenient first boot; production releases should generate and commit Prisma migration SQL and use `prisma migrate deploy`.

For 100k products and 10k concurrent users, add CDN/object storage for images, a managed connection pool, cache hot catalogue reads, use a dedicated search service only when PostgreSQL search is insufficient, queue email/analytics work, and scale stateless API replicas. Keep inventory writes on the primary database. Measure query plans and load before adding infrastructure; the assignment asks for reasoning, not provisioning at that scale.
