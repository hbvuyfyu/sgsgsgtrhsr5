import { Router } from "express";
import { db, usersTable, ordersTable, rechargeRequestsTable, servicesTable, providersTable, walletTransactionsTable, auditLogsTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { authenticate, requireRole } from "../lib/auth";
import { ListAuditLogsQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/admin/stats", authenticate, requireRole("super_admin", "admin"), async (_req, res): Promise<void> => {
  const [
    usersCount,
    ordersCount,
    pendingRechargesCount,
    activeServicesCount,
    providersCount,
    revenueResult,
    recentOrders,
    recentRecharges,
  ] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(usersTable),
    db.select({ count: sql<number>`count(*)` }).from(ordersTable),
    db.select({ count: sql<number>`count(*)` }).from(rechargeRequestsTable).where(eq(rechargeRequestsTable.status, "pending")),
    db.select({ count: sql<number>`count(*)` }).from(servicesTable).where(eq(servicesTable.active, true)),
    db.select({ count: sql<number>`count(*)` }).from(providersTable),
    db.select({ total: sql<number>`COALESCE(SUM(total_price::numeric), 0)` }).from(ordersTable).where(eq(ordersTable.status, "completed")),
    db.select({
      id: ordersTable.id, userId: ordersTable.userId, serviceId: ordersTable.serviceId,
      quantity: ordersTable.quantity, unitPrice: ordersTable.unitPrice, totalPrice: ordersTable.totalPrice,
      status: ordersTable.status, targetId: ordersTable.targetId, createdAt: ordersTable.createdAt,
      updatedAt: ordersTable.updatedAt,
    }).from(ordersTable).orderBy(desc(ordersTable.createdAt)).limit(5),
    db.select().from(rechargeRequestsTable).orderBy(desc(rechargeRequestsTable.createdAt)).limit(5),
  ]);

  res.json({
    totalUsers: Number(usersCount[0].count),
    totalOrders: Number(ordersCount[0].count),
    totalRevenue: parseFloat(String(revenueResult[0].total)),
    pendingRecharges: Number(pendingRechargesCount[0].count),
    activeServices: Number(activeServicesCount[0].count),
    totalProviders: Number(providersCount[0].count),
    recentOrders: recentOrders.map(o => ({ ...o, unitPrice: parseFloat(o.unitPrice), totalPrice: parseFloat(o.totalPrice), providerOrderId: null, notes: null })),
    recentRecharges: recentRecharges.map(r => ({ ...r, amount: parseFloat(r.amount), finalAmount: r.finalAmount ? parseFloat(r.finalAmount) : null })),
  });
});

router.get("/admin/audit-logs", authenticate, requireRole("super_admin"), async (req, res): Promise<void> => {
  const params = ListAuditLogsQueryParams.safeParse(req.query);
  const page = Number(params.success ? params.data.page : 1) || 1;
  const limit = Number(params.success ? params.data.limit : 50) || 50;
  const offset = (page - 1) * limit;

  const [logs, countResult] = await Promise.all([
    db.select().from(auditLogsTable).orderBy(desc(auditLogsTable.createdAt)).limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(auditLogsTable),
  ]);

  const total = Number(countResult[0].count);
  res.json({
    logs: logs.map(l => ({ ...l, userName: null })),
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
  });
});

export default router;
