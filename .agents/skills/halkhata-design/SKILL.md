---
name: halkhata-design
description: Digital Halkhata design rules — use for any page, layout, or UI component in this repo.
---

# Digital Halkhata Design Rules (smartchukti-frontend)

Always read `docs/PLAN.md` before building or modifying any page or component.

## Color Palette
- Cream Paper (canvas): `#F7F3EA`
- Crimson (Admin sidebar, ledger rules, stamps): `#8E1B1B`
- Deep Navy (primary structure, headings, accents): `#102B4E`
- Ink Black (primary text & borders): `#141413`
- Verified Mint Green (PAID, APPROVED, online): `#16A37A`
- Review Amber (pending, 7-day review, DEMO badges): `#F2B84B`

## Typography & Localization
- Use **locally bundled Bangla and English fonts** (no Google Fonts CDN or external font links).
- **Never hardcode UI text** — pull all labels, headings, buttons, statuses, and errors from **BN/EN translation files** supporting the visible `BN | EN` switcher.

## Layout & Component Architecture
- Design **mobile-first** with clean responsive desktop sidebars/tables and touch-friendly controls.
- Build **reusable UI components** (buttons, status stamps, KPI cards, modals, table shells, form fields).
- Use **one shared Contract Detail component** for both `FREELANCER` and `CLIENT` roles (varying actions strictly by role and state).

## Required States & Trust Safeguards
- Every data-driven screen must handle **loading**, **empty**, and **error** states cleanly.
- Require an explicit **confirmation step (modal/prompt)** before any money-related action (`fund`, `approve/release`, `refund`).
- Show a clearly visible **`DEMO / SIMULATED`** label on payment ledgers, transactions, and simulated demo screens.
