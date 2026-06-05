import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable, walletsTable, walletTransactionsTable } from "@workspace/db";
import { eq, ilike, and, desc, sql } from "drizzle-orm";
import { authenticate, requireRole, auditLog } from "../lib/auth";
import { UpdateUserBody, UpdateUserParams, DeleteUserParams, BanUserParams, UnbanUserParams, AdjustUserWalletBody, AdjustUserWalletParams, ListUsersQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/users", authenticate, requireRole("super_admin", "admin"), async (req, res): Promise<void> => {
  const params = ListUsersQueryParams.safeParse(req.query);
  const page = Number(params.success ? params.data.page : 1) || 1;
  const limit = Number(params.success ? params.data.limit : 20) || 20;
  const offset = (page - 1) * limit;
  const search = params.success ? params.data.search : undefined;
  const role = params.success ? params.data.role : undefined;
  const banned = params.success ? params.data.banned : undefined;

  let query = db
    .select({
      id: usersTable.id,
      phone: usersTable.phone,
      name: usersTable.name,
      role: usersTable.role,
      banned: usersTable.banned,
      createdAt: usersTable.createdAt,
      updatedAt: usersTable.updatedAt,
      walletBalance: walletsTable.balance,
    })
    .from(usersTable)
    .leftJoin(walletsTable, eq(walletsTable.userId, usersTable.id))
    .orderBy(desc(usersTable.createdAt))
    .$dynamic();

  const conditions = [];
  if (search) conditions.push(ilike(usersTable.name, `%${search}%`));
  if (role) conditions.push(eq(usersTable.role, role));
  if (banned !== undefined) conditions.push(eq(usersTable.banned, banned));
  if (conditions.length > 0) query = query.where(and(...conditions));

  const [users, countResult] = await Promise.all([
    query.limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(usersTable),
  ]);

  const total = Number(countResult[0].count);
  res.json({
    users: users.map(u => ({ ...u, walletBalance: u.walletBalance ? parseFloat(u.walletBalance) : 0 })),
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
  });
});

router.get("/users/:id", authenticate, requireRole("super_admin", "admin"), async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [user] = await db
    .select({ id: usersTable.id, phone: usersTable.phone, name: usersTable.name, role: usersTable.role, banned: usersTable.banned, createdAt: usersTable.createdAt, updatedAt: usersTable.updatedAt, walletBalance: walletsTable.balance })
    .from(usersTable)
    .leftJoin(walletsTable, eq(walletsTable.userId, usersTable.id))
    .where(eq(usersTable.id, id));
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.json({ ...user, walletBalance: user.walletBalance ? parseFloat(user.walletBalance) : 0 });
});

router.patch("/users/:id", authenticate, requireRole("super_admin", "admin"), async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const parsed = UpdateUserBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const reqUser = (req as any).user;
  if (parsed.data.role && reqUser.role !== "super_admin") {
    res.status(403).json({ error: "Only super admin can change roles" });
    return;
  }

  const [updated] = await db.update(usersTable).set(parsed.data).where(eq(usersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "User not found" }); return; }
  await auditLog(reqUser.id, "update_user", "user", id, JSON.stringify(parsed.data), req.ip);
  res.json({ id: updated.id, phone: updated.phone, name: updated.name, role: updated.role, banned: updated.banned, createdAt: updated.createdAt });
});

router.delete("/users/:id", authenticate, requireRole("super_admin"), async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(usersTable).where(eq(usersTable.id, id));
  await auditLog((req as any).user.id, "delete_user", "user", id, undefined, req.ip);
  res.sendStatus(204);
});

router.patch("/users/:id/ban", authenticate, requireRole("super_admin", "admin"), async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [updated] = await db.update(usersTable).set({ banned: true }).where(eq(usersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "User not found" }); return; }
  await auditLog((req as any).user.id, "ban_user", "user", id, undefined, req.ip);
  res.json({ id: updated.id, phone: updated.phone, name: updated.name, role: updated.role, banned: updated.banned, createdAt: updated.createdAt });
});

router.patch("/users/:id/unban", authenticate, requireRole("super_admin", "admin"), async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [updated] = await db.update(usersTable).set({ banned: false }).where(eq(usersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "User not found" }); return; }
  res.json({ id: updated.id, phone: updated.phone, name: updated.name, role: updated.role, banned: updated.banned, createdAt: updated.createdAt });
});

router.patch("/users/:id/wallet-adjust", authenticate, requireRole("super_admin", "admin"), async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const parsed = AdjustUserWalletBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { amount, reason } = parsed.data;
  const [wallet] = await db.select().from(walletsTable).where(eq(walletsTable.userId, id));
  if (!wallet) { res.status(404).json({ error: "Wallet not found" }); return; }

  const newBalance = parseFloat(wallet.balance) + amount;
  if (newBalance < 0) { res.status(400).json({ error: "Insufficient balance" }); return; }

  const [updated] = await db.update(walletsTable).set({ balance: String(newBalance) }).where(eq(walletsTable.userId, id)).returning();
  await db.insert(walletTransactionsTable).values({
    userId: id,
    type: amount >= 0 ? "credit" : "debit",
    amount: String(Math.abs(amount)),
    description: reason,
    referenceType: "admin_adjustment",
  });
  await auditLog((req as any).user.id, "adjust_wallet", "user", id, `amount: ${amount}, reason: ${reason}`, req.ip);
  res.json({ id: updated.id, userId: updated.userId, balance: parseFloat(updated.balance), updatedAt: updated.updatedAt });
});

export default router;
