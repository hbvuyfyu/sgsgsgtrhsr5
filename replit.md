# HASN Platform

Arabic-language digital services marketplace for game top-ups, app credits, and digital marketing services with an internal wallet, order management, and full admin panel.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at `/api`)
- `pnpm --filter @workspace/hasn run dev` — run the React frontend (port 24924, proxied at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL`, `SESSION_SECRET`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind + shadcn/ui, Wouter routing, TanStack Query
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec in `lib/api-spec/openapi.yaml`)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/db/src/schema/index.ts` — source-of-truth DB schema (Drizzle)
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source-of-truth for contracts)
- `lib/api-client-react/src/generated/api.ts` — generated hooks (do not edit)
- `lib/api-zod/src/generated/api.ts` — generated Zod schemas (do not edit)
- `artifacts/api-server/src/routes/` — all API route handlers
- `artifacts/hasn/src/pages/` — all frontend pages (public + admin)
- `artifacts/hasn/src/components/Layout.tsx` — main layout with header/footer/WhatsApp FAB
- `artifacts/hasn/src/lib/auth.tsx` — auth context with JWT stored in `hasn_token` localStorage key
- `artifacts/hasn/src/index.css` — Silver/White luxury theme (primary: steel blue #2563EB, Tajawal font)

## Architecture decisions

- **Contract-first API**: OpenAPI spec → Orval codegen → typed hooks + Zod schemas. Never write raw fetch calls; always use generated hooks.
- **JWT auth**: Token stored in `localStorage` as `hasn_token`; injected via `setAuthTokenGetter` from `@workspace/api-client-react`. Token getter must be set on app init.
- **Wallet system**: All purchases deduct from internal wallet. Recharge requests go through admin approval flow.
- **Multi-role**: `super_admin` > `admin` > `user`. Price editing restricted to `super_admin` only. Admin panel accessible to both admin roles.
- **RTL-first**: `dir="rtl"` on root HTML element; Tajawal Arabic font; all layout/components built Mobile First + RTL.
- **Image uploads**: Multer → `artifacts/api-server/uploads/`; served at `/api/uploads/:folder/:filename`. Frontend uses raw `fetch` (not hooks) for multipart.

## Product

- **Marketplace**: Browse services by category, search, filter. Buy with wallet balance.
- **Wallet**: Top up via payment methods (with proof upload), view transactions, spend on orders.
- **Orders**: Full lifecycle (pending → processing → completed/failed). Per-order detail view.
- **Admin panel** (`/admin`): Stats dashboard, user management (ban/adjust wallet/role), service CRUD, provider management with API sync, order management, recharge request approval, banner/slider management, categories, settings.
- **Providers**: External API integration for automated order fulfillment.

## User preferences

- Arabic-only UI, RTL layout
- Silver/White luxury theme
- WhatsApp support: 0997821765
- Mobile-first design

## Gotchas

- Always run codegen after changing OpenAPI spec: `pnpm --filter @workspace/api-spec run codegen`
- After seeding or schema changes, run `pnpm --filter @workspace/db run push`
- `login()` and `register()` take the body directly (not wrapped in `{ data: ... }`)
- Use `@workspace/api-client-react` (not sub-path imports) for all generated hooks
- Admin seed credentials: phone `0997821765`, password `admin123`, role `super_admin`

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
