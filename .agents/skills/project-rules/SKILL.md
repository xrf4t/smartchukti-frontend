---
name: project-rules
description: Mandatory project rules — use for every task in this repo.
---

# Project Rules (smartchukti-frontend)

Always read `docs/PLAN.md` first before planning, designing, or editing code.

## Scope & Stack
- This repo is **frontend only**: React 19, Vite, TypeScript, and **local** Tailwind CSS.
- **No backend code** here (no Express server, Prisma schema, database, or PDF/reminder workers).
- Strictly follow the **MVP scope** and respect **excluded features** in `docs/PLAN.md` — do not build cut features unless approved.

## Offline, Privacy & Security
- **No CDN, no external fonts, and no external/paid APIs** (bundle Tailwind and fonts locally).
- Use **only `VITE_`-prefixed public values** in environment files (e.g., `VITE_API_URL`, `VITE_DEMO_MODE`).
- **No secrets, passwords, tokens, or server IPs** in source code, env examples, or commits.
- Keep `DEMO / SIMULATED` labels explicit wherever simulated payments or demo logins appear.
- Keep personal images/videos out of the repository and `.gitignore` all `.env*` files except `.env.example`.

## Workflow & Dependencies
- **Ask before adding any new dependency** to `package.json`.
- Make **small, focused commits** on feature branches with clear messages; never force-push to `main`.
- Ensure every screen covers loading, empty, and error states, and verify TypeScript & build pass before finishing.
