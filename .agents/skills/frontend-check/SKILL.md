---
name: frontend-check
description: Verification and Vercel deployment checklist — use before finishing any task or deploying smartchukti-frontend.
---

# Frontend Check & Vercel Deploy Rules (smartchukti-frontend)

Run these checks before claiming any task is complete or deploying to Vercel. **Never say a task works without actually running and verifying it.**

## Build & Type Checks
- Run TypeScript type check (`npx tsc --noEmit`) with zero errors.
- Run production build (`npm run build`) cleanly with zero errors.

## Route Guards & Refresh Safety
- Verify **role-based route guards** work for `FREELANCER`, `CLIENT`, and `ADMIN` (unauthenticated redirects to `/login`; wrong role shows `403` / blocked view).
- Confirm **SPA rewrite** is configured (e.g. `vercel.json` rewriting `/(.*)` to `/index.html`) so refreshing any nested route (`/freelancer/contracts/123`, `/verify/abc`, `/admin/overview`) does not return 404.

## Responsive & Offline Checks
- Test UI layout at **mobile width `380px`** (no horizontal overflow, readable Bangla/English text, usable buttons and navigation).
- Confirm **no network request goes to a CDN**, external font host, or external API (all Tailwind styles and fonts load locally from the bundle).
- Verify loading, empty, and error states render cleanly.

## Pre-Commit / Pre-Deploy Safety
- Confirm only `VITE_` public variables exist in env examples and no secrets, passwords, or server IPs are committed.
