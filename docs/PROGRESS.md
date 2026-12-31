# SmartChukti Frontend — Progress Checklist

Repo: `smartchukti-frontend` (Frontend only — React 19, Vite, TypeScript, local Tailwind CSS & fonts)
Start: Wed 30 Dec 2026 · Deadline: Sun 3 Jan 2027, 10:00 AM (submit by 9:00 AM)

> **Rule:** Update this file as tasks move from pending to done. Never check off an item until verified (`npx tsc --noEmit`, `npm run build`, and relevant runtime check).

---

## 0. Governance & Docs Setup (Pre-Code)
- [x] `AGENTS.md` created with workflow, approval gate, and constraints
- [x] Skills present in `.agents/skills/` (`project-rules`, `api-contract`, `halkhata-design`, `frontend-check`)
- [x] `docs/API.md` created from `PLAN.md` (API, state machine, data model, verify flow)
- [x] `docs/PROGRESS.md` created as task checklist
- [x] `PLAN.md` located at `docs/PLAN.md`
- [ ] Confirm `student-06` deployment mode with Nayeem (HTTPS domain vs HTTP + Vercel proxy vs private network)

---

## 1. Day 1 — Wed 30 Dec 2026 (Foundation & Auth)
- [x] Initialize `smartchukti-frontend` (Vite + React 19 + TypeScript + local Tailwind CSS)
- [x] Bundle local Bangla & English fonts (no CDN / no Google Fonts)
- [x] Configure `.gitignore`, `.env.example` (only `VITE_` vars), and `vercel.json` SPA rewrite
- [x] Deploy app to Vercel (mock mode live on `xrf4t/smartchukti-frontend`)
- [x] Align `docs/API.md` & frontend shapes with Nayeem's backend status report (`sign`, `revision`, `verify`, `admin/overview` + separate `/transactions`, `/audit-logs`, `/services-health`)
- [x] Set up BN/EN translation files and visible `BN | EN` switcher
- [x] Build core design tokens & reusable UI primitives (Cream `#F7F3EA`, Crimson `#8E1B1B`, Navy `#102B4E`, Ink `#141413`, Mint `#16A37A`, Amber `#F2B84B`)
- [x] Build single API client (`src/api/client.ts`) with envelope parsing, error code mapping, `sessionStorage` JWT, `401` redirect, and `VITE_USE_MOCK` switch
- [x] Build app layout, routing (17 routes, including read-only `/admin/contracts/:id`), and role-based route guards (`FREELANCER`, `CLIENT`, `ADMIN`)
- [x] Build `/login` and `/register` pages (no `ADMIN` registration; `DEMO_MODE` login clearly labeled)
- [ ] **Day 1 gate:** Live login from Vercel to backend succeeds

---

## 2. Day 2 — Thu 31 Dec 2026 (Contracts, Signing & PDF)
- [x] Build Public Landing (`/`) and Safety (`/safety`) pages
- [x] Build Freelancer Dashboard (`/freelancer/dashboard`)
- [x] Build Client Dashboard (`/client/dashboard`)
- [x] Build Create Contract page (`/freelancer/contracts/new`) with client lookup (`GET /api/users/lookup?email=`) and milestone sum validation
- [x] Build shared Contract Detail component used by both `/freelancer/contracts/:id` and `/client/contracts/:id`
- [x] Implement contract actions by role & state (`edit`, `send`, `view`, `accept`, `sign`, `cancel`)
- [x] Implement signature UI (two-party sign flow)
- [x] Implement Bangla PDF generate & download buttons (`POST .../pdf`, `GET .../pdf/download`)
- [ ] **Day 2 gate:** Signed Bangla PDF downloads cleanly from server

---

