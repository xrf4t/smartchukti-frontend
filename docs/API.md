# SmartChukti — API, State Machine & Data Model Reference

Derived from `PLAN.md` (SmartChukti Final Execution Plan). This is the single contract reference for `smartchukti-frontend`.

> **Frontend rule:** Never invent endpoints, HTTP methods, query parameters, or response fields beyond what is documented here. Confirm any open payload shapes with the backend owner (Nayeem) before removing mock mode (`VITE_USE_MOCK`).

---

## 1. Response Envelopes & Error Codes

### Success Envelope
```json
{ "success": true, "data": {} }
```

### Error Envelope
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "...",
    "fields": {}
  }
}
```

### Standard Error Codes
| HTTP Status | Code | Meaning / Typical Trigger |
| :-- | :-- | :-- |
| 400 | `VALIDATION_ERROR` | Invalid request body/params (`fields` maps field errors) |
| 401 | `UNAUTHORIZED` | Missing, expired, or invalid JWT, or inactive user (`isActive = false`) |
| 403 | `FORBIDDEN` | Role not permitted or ownership check failed (e.g. viewing another user's contract) |
| 404 | `NOT_FOUND` | Resource or verification ID not found |
| 409 | `INVALID_STATE` | Conditional transition failed (status already changed / invalid for current state) |
| 409 | `REVISION_LIMIT` | Client requested revision beyond `contract.revisionLimit` |
| 409 | `DUPLICATE_TRXID` | Duplicate `(method, trxId)` in ledger |
| 413 | `FILE_TOO_LARGE` | Upload exceeded 4 MB limit |
| 429 | `RATE_LIMITED` | Login / request rate limit hit |

### Auth, Money & Upload Rules
- **Auth:** JWT (`HS256`, ~2 hours expiry), stored in `sessionStorage` on the frontend and sent as `Authorization: Bearer <token>`. On `401 UNAUTHORIZED`, clear session and redirect to `/login`.
- **Money:** `Decimal(14,2)` on backend, serialized as **`string`** in JSON. Sum of milestone amounts must equal contract price.
- **Transaction ID (`trxId`):** Trimmed and uppercased by backend; nullable on non-funded entries where not applicable.
- **Uploads:** Allowed types: JPG, PNG, PDF. Max size: **4 MB** (Vercel Function limit). Compress phone photos before upload. Backend validates magic bytes, stores under random filenames, and never serves `storage/` statically.
- **Payments:** All payments are **DEMO / SIMULATED**.

---

## 2. Workflow & State Machines

### Contract States
```
DRAFT → SENT → VIEWED → ACCEPTED → SIGNED → ACTIVE → COMPLETED
```
- Before any milestone is funded, a contract may transition to `CANCELLED`.
- Terms are locked after `send`.

### Milestone States
```
PENDING → FUNDED → SUBMITTED → RELEASED
                   SUBMITTED → REVISION_REQUESTED → SUBMITTED
          FUNDED → REFUNDED
