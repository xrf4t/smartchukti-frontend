# DealLedger — Frontend (`smartchukti-frontend`)

**DealLedger** is a bilingual (`EN | BN`) global digital contract and milestone tracking ledger for freelancers and clients using USD (`$`).

> **DEMO / SIMULATED NOTICE:** All payments, ledgers, transactions, and demo logins in this frontend are **simulated**. DealLedger does not hold real money, act as a bank/escrow service, or connect to real payment, SMS, or AI APIs.

- **Live Frontend (Vercel):** https://smartchukti-frontend.vercel.app
- **Backend repo:** https://github.com/mhnayeem4442-hash/smartchukti-backend
- **Stack:** React 19, Vite, TypeScript, **local** Tailwind CSS v4, **locally bundled** fonts (`@fontsource/*`) — **zero CDN**

---

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

| Variable | Default | Description |
| :-- | :-- | :-- |
| `VITE_API_URL` | *(empty)* | Public HTTPS backend URL (leave empty in mock mode) |
| `VITE_USE_MOCK` | `true` | `"true"` uses `sessionStorage`-persisted mock data; `"false"` calls the live backend |
| `VITE_DEMO_MODE` | `true` | `"true"` enables one-click demo logins and disables destructive admin toggles |

> Never put secrets, passwords, private keys, or internal server IPs in `VITE_` variables or commit `.env` files.

### 3. Run locally
```bash
npm run dev
```

### 4. Type check & build for production
```bash
npx tsc --noEmit
npm run build
```

---

## Routes (17 Total)

| Area | Routes | Access |
| :-- | :-- | :-- |
| Public | `/`, `/login`, `/register`, `/safety`, `/verify/:id` | Everyone |
| Freelancer | `/freelancer/dashboard`, `/freelancer/contracts/new`, `/freelancer/contracts/:id`, `/freelancer/payments` | `FREELANCER` |
| Client | `/client/dashboard`, `/client/contracts/:id`, `/client/payments` | `CLIENT` |
| Admin | `/admin/overview`, `/admin/users`, `/admin/contracts`, `/admin/contracts/:id` | `ADMIN` |
| Shared | `/notifications` | Any authenticated role |

- `/freelancer/contracts/:id`, `/client/contracts/:id`, and read-only `/admin/contracts/:id` share one `ContractDetailPage` component.
- `/verify/:id` computes SHA-256 **locally in the browser** and never displays names, mobile numbers, or money amounts.

---

## Demo Accounts (Mock Mode)

When `VITE_USE_MOCK=true` and `VITE_DEMO_MODE=true`, use the **One-Click Demo Login** panel on `/login`:
- **Freelancer:** `arif@demo.smartchukti.local` (`DL-2026-101`, `DL-2026-102`)
- **Client:** `client@demo.smartchukti.local`
- **Admin:** `admin@demo.smartchukti.local`

---

## Vercel Deployment

1. [vercel.json](vercel.json) configures SPA rewrites (`/(.*)` → `/index.html`) so refreshing nested routes never returns `404`.
2. In Vercel Project Settings:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Environment Variables:** `VITE_USE_MOCK=true`, `VITE_DEMO_MODE=true` (and `VITE_API_URL` once the HTTPS backend is live)
3. **Important:** Vercel serves over HTTPS, so browsers block direct calls to `http://` backends. Use an HTTPS backend domain or a Vercel Function proxy with `BACKEND_ORIGIN` set in Vercel env (never committed to GitHub). Proof upload limit through Vercel Function proxy is **4 MB**.
