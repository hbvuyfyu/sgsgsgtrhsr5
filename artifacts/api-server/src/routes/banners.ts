import { Router } from "express";
import { db, bannersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { authenticate, requireRole } from "../lib/auth";
import { CreateBannerBody, UpdateBannerBody, ListBannersQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/banners", async (req, res): Promise<void> => {
  const params = ListBannersQueryParams.safeParse(req.query);
  const activeFilter = params.success ? params.data.active : undefined;
  const conditions = activeFilter !== undefined ? [eq(bannersTable.active, activeFilter)] : [];
  const banners = await db.select().from(bannersTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(bannersTable.sortOrder);
  res.json(banners);
});

router.post("/banners", authenticate, requireRole("super_admin", "admin"), async (req, res): Promise<void> => {
  const parsed = CreateBannerBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [banner] = await db.insert(bannersTable).values(parsed.data).returning();
  res.status(201).json(banner);
});

router.patch("/banners/:id", authenticate, requireRole("super_admin", "admin"), async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const parsed = UpdateBannerBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [updated] = await db.update(bannersTable).set(parsed.data).where(eq(bannersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Banner not found" }); return; }
  res.json(updated);
});

router.delete("/banners/:id", authenticate, requireRole("super_admin", "admin"), async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(bannersTable).where(eq(bannersTable.id, id));
  res.sendStatus(204);
});

export default router;