```

### Allowed Actions & Role Matrix
| Action | Role | State Result / Notes |
| :-- | :-- | :-- |
| `create`, `edit`, `send` | `FREELANCER` | `DRAFT` → `SENT`; after `send`, terms are locked |
| `view`, `accept` | `CLIENT` | `VIEWED`, `ACCEPTED` |
| `sign` | Both (`FREELANCER`, `CLIENT`) | Becomes `SIGNED` once both signatures exist for current `contentHash` |
| `fund` | `CLIENT` | Milestone → `FUNDED`; first funded milestone moves contract → `ACTIVE` |
| `submit proof` | `FREELANCER` | Milestone → `SUBMITTED`, sets `reviewDueAt` = `+7 days` |
| `approve` | `CLIENT` | Single transaction → `RELEASED`; if all milestones released, contract → `COMPLETED` |
| `request revision` | `CLIENT` | Milestone → `REVISION_REQUESTED`; if limit exceeded → `409 REVISION_LIMIT` |
| `refund` | `FREELANCER` | Milestone → `REFUNDED` |

### Backend Transition Guarantees
- Every transition uses a conditional update (`updateMany where id + status`); if count is `0`, backend returns `409 INVALID_STATE`.
- Status update, ledger entry, and audit log run inside the same DB `$transaction`.
- After 7 days (`reviewDueAt`), **only a reminder is sent** — there is **no auto-release**.

---

## 3. Data Model Summary

| Model | Key Fields & Constraints |
| :-- | :-- |
| `User` | `name`, `email` (UK), `mobile` (UK), `passwordHash`, `role` (`FREELANCER` / `CLIENT` / `ADMIN`), `dob`, `isActive` |
| `Contract` | `contractNumber` (UK), `freelancerId`, `clientId`, `terms`, `price` (`Decimal(14,2)` string), `revisionLimit`, `status`, `version` |
| `Signature` | `contractId`, `userId`, `contentHash`, `signedAt`, `data`; UK `(contractId, userId, contentHash)` |
| `Milestone` | `contractId`, `seq`, `title`, `amount` (`Decimal(14,2)` string), `status`, `revisionsUsed`, `dueAt`, `reviewDueAt`; UK `(contractId, seq)` |
| `Submission` | `milestoneId`, `number`, `note`, `link`, `filePath`, `decision`, `decidedAt`; UK `(milestoneId, number)` |
| `LedgerEntry` | `contractId`, `milestoneId`, `actorId`, `type` (`FUND` / `RELEASE` / `REFUND`), `amount` (`Decimal(14,2)` string), `method`, `trxId` (nullable), `idempotencyKey`; UK `(method, trxId)`, UK `(actorId, idempotencyKey)` |
| `Document` | `contractId`, `version`, `verificationId` (UK), `contentHash`, `fileHash`, `filePath` |
| `Notification` | `userId`, `message`, `readAt`, `dedupKey` (UK) |
| `AuditLog` | `actorId` (nullable), `action`, `entityType`, `entityId`, `meta`, `createdAt` (append-only; `UPDATE`/`DELETE` blocked via DB trigger) |

- All foreign keys are indexed, plus `Milestone(status, reviewDueAt)`.
- Contract, ledger, and audit relations use `onDelete: Restrict`.

---

## 4. API Endpoints

### Auth
| Method | Path | Access | Notes |
| :-- | :-- | :-- | :-- |
| `POST` | `/api/auth/register` | Public | Cannot register with `ADMIN` role |
| `POST` | `/api/auth/login` | Public | Rate limited; returns JWT + user; demo login gated by `DEMO_MODE` |
| `GET` | `/api/auth/me` | Authenticated | Returns current user (verifies `isActive`) |

### Users
| Method | Path | Access | Notes |
| :-- | :-- | :-- | :-- |
| `GET` | `/api/users/lookup?email=` | Authenticated | Look up counterparty by email when creating a contract |

### Contracts
| Method | Path | Access | Notes |
| :-- | :-- | :-- | :-- |
| `GET` | `/api/contracts` | Authenticated | List contracts for current user (scoped by role/ownership) |
| `POST` | `/api/contracts` | `FREELANCER` | Create draft contract with milestones |
| `GET` | `/api/contracts/:id` | Participant / `ADMIN` | Includes nested milestone list |
| `PATCH` | `/api/contracts/:id` | `FREELANCER` | Edit while `DRAFT` (locked after `send`) |
| `POST` | `/api/contracts/:id/send` | `FREELANCER` | `DRAFT` → `SENT` |
| `POST` | `/api/contracts/:id/view` | `CLIENT` | `SENT` → `VIEWED` |
| `POST` | `/api/contracts/:id/accept` | `CLIENT` | `VIEWED` → `ACCEPTED` |
| `POST` | `/api/contracts/:id/sign` | Participant | Records signature; `SIGNED` when both signed |
| `POST` | `/api/contracts/:id/cancel` | Participant | Allowed only before funding |

### PDF
| Method | Path | Access | Notes |
| :-- | :-- | :-- | :-- |
| `POST` | `/api/contracts/:id/pdf` | Participant / `ADMIN` | Generate Bangla PDF via `pdf-service`, save & SHA-256 hash |
| `GET` | `/api/contracts/:id/pdf/download` | Participant / `ADMIN` | Download generated PDF bytes |

### Milestones & Submissions
| Method | Path | Access | Notes |
| :-- | :-- | :-- | :-- |
| `POST` | `/api/milestones/:id/fund` | `CLIENT` | `PENDING` → `FUNDED` (demo payment; uses `idempotencyKey`, `method`, `trxId`) |
| `POST` | `/api/milestones/:id/proof` | `FREELANCER` | Submit proof (note/link/file ≤ 4 MB, JPG/PNG/PDF) |
| `POST` | `/api/milestones/:id/approve` | `CLIENT` | `SUBMITTED` → `RELEASED`; completes contract if all released |
| `POST` | `/api/milestones/:id/revision` | `CLIENT` | `SUBMITTED` → `REVISION_REQUESTED` or `409 REVISION_LIMIT` |
| `POST` | `/api/milestones/:id/refund` | `FREELANCER` | `FUNDED` → `REFUNDED` |
| `GET` | `/api/submissions/:id/file` | Participant / `ADMIN` | Authenticated proof file download (never served statically) |

### Payments
| Method | Path | Access | Notes |
| :-- | :-- | :-- | :-- |
| `GET` | `/api/payments/me` | Authenticated | Current user's ledger entries |
| `GET` | `/api/contracts/:id/payments` | Participant / `ADMIN` | Contract-scoped ledger entries |

### Notifications
| Method | Path | Access | Notes |
| :-- | :-- | :-- | :-- |
| `GET` | `/api/notifications` | Authenticated | List current user's notifications |
| `PATCH` | `/api/notifications/:id/read` | Authenticated | Mark notification as read |

### Public Verification
| Method | Path | Access | Notes |
| :-- | :-- | :-- | :-- |
| `GET` | `/api/verify/:verificationId` | Public | Returns `{ recordFound: true, verificationId, contractNumber, contractStatus, version, contentHash, fileHash, issuedAt }` on `200`, or HTTP `404 NOT_FOUND` when missing. **Privacy rule:** never return name, mobile, email, or money amount. |

### Admin
| Method | Path | Access | Notes |
| :-- | :-- | :-- | :-- |
| `GET` | `/api/admin/overview` | `ADMIN` | Returns `{ demoMode, counts: { totalUsers, totalContracts, activeContracts, completedContracts, overdueMilestones, totalTransactions, totalAuditLogs } }` (fetch transactions/logs/health separately below) |
| `GET` | `/api/admin/users` | `ADMIN` | User list |
| `GET` | `/api/admin/contracts` | `ADMIN` | All contracts |
| `GET` | `/api/admin/transactions` | `ADMIN` | Returns `{ transactions: [...] }` |
| `GET` | `/api/admin/audit-logs` | `ADMIN` | Returns `{ auditLogs: [...] }` (append-only) |
| `GET` | `/api/admin/services-health` | `ADMIN` | Returns `{ backend, database, pdfService, reminderService }` |
| `PATCH` | `/api/admin/users/:id/status` | `ADMIN` | Activate/deactivate user (destructive actions disabled in `DEMO_MODE`) |
| `POST` | `/api/admin/reminders/run-now` | `ADMIN` | Manually trigger reminder job |

### Confirmed Backend Defaults & Wrapper Shapes (synced with `smartchukti-backend`)
- Backend default `PORT` is `4000`; login rate limiter is `20` attempts / `15 min`.
- `POST /api/contracts/:id/sign` — request `{ data }` (max 200 chars), response `{ contract, contentHash, fullySigned }`.
- `POST /api/milestones/:id/revision` — request `{ note }`, response `{ milestone }`.

### Internal / Service Endpoints (Reference Only — Do NOT call from frontend)
| Method | Path | Service |
| :-- | :-- | :-- |
| `GET` | `/health` | Backend health check |
| `POST` | `/internal/pdf/generate` | `pdf-service:4001` (internal network only, `timingSafeEqual` service token) |
| `POST` | `/internal/reminders/run` | `reminder-service:4002` (internal network only, `timingSafeEqual` service token) |

---

## 5. PDF Verification Flow (`/verify/:id`)

1. Contract PDF QR encodes `PUBLIC_APP_URL/verify/<random verificationId>`.
2. Backend hashes the generated PDF bytes with SHA-256 and stores `fileHash`.
3. On `/verify/:id`, the user uploads a PDF file; the **browser computes its SHA-256 hash locally** and compares it against the record's `fileHash`.
4. If only the ID exists → show **"Record found"**.
5. Only if the bytes' SHA-256 matches `fileHash` → show **"AUTHENTIC"**.
6. Never display name, mobile number, or money amount on the public `/verify/:id` page.

---

## 6. Deployment & Proxy Constraint (Frontend)

- Vercel serves HTTPS; browsers block direct calls to `http://` backends.
- If `student-06` has HTTPS → set `VITE_API_URL` directly with strict `CORS_ORIGIN`.
- If `student-06` is HTTP-only → route through a Vercel Function proxy using `BACKEND_ORIGIN` env var (never committed to GitHub); demo data only.
- Upload limit through Vercel proxy is **4 MB**.
