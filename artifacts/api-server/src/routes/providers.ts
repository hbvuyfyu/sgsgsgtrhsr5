import { Router } from "express";
import { db, providersTable, servicesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { authenticate, requireRole, auditLog } from "../lib/auth";
import { CreateProviderBody, UpdateProviderBody, UpdateProviderParams, DeleteProviderParams, SyncProviderParams } from "@workspace/api-zod";
import { logger } from "../lib/logger";

const router = Router();

router.get("/providers", authenticate, requireRole("super_admin", "admin"), async (req, res): Promise<void> => {
  const providers = await db
    .select({
      id: providersTable.id,
      name: providersTable.name,
      apiUrl: providersTable.apiUrl,
      active: providersTable.active,
      description: providersTable.description,
      createdAt: providersTable.createdAt,
      updatedAt: providersTable.updatedAt,
      servicesCount: sql<number>`(SELECT COUNT(*) FROM services WHERE provider_id = ${providersTable.id})`,
    })
    .from(providersTable);
  res.json(providers.map(p => ({ ...p, servicesCount: Number(p.servicesCount) })));
});

router.post("/providers", authenticate, requireRole("super_admin"), async (req, res): Promise<void> => {
  const parsed = CreateProviderBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [provider] = await db.insert(providersTable).values(parsed.data).returning();
  await auditLog((req as any).user.id, "create_provider", "provider", provider.id, undefined, req.ip);
  res.status(201).json({ ...provider, servicesCount: 0 });
});

router.get("/providers/:id", authenticate, requireRole("super_admin", "admin"), async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [provider] = await db.select().from(providersTable).where(eq(providersTable.id, id));
  if (!provider) { res.status(404).json({ error: "Provider not found" }); return; }
  res.json(provider);
});

router.patch("/providers/:id", authenticate, requireRole("super_admin"), async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const parsed = UpdateProviderBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [updated] = await db.update(providersTable).set(parsed.data).where(eq(providersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Provider not found" }); return; }
  res.json(updated);
});

router.delete("/providers/:id", authenticate, requireRole("super_admin"), async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(providersTable).where(eq(providersTable.id, id));
  res.sendStatus(204);
});

router.post("/providers/:id/sync", authenticate, requireRole("super_admin"), async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const [provider] = await db.select().from(providersTable).where(eq(providersTable.id, id));
  if (!provider) { res.status(404).json({ error: "Provider not found" }); return; }

  try {
    const response = await fetch(`${provider.apiUrl}/services?key=${provider.apiKey}`, {
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      res.json({ synced: 0, total: 0, message: "Provider API returned an error", errors: `HTTP ${response.status}` });
      return;
    }

    const data = await response.json() as any[];
    if (!Array.isArray(data)) {
      res.json({ synced: 0, total: 0, message: "Provider returned unexpected format", errors: "Expected array" });
      return;
    }

    let synced = 0;
    for (const item of data) {
      const margin = 0;
      const providerPrice = parseFloat(item.rate ?? item.price ?? "0");
      const price = providerPrice * (1 + margin);

      await db.insert(servicesTable).values({
        name: item.name ?? `Service ${item.service}`,
        description: item.category ?? null,
        price: String(price),
        providerPrice: String(providerPrice),
        providerId: id,
        providerServiceId: String(item.service ?? item.id),
        active: false,
      }).onConflictDoNothing();
      synced++;
    }

    res.json({ synced, total: data.length, message: `Synced ${synced} services from provider` });
  } catch (err) {
    logger.error({ err }, "Provider sync failed");
    res.json({ synced: 0, total: 0, message: "Failed to connect to provider", errors: String(err) });
  }
});

export default router;
