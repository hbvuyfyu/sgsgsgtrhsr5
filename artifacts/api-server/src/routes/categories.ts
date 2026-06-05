import { Router } from "express";
import { db, categoriesTable, servicesTable } from "@workspace/db";
import { eq, and, isNull, sql } from "drizzle-orm";
import { authenticate, requireRole } from "../lib/auth";
import { CreateCategoryBody, UpdateCategoryBody, UpdateCategoryParams, DeleteCategoryParams, ListCategoriesQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/categories", async (req, res): Promise<void> => {
  const params = ListCategoriesQueryParams.safeParse(req.query);
  const activeFilter = params.success ? params.data.active : undefined;
  const conditions = [];
  if (activeFilter !== undefined) conditions.push(eq(categoriesTable.active, activeFilter));

  const all = await db.select({
    id: categoriesTable.id,
    name: categoriesTable.name,
    description: categoriesTable.description,
    imageUrl: categoriesTable.imageUrl,
    active: categoriesTable.active,
    featured: categoriesTable.featured,
    sortOrder: categoriesTable.sortOrder,
    parentId: categoriesTable.parentId,
    createdAt: categoriesTable.createdAt,
    servicesCount: sql<number>`(SELECT COUNT(*) FROM services WHERE category_id = ${categoriesTable.id})`,
  }).from(categoriesTable).where(conditions.length > 0 ? and(...conditions) : undefined).orderBy(categoriesTable.sortOrder);

  const roots = all.filter(c => !c.parentId).map(c => ({
    ...c,
    servicesCount: Number(c.servicesCount),
    children: all.filter(child => child.parentId === c.id).map(ch => ({ ...ch, servicesCount: Number(ch.servicesCount), children: [] })),
  }));

  res.json(roots);
});

router.post("/categories", authenticate, requireRole("super_admin", "admin"), async (req, res): Promise<void> => {
  const parsed = CreateCategoryBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [cat] = await db.insert(categoriesTable).values(parsed.data).returning();
  res.status(201).json({ ...cat, servicesCount: 0, children: [] });
});

router.get("/categories/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [cat] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, id));
  if (!cat) { res.status(404).json({ error: "Category not found" }); return; }
  const children = await db.select().from(categoriesTable).where(eq(categoriesTable.parentId, id));
  res.json({ ...cat, servicesCount: 0, children });
});

router.patch("/categories/:id", authenticate, requireRole("super_admin", "admin"), async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const parsed = UpdateCategoryBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [updated] = await db.update(categoriesTable).set(parsed.data).where(eq(categoriesTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Category not found" }); return; }
  res.json({ ...updated, servicesCount: 0, children: [] });
});

router.delete("/categories/:id", authenticate, requireRole("super_admin", "admin"), async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(categoriesTable).where(eq(categoriesTable.id, id));
  res.sendStatus(204);
});

router.get("/categories/:id/services", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const services = await db.select().from(servicesTable).where(and(eq(servicesTable.categoryId, id), eq(servicesTable.active, true)));
  res.json(services.map(s => ({ ...s, price: parseFloat(s.price), providerPrice: null })));
});

export default router;
