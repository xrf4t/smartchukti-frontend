# SmartChukti — Final Execution Plan

Team: Irfat (Frontend, Team Lead) ও নাঈম (Backend) · শুরু: বুধবার ৩০ ডিসেম্বর ২০২৬ · ডেডলাইন: রবিবার ৩ জানুয়ারি ২০২৭, সকাল ১০:০০

## ১. লক্ষ্য ও Scope

SmartChukti (ডিজিটাল হালখাতা) বাংলা-প্রথম ডিজিটাল চুক্তি ও মাইলস্টোন ট্র্যাকিং সিস্টেম। সব পেমেন্ট **DEMO / SIMULATED**।

**মূল flow (এটা আগে শেষ হবে):** Register/Login → Contract → Send → Accept → দুই পক্ষের Sign → বাংলা PDF → Fund → Proof → Approve ও Release → Audit Log

| অগ্রাধিকার | ফিচার |
| :-- | :-- |
| Must | Auth + RBAC, মূল flow, revision limit, reminder service, audit log, basic admin, `/verify` |
| Flow server-এ চলার পরে | Change order, কথায় টাকা, WhatsApp copy, installable manifest |
| এবার বাদ | Offline cache, split preview, loophole linter, VAT/AIT, বাংলা সংখ্যা input, verification, dispute, chat, review, subscription |

## ২. Architecture ও Teacher-এর ৫ শর্ত

| শর্ত | বাস্তবায়ন |
| :-- | :-- |
| আলাদা Frontend/Backend | `smartchukti-frontend` (React 19, Vite, TS, local Tailwind ও font) → Vercel; `smartchukti-backend` (Express, TS, Zod) → `student-06` |
| আলাদা Database | PostgreSQL 16 + Prisma, আলাদা container |
| Auth ও RBAC | `scrypt`, JWT; `FREELANCER`, `CLIENT`, `ADMIN` + ownership check |
| Background service | `reminder-service:4002` (node-cron), `pdf-service:4001` |
| External/paid API নয় | কোনো CDN, cloud DB, payment, SMS বা AI API নয় |

- শুধু backend-এর port publish হবে। Backend দুই network-এ থাকবে; postgres ও দুই service শুধু internal network-এ।
- `pdf-service` database ছোঁবে না এবং disk-এ লিখবে না: PDF bytes ফেরত দেবে, backend save ও hash করবে।
- `reminder-service` একই Prisma schema থেকে নিজের client বানিয়ে database-এ লিখবে।

## ৩. Deployment (আজ প্রথমেই যাচাই)

Vercel HTTPS পেজ সরাসরি `http://` API call করতে পারে না।

| `student-06`-এর অবস্থা | সিদ্ধান্ত |
| :-- | :-- |
| HTTPS domain আছে | `VITE_API_URL` = সেই domain, strict `CORS_ORIGIN` |
| Public, শুধু HTTP | Vercel Function proxy; server address থাকবে `BACKEND_ORIGIN` env-এ, GitHub-এ নয়। Proxy থেকে server অংশ unencrypted থাকবে, শুধু demo data ব্যবহার হবে |
| Private network | আজই teacher-কে জিজ্ঞেস করতে হবে “live link” বলতে কী গ্রহণযোগ্য |

Vercel Function-এর request size সীমিত, তাই upload limit **4 MB**। Phone-এর ছবি upload-এর আগে compress হবে।

## ৪. Workflow ও State Machine

**Contract:** `DRAFT → SENT → VIEWED → ACCEPTED → SIGNED → ACTIVE → COMPLETED`; টাকা fund হওয়ার আগে `CANCELLED` করা যাবে।

**Milestone:** `PENDING → FUNDED → SUBMITTED → RELEASED`; `SUBMITTED → REVISION_REQUESTED → SUBMITTED`; `FUNDED → REFUNDED`।

| Action | কে | ফল |
| :-- | :-- | :-- |
| create, edit, send | Freelancer | DRAFT, SENT; send-এর পর terms lock |
| view, accept | Client | VIEWED, ACCEPTED |
| sign | দুজনেই | দুটো signature হলে SIGNED |
| fund | Client | FUNDED; প্রথম fund-এ ACTIVE |
| submit proof | Freelancer | SUBMITTED, `reviewDueAt` = +৭ দিন |
| approve | Client | এক transaction-এ RELEASED; সব released হলে COMPLETED |
| request revision | Client | limit পার হলে `409 REVISION_LIMIT` |
| refund | Freelancer | REFUNDED |

