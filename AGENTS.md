# AGENTS.md — SmartChukti Frontend

Rules for any AI coding agent working in `smartchukti-frontend`.

## Mandatory Start-of-Task Workflow
1. **Read context first** before planning, answering, or editing anything:
   - `docs/PLAN.md` (if not yet moved, check root `PLAN.md`)
   - `docs/PROGRESS.md`
   - `docs/API.md` (whenever touching API calls, types, mocks, or state transitions)
   - Every matching skill in `.agents/skills/`:
     - `project-rules` — every task in this repo
     - `api-contract` — any API call, TypeScript API type, error handling, or mock data
     - `halkhata-design` — any page, layout, or UI component
     - `frontend-check` — before finishing any task or deploying to Vercel
2. **Start every reply with `Skills used:`** listing the exact skills read/applied (or `Skills used: none` only when truly none apply).
3. **Show a short plan and wait for approval** before creating or modifying application code, installing dependencies, or restructuring files. Do not start coding until the user approves.

## Scope & Hard Constraints
- **Frontend only:** React 19, Vite, TypeScript, and **locally bundled** Tailwind CSS and fonts.
- **No backend, database, or Docker code** in this repo (no Express server, Prisma schema, PostgreSQL, `pdf-service`, `reminder-service`, or Dockerfiles).
- **No CDN, no external fonts, no external/paid APIs** (no Google Fonts CDN, no cloud DB, no real payment, SMS, or AI APIs).
- **No secrets in repo:** never commit passwords, tokens, private keys, server IPs, or `.env*` files other than `.env.example`. Use only `VITE_`-prefixed public variables for frontend config.
- **Keep `DEMO / SIMULATED` explicit** on simulated payments, ledgers, transactions, and demo logins.
- **Respect MVP scope & exclusions** from the plan — do not build excluded features unless the user explicitly approves.

## Quality & Architecture Rules
- Route all HTTP requests through **one shared API client** (never raw `fetch` in components).
- Keep all **money amounts as `string`** (`Decimal(14,2)` in JSON); never use floating-point math for totals.
- Use **one shared Contract Detail component** for both `FREELANCER` and `CLIENT` roles.
- Use **BN/EN translation files** with a visible `BN | EN` switcher — do not hardcode UI strings.
- Every data-driven screen must handle **loading**, **empty**, and **error** states.
- Confirm before any money-related action (`fund`, `approve/release`, `refund`).
- Run `npx tsc --noEmit` and `npm run build` before claiming a task is done.