## 3. Day 3 — Fri 1 Jan 2027 (Milestones, Ledger & Payments)
- [x] Implement milestone `fund` action (demo payment form with `method`, `trxId`, `idempotencyKey`, confirmation modal, `DEMO / SIMULATED` badge)
- [x] Implement milestone `proof` submission (note, link, file ≤ 4 MB, JPG/PNG/PDF, client-side image compression)
- [x] Implement submission file download (`GET /api/submissions/:id/file`) — button & client method ready; disabled in mock mode until live backend is connected
- [x] Implement `approve` (release) with confirmation modal and single-click safety
- [x] Implement `revision` request (handling `409 REVISION_LIMIT`)
- [x] Implement `refund` action with confirmation modal
- [x] Build `/freelancer/payments` and `/client/payments` ledger pages (`string` money formatting, `DEMO / SIMULATED` label)
- [ ] **Day 3 gate:** Full core flow runs end-to-end (Register/Login → Contract → Send → Accept → Sign → PDF → Fund → Proof → Approve/Release → Audit Log)

---

## 4. Day 4 — Sat 2 Jan 2027 (Admin, Notifications, Verify & Polish)
- [x] Build `/admin/overview` (KPIs, transactions, audit logs, 3-service health, "Run Reminders Now" button)
- [x] Build `/admin/users` (user status toggle; destructive actions disabled in `DEMO_MODE`)
- [x] Build `/admin/contracts`
- [x] Build `/notifications` (list + mark as read)
- [x] Build `/verify/:id` (public, privacy-safe, browser-side SHA-256 check → "Record found" vs "AUTHENTIC")
- [x] Verify loading, empty, and error states on all routes (static audit passed)
- [x] Responsive audit at `380px` mobile width in a live headless Chrome browser — tested and passed (0 horizontal overflow, 0 console errors, 0 uncaught exceptions) on all 17 routes (`/`, `/safety`, `/verify/sc-2026-101-verify`, `/login`, `/register`, `/freelancer/dashboard`, `/freelancer/contracts/new`, `/freelancer/contracts/cnt-101`, `/freelancer/contracts/cnt-102`, `/freelancer/payments`, `/client/dashboard`, `/client/contracts/cnt-101`, `/client/payments`, `/admin/overview`, `/admin/users`, `/admin/contracts`, `/admin/contracts/cnt-101`, `/notifications` for both Freelancer and Admin; BN checked on `/`, `/freelancer/contracts/cnt-101`, and `/admin/overview`)
- [x] Verify zero CDN / external font / external API requests in live browser (0 external requests across the full 17-route headless Chrome pass; static grep also clean)
- [x] Verify `DEMO / SIMULATED` labels everywhere applicable
- [ ] **6:00 PM Feature Freeze** & record backup demo video

---

## 5. Day 5 — Sun 3 Jan 2027 (Submission)
- [x] Finalize `README.md` with cross-link to `smartchukti-backend` and clear setup/env instructions
- [x] Verify `.env.example` contains only `VITE_` public variables (no secrets, passwords, or server IPs)
- [ ] Run full rehearsal using the 3-minute demo script (`SC-2026-101`, `SC-2026-102`)
- [ ] Final `npx tsc --noEmit` + `npm run build` + Vercel deploy check
- [ ] **Submit by 9:00 AM**

---

## Post-Core-Flow (Only if Server Flow Is Complete)
- [ ] Change order
- [ ] Amount in words (কথায় টাকা)
- [ ] WhatsApp copy button
- [ ] Installable PWA manifest

## Explicitly Excluded from MVP (Do NOT Build)
- Offline cache
- Split preview
- Loophole linter
- VAT / AIT
- Bangla digit input conversion
- Identity verification
- Dispute resolution
- Chat
- Reviews / ratings
- Subscriptions

---

## Definition of Done
- [ ] Core flow works on the live link across all 3 roles (`FREELANCER`, `CLIENT`, `ADMIN`)
- [ ] Opening another user's contract returns/shows `403`
- [ ] Duplicate `trxId` or double-approve shows `409` error message cleanly
- [ ] UI and PDF remain intact with internet fonts blocked (offline fonts bundled locally)
- [ ] No secrets, passwords, tokens, or server IPs anywhere in the repo
- [ ] `README.md`, `.env.example`, and cross-link to backend repo present
