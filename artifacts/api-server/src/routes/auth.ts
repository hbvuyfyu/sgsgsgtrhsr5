import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable, walletsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { signToken, authenticate } from "../lib/auth";
import { RegisterBody, LoginBody } from "@workspace/api-zod";

const router = Router();

router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = RegisterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { phone, password, name } = parsed.data;

  const existing = await db.select().from(usersTable).where(eq(usersTable.phone, phone));
  if (existing.length > 0) {
    res.status(400).json({ error: "Phone number already registered" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const [user] = await db.insert(usersTable).values({ phone, name, passwordHash, role: "user" }).returning();

  await db.insert(walletsTable).values({ userId: user.id, balance: "0" });

  const token = signToken({ userId: user.id, role: user.role });
  res.status(201).json({
    user: { id: user.id, phone: user.phone, name: user.name, role: user.role, banned: user.banned, createdAt: user.createdAt },
    token,
  });
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { phone, password } = parsed.data;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.phone, phone));
  if (!user) {
    res.status(401).json({ error: "Invalid phone or password" });
    return;
  }
  if (user.banned) {
    res.status(401).json({ error: "Account is banned" });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid phone or password" });
    return;
  }

  const [wallet] = await db.select().from(walletsTable).where(eq(walletsTable.userId, user.id));

  const token = signToken({ userId: user.id, role: user.role });
  res.json({
    user: {
      id: user.id, phone: user.phone, name: user.name, role: user.role,
      banned: user.banned, walletBalance: wallet ? parseFloat(wallet.balance) : 0,
      createdAt: user.createdAt,
    },
    token,
  });
});

router.post("/auth/logout", (_req, res): void => {
  res.json({ success: true, message: "Logged out" });
});

router.get("/auth/me", authenticate, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const [wallet] = await db.select().from(walletsTable).where(eq(walletsTable.userId, user.id));
  res.json({
    id: user.id, phone: user.phone, name: user.name, role: user.role,
    banned: user.banned, walletBalance: wallet ? parseFloat(wallet.balance) : 0,
    createdAt: user.createdAt, updatedAt: user.updatedAt,
  });
});

export default router;