- প্রতিটি transition conditional update (`updateMany where id + status`); count 0 হলে `409 INVALID_STATE`।
- Status পরিবর্তন, ledger ও audit log একই `$transaction`-এ।
- ৭ দিন পার হলে শুধু reminder যাবে, auto release হবে না।

## ৫. Database Model

| Model | মূল field ও constraint |
| :-- | :-- |
| User | name, email UK, mobile UK, passwordHash, role, dob, isActive |
| Contract | contractNumber UK, freelancerId, clientId, terms, price, revisionLimit, status, version |
| Signature | contractId, userId, contentHash, signedAt, data; UK (contractId, userId, contentHash) |
| Milestone | contractId, seq, title, amount, status, revisionsUsed, dueAt, reviewDueAt; UK (contractId, seq) |
| Submission | milestoneId, number, note, link, filePath, decision, decidedAt; UK (milestoneId, number) |
| LedgerEntry | contractId, milestoneId, actorId, type (FUND/RELEASE/REFUND), amount, method, trxId nullable, idempotencyKey; UK (method, trxId), UK (actorId, idempotencyKey) |
| Document | contractId, version, verificationId UK, contentHash, fileHash, filePath |
| Notification | userId, message, readAt, dedupKey UK |
| AuditLog | actorId nullable, action, entityType, entityId, meta, createdAt |

- টাকা `Decimal(14,2)`, JSON-এ string। Milestone-এর যোগফল contract price-এর সমান হতে হবে।
- `trxId` trim ও uppercase হবে।
- সব foreign key-তে index, সাথে `Milestone(status, reviewDueAt)`। Contract, ledger, audit relation-এ `onDelete: Restrict`।
- AuditLog-এ app database user-এর `UPDATE/DELETE` বন্ধ থাকবে (trigger দিয়ে)।

## ৬. API Contract

Success: `{ "success": true, "data": ... }`

Error: `{ "success": false, "error": { "code": "...", "message": "...", "fields": {} } }`

Code: `VALIDATION_ERROR` 400, `UNAUTHORIZED` 401, `FORBIDDEN` 403, `NOT_FOUND` 404, `INVALID_STATE` / `REVISION_LIMIT` / `DUPLICATE_TRXID` 409, `FILE_TOO_LARGE` 413, `RATE_LIMITED` 429।

| Area | Endpoints |
| :-- | :-- |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Users | `GET /api/users/lookup?email=` |
| Contracts | `GET, POST /api/contracts`; `GET, PATCH /api/contracts/:id`; `POST .../:id/{send,view,accept,sign,cancel}` |
| PDF | `POST /api/contracts/:id/pdf`; `GET /api/contracts/:id/pdf/download` |
| Milestones | `POST /api/milestones/:id/{fund,proof,approve,revision,refund}`; `GET /api/submissions/:id/file` |
| Payments | `GET /api/payments/me`; `GET /api/contracts/:id/payments` |
| Notifications | `GET /api/notifications`; `PATCH /api/notifications/:id/read` |
| Verify | `GET /api/verify/:verificationId` (public) |
| Admin | `GET /api/admin/{overview,users,contracts,transactions,audit-logs,services-health}`; `PATCH /api/admin/users/:id/status`; `POST /api/admin/reminders/run-now` |
| Internal | `GET /health`; `POST /internal/pdf/generate`; `POST /internal/reminders/run` |

Milestone তালিকা `GET /api/contracts/:id`-এর ভেতরে আসবে।

## ৭. PDF Verification

1. QR-এ থাকবে `PUBLIC_APP_URL/verify/<random verificationId>`।
2. PDF তৈরি হওয়ার পর backend তার SHA-256 `fileHash` হিসেবে রাখবে।
3. `/verify` পেজে user PDF ফাইল দেবে; browser hash করে মিলিয়ে দেখবে।
4. শুধু ID পাওয়া গেলে “Record found”; byte মিললে তবেই “AUTHENTIC”।
5. Public পেজে নাম, mobile বা টাকার অঙ্ক দেখানো হবে না।

## ৮. Security

