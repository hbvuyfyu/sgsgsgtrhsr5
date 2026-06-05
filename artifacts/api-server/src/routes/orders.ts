import { Router } from "express";
import { db, ordersTable, servicesTable, walletsTable, walletTransactionsTable, usersTable, providersTable } from "@workspace/db";
import { eq, desc, and, sql } from "drizzle-orm";
import { authenticate, requireRole } from "../lib/auth";
import { CreateOrderBody, UpdateOrderBody, UpdateOrderParams, ListOrdersQueryParams } from "@workspace/api-zod";
import { logger } from "../lib/logger";

const router = Router();

router.get("/orders", authenticate, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const params = ListOrdersQueryParams.safeParse(req.query);
  const page = Number(params.success ? params.data.page : 1) || 1;
  const limit = Number(params.success ? params.data.limit : 20) || 20;
  const offset = (page - 1) * limit;

  const conditions = [];
  if (user.role === "user") {
    conditions.push(eq(ordersTable.userId, user.id));
  } else if (params.success && params.data.userId) {
    conditions.push(eq(ordersTable.userId, Number(params.data.userId)));
  }
  if (params.success && params.data.status) conditions.push(eq(ordersTable.status, params.data.status));

  const [orders, countResult] = await Promise.all([
    db.select({
      id: ordersTable.id,
      userId: ordersTable.userId,
      serviceId: ordersTable.serviceId,
      quantity: ordersTable.quantity,
      unitPrice: ordersTable.unitPrice,
      totalPrice: ordersTable.totalPrice,
      status: ordersTable.status,
      targetId: ordersTable.targetId,
      providerOrderId: ordersTable.providerOrderId,
      notes: ordersTable.notes,
      createdAt: ordersTable.createdAt,
      updatedAt: ordersTable.updatedAt,
      serviceName: servicesTable.name,
      serviceImageUrl: servicesTable.imageUrl,
      userName: usersTable.name,
      userPhone: usersTable.phone,
    })
    .from(ordersTable)
    .leftJoin(servicesTable, eq(servicesTable.id, ordersTable.serviceId))
    .leftJoin(usersTable, eq(usersTable.id, ordersTable.userId))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(ordersTable.createdAt))
    .limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(ordersTable).where(conditions.length > 0 ? and(...conditions) : undefined),
  ]);

  const total = Number(countResult[0].count);
  res.json({
    orders: orders.map(o => ({ ...o, unitPrice: parseFloat(o.unitPrice), totalPrice: parseFloat(o.totalPrice) })),
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
  });
});

router.post("/orders", authenticate, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [service] = await db.select().from(servicesTable).where(eq(servicesTable.id, parsed.data.serviceId));
  if (!service || !service.active) { res.status(400).json({ error: "Service not available" }); return; }

  const unitPrice = parseFloat(service.price);
  const totalPrice = unitPrice * parsed.data.quantity;

  const [wallet] = await db.select().from(walletsTable).where(eq(walletsTable.userId, user.id));
  const balance = wallet ? parseFloat(wallet.balance) : 0;
  if (balance < totalPrice) { res.status(400).json({ error: "Insufficient wallet balance" }); return; }

  const newBalance = balance - totalPrice;
  await db.update(walletsTable).set({ balance: String(newBalance) }).where(eq(walletsTable.userId, user.id));

  const [order] = await db.insert(ordersTable).values({
    userId: user.id,
    serviceId: parsed.data.serviceId,
    quantity: parsed.data.quantity,
    unitPrice: String(unitPrice),
    totalPrice: String(totalPrice),
    targetId: parsed.data.targetId,
    notes: parsed.data.notes ?? null,
    status: "pending",
  }).returning();

  await db.insert(walletTransactionsTable).values({
    userId: user.id,
    type: "debit",
    amount: String(totalPrice),
    description: `Order #${order.id} - ${service.name}`,
    referenceId: order.id,
    referenceType: "order",
  });

  if (service.providerId && service.providerServiceId) {
    try {
      const [provider] = await db.select().from(providersTable).where(eq(providersTable.id, service.providerId));
      if (provider) {
        const providerRes = await fetch(`${provider.apiUrl}/order`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key: provider.apiKey, service: service.providerServiceId, link: parsed.data.targetId, quantity: parsed.data.quantity }),
          signal: AbortSignal.timeout(15000),
        });
        if (providerRes.ok) {
          const result = await providerRes.json() as any;
          await db.update(ordersTable).set({ status: "processing", providerOrderId: String(result.order ?? result.id ?? "") }).where(eq(ordersTable.id, order.id));
          order.status = "processing";
        }
      }
    } catch (err) {
      logger.warn({ err, orderId: order.id }, "Provider auto-fulfill failed, order stays pending");
    }
  }

  res.status(201).json({ ...order, unitPrice, totalPrice });
});

router.get("/orders/:id", authenticate, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const [order] = await db.select({
    id: ordersTable.id,
    userId: ordersTable.userId,
    serviceId: ordersTable.serviceId,
    quantity: ordersTable.quantity,
    unitPrice: ordersTable.unitPrice,
    totalPrice: ordersTable.totalPrice,
    status: ordersTable.status,
    targetId: ordersTable.targetId,
    providerOrderId: ordersTable.providerOrderId,
    notes: ordersTable.notes,
    createdAt: ordersTable.createdAt,
    updatedAt: ordersTable.updatedAt,
    serviceName: servicesTable.name,
    serviceImageUrl: servicesTable.imageUrl,
    userName: usersTable.name,
    userPhone: usersTable.phone,
  }).from(ordersTable)
    .leftJoin(servicesTable, eq(servicesTable.id, ordersTable.serviceId))
    .leftJoin(usersTable, eq(usersTable.id, ordersTable.userId))
    .where(eq(ordersTable.id, id));

  if (!order) { res.status(404).json({ error: "Order not found" }); return; }
  if (user.role === "user" && order.userId !== user.id) { res.status(403).json({ error: "Forbidden" }); return; }

  res.json({ ...order, unitPrice: parseFloat(order.unitPrice), totalPrice: parseFloat(order.totalPrice) });
});

router.patch("/orders/:id", authenticate, requireRole("super_admin", "admin"), async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const parsed = UpdateOrderBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [updated] = await db.update(ordersTable).set(parsed.data).where(eq(ordersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Order not found" }); return; }
  res.json({ ...updated, unitPrice: parseFloat(updated.unitPrice), totalPrice: parseFloat(updated.totalPrice) });
});

export default router;
