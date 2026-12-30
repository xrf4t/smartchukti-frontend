export type UserRole = 'FREELANCER' | 'CLIENT' | 'ADMIN';

export type ContractStatus =
  | 'DRAFT'
  | 'SENT'
  | 'VIEWED'
  | 'ACCEPTED'
  | 'SIGNED'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'CANCELLED';

export type MilestoneStatus =
  | 'PENDING'
  | 'FUNDED'
  | 'SUBMITTED'
  | 'REVISION_REQUESTED'
  | 'RELEASED'
  | 'REFUNDED';

export type LedgerEntryType = 'FUND' | 'RELEASE' | 'REFUND';

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'INVALID_STATE'
  | 'REVISION_LIMIT'
  | 'DUPLICATE_TRXID'
  | 'FILE_TOO_LARGE'
  | 'RATE_LIMITED'
  | 'NETWORK_ERROR'
  | 'UNKNOWN_ERROR';

export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiErrorBody {
  code: ErrorCode | string;
  message: string;
  fields?: Record<string, string>;
}

export interface ApiFailure {
  success: false;
  error: ApiErrorBody;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export interface User {
  id: string;
  name: string;
  email: string;
  mobile: string;
  role: UserRole;
  dob?: string;
  isActive: boolean;
}

export interface AuthPayload {
  token: string;
  user: User;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  mobile: string;
  password: string;
  role: 'FREELANCER' | 'CLIENT';
  dob?: string;
}

export interface Signature {
  id: string;
  contractId: string;
  userId: string;
  signerName?: string;
  signerRole?: UserRole;
  contentHash: string;
  signedAt: string;
  data: string;
}

export interface Submission {
  id: string;
  milestoneId: string;
  number: number;
  note: string;
  revisionNote?: string | null;
  link?: string | null;
  fileName?: string | null;
  filePath?: string | null;
  decision?: 'APPROVED' | 'REVISION_REQUESTED' | null;
  decidedAt?: string | null;
  createdAt: string;
}

export interface Milestone {
  id: string;
  contractId: string;
  seq: number;
  title: string;
  amount: string; // Decimal(14,2) string
  status: MilestoneStatus;
  revisionsUsed: number;
  dueAt?: string | null;
  reviewDueAt?: string | null;
  submissions?: Submission[];
}

export interface DocumentMeta {
  id: string;
  contractId: string;
  version: number;
  verificationId: string;
  contentHash: string;
  fileHash: string | null;
  createdAt: string;
}

export interface Contract {
  id: string;
  contractNumber: string;
  freelancerId: string;
  clientId: string;
  freelancerName?: string;
  clientName?: string;
  clientEmail?: string;
  terms: string;
  price: string; // Decimal(14,2) string
  revisionLimit: number;
  status: ContractStatus;
  version: number;
  createdAt?: string;
  milestones?: Milestone[];
  signatures?: Signature[];
  document?: DocumentMeta | null;
}

export interface LedgerEntry {
  id: string;
  contractId: string;
  contractNumber?: string;
  milestoneId: string;
  milestoneTitle?: string;
  actorId: string;
  type: LedgerEntryType;
  amount: string; // Decimal(14,2) string
  method: string;
  trxId?: string | null;
  idempotencyKey: string;
  createdAt: string;
}

export interface CreateContractRequest {
  clientEmail: string;
  terms: string;
  revisionLimit: number;
  milestones: Array<{
    title: string;
    amount: string;
    dueAt?: string;
  }>;
}

export interface UpdateContractRequest {
  terms: string;
  revisionLimit: number;
}

export interface FundMilestoneRequest {
  method: string;
  trxId: string;
  idempotencyKey: string;
}

export interface ProofSubmissionRequest {
  note: string;
  link?: string;
  file?: File | null;
}

export interface NotificationItem {
  id: string;
  userId: string;
  message: string;
  readAt: string | null;
  dedupKey: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  meta: string;
  createdAt: string;
}

export interface ServiceHealth {
  name: string;
  status: 'ONLINE' | 'DEGRADED' | 'OFFLINE';
  port?: string;
  checkedAt: string;
}

export interface AdminOverviewCounts {
  totalUsers: number;
  totalContracts: number;
  activeContracts: number;
  completedContracts: number;
  overdueMilestones: number;
  totalTransactions: number;
  totalAuditLogs: number;
}

export interface AdminOverviewResponse {
  demoMode: boolean;
  counts: AdminOverviewCounts;
}

export interface AdminTransactionsResponse {
  transactions: LedgerEntry[];
}

export interface AdminAuditLogsResponse {
  auditLogs: AuditLogEntry[];
}

export interface AdminServicesHealthResponse {
  backend?: string | ServiceHealth;
  database?: string | ServiceHealth;
  pdfService?: string | ServiceHealth;
  reminderService?: string | ServiceHealth;
  services?: ServiceHealth[];
}

export interface AdminOverview {
  totalUsers: number;
  totalContracts: number;
  totalVolume: string; // Decimal(14,2) string
  releasedVolume: string; // Decimal(14,2) string
  transactions: LedgerEntry[];
  auditLogs: AuditLogEntry[];
  services: ServiceHealth[];
}

export interface SignContractResponse {
  contract: Contract;
  contentHash: string;
  fullySigned: boolean;
}

export interface RevisionMilestoneResponse {
  milestone: Milestone;
}

export interface VerifyRecord {
  verificationId: string;
  recordFound: boolean;
  contractNumber?: string;
  contractStatus?: ContractStatus;
  version?: number;
  contentHash?: string;
  fileHash?: string | null;
  issuedAt?: string;
}
