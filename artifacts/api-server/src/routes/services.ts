import { Router } from "express";
import { db, servicesTable, categoriesTable, providersTable } from "@workspace/db";
import { eq, and, ilike, desc, sql } from "drizzle-orm";
import { authenticate, requireRole } from "../lib/auth";
import { CreateServiceBody, UpdateServiceBody, UpdateServiceParams, DeleteServiceParams, ListServicesQueryParams } from "@workspace/api-zod";

const router = Router();

const serviceFields = {
  id: servicesTable.id,
  name: servicesTable.name,
  description: servicesTable.description,
  imageUrl: servicesTable.imageUrl,
  price: servicesTable.price,
  active: servicesTable.active,
  featured: servicesTable.featured,
  sortOrder: servicesTable.sortOrder,
  providerId: servicesTable.providerId,
  providerServiceId: servicesTable.providerServiceId,
  categoryId: servicesTable.categoryId,
  createdAt: servicesTable.createdAt,
  updatedAt: servicesTable.updatedAt,
  categoryName: categoriesTable.name,
  providerName: providersTable.name,
};

router.get("/services/featured", async (_req, res): Promise<void> => {
  const services = await db
    .select(serviceFields)
    .from(servicesTable)
    .leftJoin(categoriesTable, eq(categoriesTable.id, servicesTable.categoryId))
    .leftJoin(providersTable, eq(providersTable.id, servicesTable.providerId))
    .where(and(eq(servicesTable.featured, true), eq(servicesTable.active, true)))
    .orderBy(servicesTable.sortOrder)
    .limit(20);
  res.json(services.map(s => ({ ...s, price: parseFloat(s.price), providerPrice: null })));
});

router.get("/services", async (req, res): Promise<void> => {
  const params = ListServicesQueryParams.safeParse(req.query);
  const page = Number(params.success ? params.data.page : 1) || 1;
  const limit = Number(params.success ? params.data.limit : 20) || 20;
  const offset = (page - 1) * limit;

  const conditions = [];
  if (params.success) {
    if (params.data.categoryId) conditions.push(eq(servicesTable.categoryId, Number(params.data.categoryId)));
    if (params.data.featured !== undefined) conditions.push(eq(servicesTable.featured, params.data.featured));
    if (params.data.active !== undefined) conditions.push(eq(servicesTable.active, params.data.active));
    if (params.data.providerId) conditions.push(eq(servicesTable.providerId, Number(params.data.providerId)));
    if (params.data.search) conditions.push(ilike(servicesTable.name, `%${params.data.search}%`));
  }

  const [services, countResult] = await Promise.all([
    db.select(serviceFields).from(servicesTable)
      .leftJoin(categoriesTable, eq(categoriesTable.id, servicesTable.categoryId))
      .leftJoin(providersTable, eq(providersTable.id, servicesTable.providerId))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(servicesTable.sortOrder, desc(servicesTable.createdAt))
      .limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(servicesTable).where(conditions.length > 0 ? and(...conditions) : undefined),
  ]);

  const total = Number(countResult[0].count);
  res.json({
    services: services.map(s => ({ ...s, price: parseFloat(s.price), providerPrice: null })),
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
  });
});

router.get("/services/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [service] = await db.select(serviceFields).from(servicesTable)
    .leftJoin(categoriesTable, eq(categoriesTable.id, servicesTable.categoryId))
    .leftJoin(providersTable, eq(providersTable.id, servicesTable.providerId))
    .where(eq(servicesTable.id, id));
  if (!service) { res.status(404).json({ error: "Service not found" }); return; }
  res.json({ ...service, price: parseFloat(service.price), providerPrice: null });
});

router.post("/services", authenticate, requireRole("super_admin", "admin"), async (req, res): Promise<void> => {
  const parsed = CreateServiceBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const data = { ...parsed.data, price: String(parsed.data.price), providerPrice: parsed.data.providerPrice != null ? String(parsed.data.providerPrice) : null };
  const [service] = await db.insert(servicesTable).values(data).returning();
  res.status(201).json({ ...service, price: parseFloat(service.price), providerPrice: null });
});

router.patch("/services/:id", authenticate, requireRole("super_admin", "admin"), async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const parsed = UpdateServiceBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const reqUser = (req as any).user;
  if ((parsed.data.price !== undefined || parsed.data.providerPrice !== undefined) && reqUser.role !== "super_admin") {
    res.status(403).json({ error: "Only super admin can modify prices" });
    return;
  }

  const updateData: any = { ...parsed.data };
  if (parsed.data.price !== undefined) updateData.price = String(parsed.data.price);
  if (parsed.data.providerPrice !== undefined) updateData.providerPrice = String(parsed.data.providerPrice);

  const [updated] = await db.update(servicesTable).set(updateData).where(eq(servicesTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Service not found" }); return; }
  res.json({ ...updated, price: parseFloat(updated.price), providerPrice: null });
});

router.delete("/services/:id", authenticate, requireRole("super_admin", "admin"), async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(servicesTable).where(eq(servicesTable.id, id));
  res.sendStatus(204);
});

export default router;
