import { Router } from "express";
import { db, siteSettingsTable, paymentMethodsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { authenticate, requireRole } from "../lib/auth";
import { UpdateSettingsBody, CreatePaymentMethodBody, UpdatePaymentMethodBody } from "@workspace/api-zod";

const router = Router();

async function getOrCreateSettings() {
  const existing = await db.select().from(siteSettingsTable);
  if (existing.length > 0) return existing[0];
  const [created] = await db.insert(siteSettingsTable).values({
    siteName: "HASN",
    supportWhatsapp: "0997821765",
    globalProfitMargin: "0",
  }).returning();
  return created;
}

router.get("/settings", async (_req, res): Promise<void> => {
  const settings = await getOrCreateSettings();
  res.json({ ...settings, globalProfitMargin: parseFloat(settings.globalProfitMargin) });
});

router.patch("/settings", authenticate, requireRole("super_admin"), async (req, res): Promise<void> => {
  const parsed = UpdateSettingsBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const settings = await getOrCreateSettings();
  const updateData: any = { ...parsed.data };
  if (parsed.data.globalProfitMargin !== undefined) updateData.globalProfitMargin = String(parsed.data.globalProfitMargin);
  const [updated] = await db.update(siteSettingsTable).set(updateData).where(eq(siteSettingsTable.id, settings.id)).returning();
  res.json({ ...updated, globalProfitMargin: parseFloat(updated.globalProfitMargin) });
});

router.get("/payment-methods", async (_req, res): Promise<void> => {
  const methods = await db.select().from(paymentMethodsTable).where(eq(paymentMethodsTable.active, true)).orderBy(paymentMethodsTable.sortOrder);
  res.json(methods);
});

router.post("/payment-methods", authenticate, requireRole("super_admin"), async (req, res): Promise<void> => {
  const parsed = CreatePaymentMethodBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [method] = await db.insert(paymentMethodsTable).values(parsed.data).returning();
  res.status(201).json(method);
});

router.patch("/payment-methods/:id", authenticate, requireRole("super_admin"), async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const parsed = UpdatePaymentMethodBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [updated] = await db.update(paymentMethodsTable).set(parsed.data).where(eq(paymentMethodsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Payment method not found" }); return; }
  res.json(updated);
});

router.delete("/payment-methods/:id", authenticate, requireRole("super_admin"), async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(paymentMethodsTable).where(eq(paymentMethodsTable.id, id));
  res.sendStatus(204);
});

export default router;
