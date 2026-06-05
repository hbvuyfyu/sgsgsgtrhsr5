---
name: HASN admin seed
description: How to seed the admin user for the HASN platform
---

## Admin user credentials
- Phone: `0997821765`
- Password: `admin123`
- Role: `super_admin`

## Seeding approach
- Register via the API `/api/auth/register` (creates user with role=user)
- Then `UPDATE users SET role='super_admin' WHERE phone='0997821765'` via direct DB
- Ensure wallet row exists: `INSERT INTO wallets (user_id, balance) VALUES ($uid, 0) ON CONFLICT DO NOTHING`
- Seed site settings: `INSERT INTO site_settings (site_name, support_whatsapp, global_profit_margin) VALUES ('HASN', '0997821765', 0) ON CONFLICT DO NOTHING`

**Why:** The register endpoint doesn't allow setting role, so elevation must be done directly via DB. Use ESM import syntax when running Node scripts in this monorepo (it's `"type": "module"`).

**How to apply:** Run the seeding steps whenever starting fresh with a clean DB.
