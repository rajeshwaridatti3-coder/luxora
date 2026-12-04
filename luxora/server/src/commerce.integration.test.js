import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";

const enabled = Boolean(process.env.TEST_DATABASE_URL);
describe.skipIf(!enabled)("PostgreSQL commerce integration", () => {
  let app, db, hashPassword, tokens = [], userIds = [], productId, variantId, categoryId;
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const address = { fullName: "Integration Buyer", phone: "9876543210", line1: "10 Test Street", city: "Pune", state: "Maharashtra", postalCode: "411001", country: "India" };

  beforeAll(async () => {
    process.env.NODE_ENV = "test";
    process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
    process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || "integration-test-secret-at-least-32-characters";
    ({ default: app } = await import("./index.js"));
    ({ db, hashPassword } = await import("./lib.js"));
    const category = await db.category.create({ data: { name: `Integration ${suffix}`, slug: `integration-${suffix}` } });
    categoryId = category.id;
    const product = await db.product.create({ data: { name: `Concurrency ${suffix}`, slug: `concurrency-${suffix}`, description: "Integration product for transactional stock tests.", pricePaise: 100000, imageUrl: "https://example.com/product.jpg", categoryId } });
    productId = product.id;
    const variant = await db.productVariant.create({ data: { productId, sku: `INT-${suffix}`, size: "M", color: "Ivory", stock: 1 } });
    variantId = variant.id;
    for (let i = 0; i < 3; i++) {
      const user = await db.user.create({ data: { name: `Integration ${i}`, email: `integration-${i}-${suffix}@example.test`, passwordHash: await hashPassword("IntegrationPass!123") } });
      userIds.push(user.id);
      const cart = await db.cart.create({ data: { userId: user.id } });
      if (i < 2) await db.cartItem.create({ data: { cartId: cart.id, variantId, quantity: 1 } });
      const login = await request(app).post("/api/v1/auth/login").send({ email: user.email, password: "IntegrationPass!123" });
      expect(login.status).toBe(200);
      tokens.push(login.body.token);
    }
  });

  afterAll(async () => {
    if (!db) return;
    if (!categoryId || !productId || !variantId) { await db.$disconnect(); return; }
    const orders = await db.order.findMany({ where: { userId: { in: userIds } }, select: { id: true } });
    const orderIds = orders.map(o => o.id);
    await db.inventoryMovement.deleteMany({ where: { OR: [{ variantId }, { orderId: { in: orderIds } }] } });
    await db.payment.deleteMany({ where: { orderId: { in: orderIds } } });
    await db.orderItem.deleteMany({ where: { orderId: { in: orderIds } } });
    await db.order.deleteMany({ where: { id: { in: orderIds } } });
    await db.cartItem.deleteMany({ where: { cart: { userId: { in: userIds } } } });
    await db.cart.deleteMany({ where: { userId: { in: userIds } } });
    await db.user.deleteMany({ where: { id: { in: userIds } } });
    await db.productVariant.deleteMany({ where: { id: variantId } });
    await db.product.deleteMany({ where: { id: productId } });
    await db.category.deleteMany({ where: { id: categoryId } });
    await db.$disconnect();
  });

  it("prevents two customers from buying the final unit concurrently", async () => {
    const payload = tokenIndex => ({
      address, method: "UPI", demoOutcome: "success",
      idempotencyKey: `concurrent-${suffix}-${tokenIndex}`
    });
    const results = await Promise.all([
      request(app).post("/api/v1/checkout").set("Authorization", `Bearer ${tokens[0]}`).send(payload(0)),
      request(app).post("/api/v1/checkout").set("Authorization", `Bearer ${tokens[1]}`).send(payload(1))
    ]);
    expect(results.map(r => r.status).sort()).toEqual([201, 409]);
    expect(await db.productVariant.findUnique({ where: { id: variantId } }).then(v => v.stock)).toBe(0);
  });

  it("replays an idempotent checkout, blocks cross-account replay, and restores stock once on cancellation", async () => {
    const secondVariant = await db.productVariant.create({ data: { productId, sku: `CANCEL-${suffix}`, size: "L", color: "Stone", stock: 1 } });
    const cart = await db.cart.findUnique({ where: { userId: userIds[2] } });
    await db.cartItem.create({ data: { cartId: cart.id, variantId: secondVariant.id, quantity: 1 } });
    const key = `cancel-flow-${suffix}`;
    const first = await request(app).post("/api/v1/checkout").set("Authorization", `Bearer ${tokens[2]}`).send({ address, method: "COD", idempotencyKey: key });
    expect(first.status).toBe(201);
    const replay = await request(app).post("/api/v1/checkout").set("Authorization", `Bearer ${tokens[2]}`).send({ address, method: "COD", idempotencyKey: key });
    expect(replay.status).toBe(200);
    expect(replay.body.replayed).toBe(true);
    const crossAccount = await request(app).post("/api/v1/checkout").set("Authorization", `Bearer ${tokens[0]}`).send({ address, method: "COD", idempotencyKey: key });
    expect(crossAccount.status).toBe(409);
    const cancelled = await request(app).post(`/api/v1/orders/${first.body.order.id}/cancel`).set("Authorization", `Bearer ${tokens[2]}`);
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.order.status).toBe("CANCELLED");
    expect(cancelled.body.order.payment.status).toBe("CANCELLED");
    expect(await db.productVariant.findUnique({ where: { id: secondVariant.id } }).then(v => v.stock)).toBe(1);
    const duplicateCancel = await request(app).post(`/api/v1/orders/${first.body.order.id}/cancel`).set("Authorization", `Bearer ${tokens[2]}`);
    expect(duplicateCancel.status).toBe(409);
    expect(await db.productVariant.findUnique({ where: { id: secondVariant.id } }).then(v => v.stock)).toBe(1);
    await db.inventoryMovement.deleteMany({ where: { variantId: secondVariant.id } });
    await db.productVariant.delete({ where: { id: secondVariant.id } });
  });

  it("keeps cart and stock untouched on declined payment and marks a mock refund on paid-order cancellation", async () => {
    const paidVariant = await db.productVariant.create({ data: { productId, sku: `PAID-${suffix}`, size: "S", color: "Blush", stock: 1 } });
    const cart = await db.cart.findUnique({ where: { userId: userIds[2] } });
    await db.cartItem.create({ data: { cartId: cart.id, variantId: paidVariant.id, quantity: 1 } });
    const declined = await request(app).post("/api/v1/checkout").set("Authorization", `Bearer ${tokens[2]}`).send({ address, method: "CARD", demoOutcome: "decline", idempotencyKey: `declined-${suffix}` });
    expect(declined.status).toBe(402);
    expect(await db.productVariant.findUnique({ where: { id: paidVariant.id } }).then(v => v.stock)).toBe(1);
    expect(await db.cartItem.count({ where: { cartId: cart.id, variantId: paidVariant.id } })).toBe(1);
    const paid = await request(app).post("/api/v1/checkout").set("Authorization", `Bearer ${tokens[2]}`).send({ address, method: "CARD", demoOutcome: "success", idempotencyKey: `paid-${suffix}` });
    expect(paid.status).toBe(201);
    expect(paid.body.order.payment.status).toBe("PAID");
    const cancel = await request(app).post(`/api/v1/orders/${paid.body.order.id}/cancel`).set("Authorization", `Bearer ${tokens[2]}`);
    expect(cancel.status).toBe(200);
    expect(cancel.body.order.payment.status).toBe("REFUNDED");
    expect(await db.productVariant.findUnique({ where: { id: paidVariant.id } }).then(v => v.stock)).toBe(1);
    await db.inventoryMovement.deleteMany({ where: { variantId: paidVariant.id } });
    await db.productVariant.delete({ where: { id: paidVariant.id } });
  });
});
