---
name: api-contract
description: Use for any API call, TypeScript API type, error handling, or mock data in this repo.
---

# API Contract Rules (smartchukti-frontend)

Always read `docs/API.md` and `docs/PLAN.md` before writing or updating any API call, type, or mock data.

## Single Client & Strict Contract
- Route every request through **one shared API client** (e.g. `src/api/client.ts`) — never call `fetch` directly inside pages or components.
- Use **strict TypeScript types** for all request payloads and responses.
- **Never invent endpoints, query params, HTTP methods, or fields** that are not defined in `docs/API.md` / `docs/PLAN.md`.

## Envelopes, Money & Error Mapping
- Success envelope: `{ success: true, data: T }`.
- Error envelope: `{ success: false, error: { code: string, message: string, fields?: Record<string, string> } }`.
- Map **error codes to bilingual BN/EN user messages** (e.g. `VALIDATION_ERROR` 400, `UNAUTHORIZED` 401, `FORBIDDEN` 403, `NOT_FOUND` 404, `INVALID_STATE` / `REVISION_LIMIT` / `DUPLICATE_TRXID` 409, `FILE_TOO_LARGE` 413, `RATE_LIMITED` 429).
- Treat **all money amounts as `string`** (matching backend `Decimal(14,2)`) — never use floating-point math for financial totals or assume JSON numbers.

## Auth & Session Handling
- Store the JWT in **`sessionStorage`** and attach it as `Authorization: Bearer <token>`.
- On any **`401 UNAUTHORIZED`** response, immediately clear the session token/user state and redirect to `/login`.

## Mock Mode (While Backend Is Pending)
- Switch between live API and mock data via **`VITE_USE_MOCK`** (`"true"` / `"false"`).
- Mock data **must match the exact envelope, field names (`camelCase`), status values, and string money format** defined in `docs/API.md`.
- Clearly label mock/simulated flows as `DEMO / SIMULATED` in the UI.
