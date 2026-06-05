---
name: HASN auth patterns
description: JWT auth setup, import paths, and generated function call signatures for the HASN platform
---

## Auth token flow
- Token stored in `localStorage` key `hasn_token`
- Must call `setAuthTokenGetter(() => localStorage.getItem("hasn_token"))` on app init AND after login/register
- Import `setAuthTokenGetter` from `@workspace/api-client-react` (re-exported from index), NOT from sub-paths like `/src/custom-fetch`

## Generated function signatures
- `login(loginInput: LoginInput)` — takes body directly, NOT `{ data: ... }`
- `register(registerInput: RegisterInput)` — same, direct body
- All hooks: import from `@workspace/api-client-react` (the package exports everything from `./src/index.ts`)
- Sub-path imports like `@workspace/api-client-react/src/custom-fetch` are NOT in package.json `exports` and will fail at runtime in Vite

**Why:** Orval generates functions that take the body as the first argument. The `{ data: ... }` wrapper is a TanStack Query mutation conventions pattern but the underlying fetch functions don't use it.

**How to apply:** Whenever calling generated API functions directly (not via hooks), pass the body directly. When using mutation hooks, the hook wrapper takes `{ data: body }` but the underlying function doesn't.
