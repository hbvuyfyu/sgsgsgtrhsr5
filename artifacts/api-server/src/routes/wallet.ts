import { Router } from "express";
import { db, walletsTable, walletTransactionsTable, rechargeRequestsTable, paymentMethodsTable, usersTable } from "@workspace/db";
import { eq, desc, and, sql } from "drizzle-orm";
import { authenticate, requireRole } from "../lib/auth";
import { RequestRechargeBody, ListMyTransactionsQueryParams, ListRechargeRequestsQueryParams, UpdateRechargeRequestBody, UpdateRechargeRequestParams } from "@workspace/api-zod";

const router = Router();

router.get("/wallet", authenticate, async (req, res): Promise<void> => {
  const userId = (req as any).user.id;
  const [wallet] = await db.select().from(walletsTable).where(eq(walletsTable.userId, userId));
  if (!wallet) {
    const [newWallet] = await db.insert(walletsTable).values({ userId, balance: "0" }).returning();
    res.json({ id: newWallet.id, userId: newWallet.userId, balance: 0, updatedAt: newWallet.updatedAt });
    return;
  }
  res.json({ id: wallet.id, userId: wallet.userId, balance: parseFloat(wallet.balance), updatedAt: wallet.updatedAt });
});

router.get("/wallet/transactions", authenticate, async (req, res): Promise<void> => {
  const userId = (req as any).user.id;
  const params = ListMyTransactionsQueryParams.safeParse(req.query);
  const page = Number(params.success ? params.data.page : 1) || 1;
  const limit = Number(params.success ? params.data.limit : 20) || 20;
  const offset = (page - 1) * limit;

  const [transactions, countResult] = await Promise.all([
    db.select().from(walletTransactionsTable).where(eq(walletTransactionsTable.userId, userId)).orderBy(desc(walletTransactionsTable.createdAt)).limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(walletTransactionsTable).where(eq(walletTransactionsTable.userId, userId)),
  ]);

  const total = Number(countResult[0].count);
  res.json({
    transactions: transactions.map(t => ({ ...t, amount: parseFloat(t.amount) })),
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
  });
});

router.post("/wallet/recharge", authenticate, async (req, res): Promise<void> => {
  const userId = (req as any).user.id;
  const parsed = RequestRechargeBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [request] = await db.insert(rechargeRequestsTable).values({
    userId,
    amount: String(parsed.data.amount),
    paymentMethodId: parsed.data.paymentMethodId,
    transactionRef: parsed.data.transactionRef ?? null,
    proofImageUrl: parsed.data.proofImageUrl ?? null,
    notes: parsed.data.notes ?? null,
    status: "pending",
  }).returning();

  res.status(201).json({ ...request, amount: parseFloat(request.amount), finalAmount: null });
});

router.get("/wallet/recharge-requests", authenticate, requireRole("super_admin", "admin"), async (req, res): Promise<void> => {
  const params = ListRechargeRequestsQueryParams.safeParse(req.query);
  const page = Number(params.success ? params.data.page : 1) || 1;
  const limit = Number(params.success ? params.data.limit : 20) || 20;
  const offset = (page - 1) * limit;
  const status = params.success ? params.data.status : undefined;

  const conditions = status ? [eq(rechargeRequestsTable.status, status)] : [];

  const [requests, countResult] = await Promise.all([
    db.select({
      id: rechargeRequestsTable.id,
      userId: rechargeRequestsTable.userId,
      amount: rechargeRequestsTable.amount,
      finalAmount: rechargeRequestsTable.finalAmount,
      status: rechargeRequestsTable.status,
      paymentMethodId: rechargeRequestsTable.paymentMethodId,
      transactionRef: rechargeRequestsTable.transactionRef,
      proofImageUrl: rechargeRequestsTable.proofImageUrl,
      notes: rechargeRequestsTable.notes,
      adminNote: rechargeRequestsTable.adminNote,
      createdAt: rechargeRequestsTable.createdAt,
      updatedAt: rechargeRequestsTable.updatedAt,
      userName: usersTable.name,
      userPhone: usersTable.phone,
      paymentMethodName: paymentMethodsTable.name,
    })
    .from(rechargeRequestsTable)
    .leftJoin(usersTable, eq(usersTable.id, rechargeRequestsTable.userId))
    .leftJoin(paymentMethodsTable, eq(paymentMethodsTable.id, rechargeRequestsTable.paymentMethodId))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(rechargeRequestsTable.createdAt))
    .limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(rechargeRequestsTable).where(conditions.length > 0 ? and(...conditions) : undefined),
  ]);

  const total = Number(countResult[0].count);
  res.json({
    requests: requests.map(r => ({ ...r, amount: parseFloat(r.amount), finalAmount: r.finalAmount ? parseFloat(r.finalAmount) : null })),
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
  });
});

router.get("/wallet/recharge-requests/:id", authenticate, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [request] = await db.select().from(rechargeRequestsTable).where(eq(rechargeRequestsTable.id, id));
  if (!request) { res.status(404).json({ error: "Request not found" }); return; }
  res.json({ ...request, amount: parseFloat(request.amount), finalAmount: request.finalAmount ? parseFloat(request.finalAmount) : null });
});

router.patch("/wallet/recharge-requests/:id", authenticate, requireRole("super_admin"), async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const parsed = UpdateRechargeRequestBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [existing] = await db.select().from(rechargeRequestsTable).where(eq(rechargeRequestsTable.id, id));
  if (!existing) { res.status(404).json({ error: "Request not found" }); return; }

  const updateData: any = { status: parsed.data.status, adminNote: parsed.data.adminNote ?? null };
  if (parsed.data.finalAmount != null) updateData.finalAmount = String(parsed.data.finalAmount);

  const [updated] = await db.update(rechargeRequestsTable).set(updateData).where(eq(rechargeRequestsTable.id, id)).returning();

  if (parsed.data.status === "approved") {
    const creditAmount = parsed.data.finalAmount ?? parseFloat(existing.amount);
    const [wallet] = await db.select().from(walletsTable).where(eq(walletsTable.userId, existing.userId));
    const current = wallet ? parseFloat(wallet.balance) : 0;
    const newBalance = current + creditAmount;

    if (wallet) {
      await db.update(walletsTable).set({ balance: String(newBalance) }).where(eq(walletsTable.userId, existing.userId));
    } else {
      await db.insert(walletsTable).values({ userId: existing.userId, balance: String(newBalance) });
    }

    await db.insert(walletTransactionsTable).values({
      userId: existing.userId,
      type: "credit",
      amount: String(creditAmount),
      description: "Wallet recharge approved",
      referenceId: id,
      referenceType: "recharge_request",
    });
  }

  res.json({ ...updated, amount: parseFloat(updated.amount), finalAmount: updated.finalAmount ? parseFloat(updated.finalAmount) : null });
});

export default router;