- JWT `HS256`, প্রায় ২ ঘণ্টা, `sessionStorage`-এ; প্রতি request-এ `isActive` check; strict CSP। XSS হলে token চুরির ঝুঁকি থাকে, এটা জানা trade-off।
- Register-এ `ADMIN` role নেওয়া যাবে না। Demo login `DEMO_MODE` দিয়ে নিয়ন্ত্রিত; demo mode-এ destructive admin action বন্ধ।
- Login rate limit; proxy-র পেছনে `trust proxy` ঠিকভাবে set করা।
- Upload: JPG, PNG, PDF; magic-byte check; random filename; `storage/` static serve নয়।
- PDF render-এ HTML escape, JavaScript বন্ধ, external request block।
- Secrets `openssl rand -hex 32`; `.gitignore` ও `.dockerignore`; `chmod 600 .env`; service token `timingSafeEqual` দিয়ে compare; non-root container।
- Docker image-এ apt দিয়ে `chromium` ও `fonts-noto-core`।

## ৯. Pages (১৬টি)

| Area | Routes |
| :-- | :-- |
| Public | `/`, `/login`, `/register`, `/safety`, `/verify/:id` |
| Freelancer | `/freelancer/dashboard`, `/freelancer/contracts/new`, `/freelancer/contracts/:id`, `/freelancer/payments` |
| Client | `/client/dashboard`, `/client/contracts/:id`, `/client/payments` |
| Admin | `/admin/overview`, `/admin/users`, `/admin/contracts` |
| Shared | `/notifications` |

দুই role-এর contract detail একটাই shared component। Audit log, transactions ও reminder button থাকবে `/admin/overview`-এ। প্রতিটি screen-এ loading, empty ও error state।

Design: Cream `#F7F3EA`, Crimson `#8E1B1B`, Navy `#102B4E`, Ink `#141413`, Mint `#16A37A`, Amber `#F2B84B`।

## ১০. আজকের কাজ (৩০ ডিসেম্বর)

| ক্রম | Irfat | নাঈম |
| :-- | :-- | :-- |
| ১ | Repo, Vite + TS + Tailwind setup | `student-06`: Docker permission, CPU, port, disk, network যাচাই |
| ২ | Vercel-এ খালি app deploy | Server-এ `/health` চালানো; বাইরে থেকে (mobile data) test |
| ৩ | দুজনে মিলে `API.md` ও state machine lock | দুজনে মিলে `API.md` ও state machine lock |
| ৪ | Layout, routing, role guard, API client | Prisma schema, migration, seed |
| ৫ | Login/Register page | Auth + RBAC API |
| ৬ | Live login test | Server-এ PDF image build ও বাংলা যুক্তবর্ণ test |

**আজ রাতের শর্ত:** Vercel থেকে server-এর login কাজ করছে, এবং একটি বাংলা test PDF ঠিকভাবে render হচ্ছে।

## ১১. বাকি দিনের Roadmap

| দিন | Irfat | নাঈম | শেষ হওয়ার প্রমাণ |
| :-- | :-- | :-- | :-- |
| বৃহস্পতি ৩১ | Contract form, detail, signature | Contract, sign, PDF API | Server-এ sign করা PDF download |
| শুক্র ১ | Proof, approve, payments | Milestone, ledger, audit API | পুরো মূল flow চলে |
| শনি ২ | Admin, notifications, verify, mobile | Reminder, admin, `smoke-test.mjs` | সন্ধ্যা ৬টায় feature freeze; backup video |
| রবি ৩ | README, rehearsal | README, server check | সকাল ৯টার মধ্যে submit |

Git: ছোট PR, অন্যজন review করবে; `main` সবসময় চালু অবস্থায় থাকবে।

## ১২. Demo Data ও ৩ মিনিটের Script

- `SC-2026-101` (৳50,000): UI Design ৳15,000 RELEASED, Backend API ৳25,000 RELEASED, Final Delivery ৳10,000 REVISION_REQUESTED (revision 1/2)।
- `SC-2026-102`: একটি SUBMITTED milestone যার review date পার হয়ে গেছে।
- `reset-demo` script দিয়ে আগের অবস্থায় ফেরা যাবে।

1. Landing page: সমস্যা ও সমাধান।
2. Freelancer: `SC-2026-101`-এর PDF, তারপর নতুন proof জমা।
3. Client: Approve → ledger-এ release।
4. Admin: তিন service online, reminder চালানো, audit log।
5. Verify: আসল PDF মিলবে, বদলানো PDF মিলবে না।

## ১৩. Definition of Done

- মূল flow live link-এ তিন role দিয়ে চলে।
- অন্যের contract খুললে `403`।
- একই `trxId` বা দুইবার approve করলে `409`।
- Internet font বন্ধ থাকলেও UI ও PDF ঠিক থাকে।
- Repo-তে কোনো secret, password বা server IP নেই।
- দুই repo-তে `README.md`, `.env.example` ও cross-link আছে।
