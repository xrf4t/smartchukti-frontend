import type {
  AdminAuditLogsResponse,
  AdminOverview,
  AdminOverviewResponse,
  AdminServicesHealthResponse,
  AdminTransactionsResponse,
  ApiErrorBody,
  ApiResponse,
  AuditLogEntry,
  AuthPayload,
  Contract,
  CreateContractRequest,
  DocumentMeta,
  FundMilestoneRequest,
  LedgerEntry,
  LoginRequest,
  NotificationItem,
  ProofSubmissionRequest,
  RegisterRequest,
  RevisionMilestoneResponse,
  ServiceHealth,
  SignContractResponse,
  UpdateContractRequest,
  User,
  VerifyRecord,
} from './types';
import type { MockAccount } from './mockData';
import { fromPaisa, parsePaisa, sumAmounts } from '../utils/money';

type MockModule = typeof import('./mockData');
let mockModulePromise: Promise<MockModule> | null = null;
function loadMockData(): Promise<MockModule> {
  if (!mockModulePromise) {
    mockModulePromise = import('./mockData');
  }
  return mockModulePromise;
}

const TOKEN_KEY = 'smartchukti_token';
const USER_KEY = 'smartchukti_user';
const MOCK_USERS_KEY = 'smartchukti_mock_users';
const MOCK_USER_STATUS_KEY = 'smartchukti_mock_user_status';
const MOCK_CONTRACTS_KEY = 'smartchukti_mock_contracts';
const MOCK_LEDGER_KEY = 'smartchukti_mock_ledger';
const MOCK_NOTIFS_KEY = 'smartchukti_mock_notifs';
const MOCK_AUDIT_KEY = 'smartchukti_mock_audit';

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB (Vercel Function limit)
const ALLOWED_UPLOAD_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
const ALLOWED_UPLOAD_EXT_RE = /\.(jpe?g|png|pdf)$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BD_MOBILE_RE = /^(?:\+?88)?01[3-9]\d{8}$/;
const PDF_ELIGIBLE_STATUSES = new Set<Contract['status']>(['SIGNED', 'ACTIVE', 'COMPLETED']);

export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE !== 'false';
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export class ApiClientError extends Error {
  status: number;
  code: string;
  fields?: Record<string, string>;

  constructor(status: number, body: ApiErrorBody) {
    super(body.message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = body.code;
    this.fields = body.fields;
  }
}

export function createRandomId(prefix = 'id'): string {
  if (typeof window !== 'undefined' && window.crypto?.randomUUID) {
    return `${prefix}-${window.crypto.randomUUID()}`;
  }
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const bytes = new Uint8Array(12);
    window.crypto.getRandomValues(bytes);
    const hex = Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return `${prefix}-${hex}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function isSafeHttpUrl(raw?: string | null): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function safeSessionGet(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSessionSet(key: string, value: string): void {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Ignore quota or restricted storage errors
  }
}

function safeSessionRemove(key: string): void {
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // Ignore restricted storage errors
  }
}

export function getStoredToken(): string | null {
  return safeSessionGet(TOKEN_KEY);
}

export function getStoredUser(): User | null {
  const raw = safeSessionGet(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function saveSession(token: string, user: User): void {
  safeSessionSet(TOKEN_KEY, token);
  safeSessionSet(USER_KEY, JSON.stringify(user));
}

export function clearSession(): void {
  safeSessionRemove(TOKEN_KEY);
  safeSessionRemove(USER_KEY);
}

function getMockUserStatusOverrides(): Record<string, boolean> {
  const raw = safeSessionGet(MOCK_USER_STATUS_KEY);
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, boolean>;
  } catch {
    return {};
  }
}

function saveMockUserStatusOverride(userId: string, isActive: boolean): void {
  const overrides = getMockUserStatusOverrides();
  overrides[userId] = isActive;
  safeSessionSet(MOCK_USER_STATUS_KEY, JSON.stringify(overrides));
}

async function getAllMockAccounts(): Promise<MockAccount[]> {
  const { DEMO_ACCOUNTS } = await loadMockData();
  const raw = safeSessionGet(MOCK_USERS_KEY);
  let custom: MockAccount[] = [];
  if (raw) {
    try {
      custom = JSON.parse(raw) as MockAccount[];
    } catch {
      custom = [];
    }
  }
  const overrides = getMockUserStatusOverrides();
  return [...DEMO_ACCOUNTS, ...custom].map((acc) => ({
    ...acc,
    user: {
      ...acc.user,
      isActive: Object.prototype.hasOwnProperty.call(overrides, acc.user.id)
        ? overrides[acc.user.id]
        : acc.user.isActive,
    },
  }));
}

function saveCustomMockAccount(account: MockAccount): void {
  const raw = safeSessionGet(MOCK_USERS_KEY);
  let custom: MockAccount[] = [];
  if (raw) {
    try {
      custom = JSON.parse(raw) as MockAccount[];
    } catch {
      custom = [];
    }
  }
  custom.push(account);
  safeSessionSet(MOCK_USERS_KEY, JSON.stringify(custom));
}

async function getMockContracts(): Promise<Contract[]> {
  const raw = safeSessionGet(MOCK_CONTRACTS_KEY);
  if (raw) {
    try {
      return JSON.parse(raw) as Contract[];
    } catch {
      // Fallback to seeded mock data
    }
  }
  const { INITIAL_MOCK_CONTRACTS } = await loadMockData();
  return structuredClone(INITIAL_MOCK_CONTRACTS);
}

function saveMockContracts(list: Contract[]): void {
  safeSessionSet(MOCK_CONTRACTS_KEY, JSON.stringify(list));
}

async function getMockLedger(): Promise<LedgerEntry[]> {
  const raw = safeSessionGet(MOCK_LEDGER_KEY);
  if (raw) {
    try {
      return JSON.parse(raw) as LedgerEntry[];
    } catch {
      // Fallback to seeded mock data
    }
  }
  const { INITIAL_MOCK_LEDGER } = await loadMockData();
  return structuredClone(INITIAL_MOCK_LEDGER);
}

function saveMockLedger(list: LedgerEntry[]): void {
  safeSessionSet(MOCK_LEDGER_KEY, JSON.stringify(list));
}

async function getMockNotifs(): Promise<NotificationItem[]> {
  const raw = safeSessionGet(MOCK_NOTIFS_KEY);
  if (raw) {
    try {
      return JSON.parse(raw) as NotificationItem[];
    } catch {
      // Fallback to seeded mock data
    }
  }
  const { INITIAL_MOCK_NOTIFICATIONS } = await loadMockData();
  return structuredClone(INITIAL_MOCK_NOTIFICATIONS);
}

function saveMockNotifs(list: NotificationItem[]): void {
  safeSessionSet(MOCK_NOTIFS_KEY, JSON.stringify(list));
}

async function getMockAudit(): Promise<AuditLogEntry[]> {
  const raw = safeSessionGet(MOCK_AUDIT_KEY);
  if (raw) {
    try {
      return JSON.parse(raw) as AuditLogEntry[];
    } catch {
      // Fallback to seeded mock data
    }
  }
  const { INITIAL_MOCK_AUDIT_LOGS } = await loadMockData();
  return structuredClone(INITIAL_MOCK_AUDIT_LOGS);
}

function saveMockAudit(list: AuditLogEntry[]): void {
  safeSessionSet(MOCK_AUDIT_KEY, JSON.stringify(list));
}

async function appendMockAudit(
  actorId: string | null,
  action: string,
  entityType: string,
  entityId: string,
  meta: string,
): Promise<void> {
  const list = await getMockAudit();
  list.unshift({
    id: createRandomId('aud'),
    actorId,
    action,
    entityType,
    entityId,
    meta,
    createdAt: new Date().toISOString(),
  });
  saveMockAudit(list);
}

async function appendMockNotif(
  userId: string,
  message: string,
  dedupKey: string,
): Promise<boolean> {
  const list = await getMockNotifs();
  if (list.some((n) => n.dedupKey === dedupKey)) return false;
  list.unshift({
    id: createRandomId('notif'),
    userId,
    message,
    readAt: null,
    dedupKey,
    createdAt: new Date().toISOString(),
  });
  saveMockNotifs(list);
  return true;
}

function requireMockUser(): User {
  const user = getStoredUser();
  const token = getStoredToken();
  if (!user || !token) {
    handleUnauthorized();
    throw new ApiClientError(401, { code: 'UNAUTHORIZED', message: 'Not authenticated.' });
  }
  const overrides = getMockUserStatusOverrides();
  const isActive = Object.prototype.hasOwnProperty.call(overrides, user.id)
    ? overrides[user.id]
    : user.isActive;
  if (!isActive) {
    handleUnauthorized();
    throw new ApiClientError(401, { code: 'UNAUTHORIZED', message: 'Account is deactivated.' });
  }
  return { ...user, isActive };
}

function makeMockToken(userId: string): string {
  return `demo-jwt-${userId}-${Date.now()}`;
}

function delay(ms = 180): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function handleUnauthorized(): void {
  clearSession();
  if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
    window.location.assign('/login');
  }
}

function mapNonJsonStatusError(status: number): ApiErrorBody {
  if (status === 413) {
    return { code: 'FILE_TOO_LARGE', message: 'Max file size is 4 MB.' };
  }
  if (status === 429) {
    return { code: 'RATE_LIMITED', message: 'Too many requests. Please wait and try again.' };
  }
  if (status === 401) {
    return { code: 'UNAUTHORIZED', message: 'Session expired.' };
  }
  if (status === 403) {
    return { code: 'FORBIDDEN', message: 'Access denied.' };
  }
  if (status === 404) {
    return { code: 'NOT_FOUND', message: 'Resource not found.' };
  }
  return { code: 'UNKNOWN_ERROR', message: `Request failed (${status})` };
}

function validateUploadFile(file: File): void {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ApiClientError(413, { code: 'FILE_TOO_LARGE', message: 'Max file size is 4 MB.' });
  }
  const hasAllowedMime = ALLOWED_UPLOAD_TYPES.includes(file.type);
  const hasAllowedExtFallback = file.type === '' && ALLOWED_UPLOAD_EXT_RE.test(file.name);
  if (!hasAllowedMime && !hasAllowedExtFallback) {
    throw new ApiClientError(400, {
      code: 'VALIDATION_ERROR',
      message: 'Only JPG, PNG, and PDF files are allowed.',
    });
  }
}

function normalizeMobile(raw: string): string {
  return raw.replace(/[\s-]/g, '');
}

function isValidRevisionLimit(val: number): boolean {
  return Number.isInteger(val) && val >= 0 && val <= 10;
}

function nextContractSeq(contracts: Contract[]): number {
  let maxSeq = 102;
  for (const c of contracts) {
    const match = /^SC-\d{4}-(\d+)$/i.exec(c.contractNumber);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
    }
  }
  return maxSeq + 1;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  } catch {
    throw new ApiClientError(0, {
      code: 'NETWORK_ERROR',
      message: 'Network error. Please check your connection.',
    });
  }

  let json: ApiResponse<T> | null = null;
  try {
    json = (await res.json()) as ApiResponse<T>;
  } catch {
    json = null;
  }

  if (res.status === 401) {
    handleUnauthorized();
    throw new ApiClientError(401, {
      code: 'UNAUTHORIZED',
      message: json && !json.success ? json.error.message : 'Session expired.',
    });
  }

  if (!res.ok || !json || !json.success) {
    const errBody: ApiErrorBody =
      json && !json.success ? json.error : mapNonJsonStatusError(res.status);
    throw new ApiClientError(res.status, errBody);
  }

  return json.data;
}

async function downloadAuthenticatedFile(path: string, fallbackFilename: string): Promise<void> {
  const token = getStoredToken();
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {
    throw new ApiClientError(0, {
      code: 'NETWORK_ERROR',
      message: 'Network error. Please check your connection.',
    });
  }

  if (res.status === 401) {
    let errMsg = 'Session expired.';
    try {
      const json = (await res.json()) as ApiResponse<unknown>;
      if (json && !json.success && json.error?.message) errMsg = json.error.message;
    } catch {
      // Non-JSON 401
    }
    handleUnauthorized();
    throw new ApiClientError(401, { code: 'UNAUTHORIZED', message: errMsg });
  }

  if (!res.ok) {
    let errBody: ApiErrorBody | null = null;
    try {
      const json = (await res.json()) as ApiResponse<unknown>;
      if (json && !json.success && json.error) errBody = json.error;
    } catch {
      errBody = null;
    }
    throw new ApiClientError(res.status, errBody ?? mapNonJsonStatusError(res.status));
  }

  let blob: Blob;
  try {
    blob = await res.blob();
  } catch {
    throw new ApiClientError(res.status, {
      code: 'UNKNOWN_ERROR',
      message: 'Failed to read downloaded file.',
    });
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fallbackFilename;
  a.style.display = 'none';
  document.body.appendChild(a);
  try {
    a.click();
  } finally {
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
}

async function mutateContractByMilestone(
  milestoneId: string,
  fn: (
    contract: Contract,
    milestoneIndex: number,
    actor: User,
    ledger: LedgerEntry[],
  ) => Promise<void> | void,
): Promise<Contract> {
  const actor = requireMockUser();
  const contracts = await getMockContracts();
  const ledger = await getMockLedger();
  const contract = contracts.find((c) => c.milestones?.some((m) => m.id === milestoneId));
  if (!contract || !contract.milestones) {
    throw new ApiClientError(404, { code: 'NOT_FOUND', message: 'Milestone not found.' });
  }
  const idx = contract.milestones.findIndex((m) => m.id === milestoneId);
  await fn(contract, idx, actor, ledger);
  saveMockContracts(contracts);
  saveMockLedger(ledger);
  return contract;
}

export const api = {
  async login(payload: LoginRequest): Promise<AuthPayload> {
    if (USE_MOCK) {
      await delay();
      const email = payload.email.trim().toLowerCase();
      const fields: Record<string, string> = {};
      if (!email) {
        fields.email = 'Email is required';
      } else if (!EMAIL_RE.test(email)) {
        fields.email = 'Enter a valid email address';
      }
      if (!payload.password) {
        fields.password = 'Password is required';
      }
      if (Object.keys(fields).length > 0) {
        throw new ApiClientError(400, {
          code: 'VALIDATION_ERROR',
          message: 'Please fix the highlighted fields.',
          fields,
        });
      }
      const match = (await getAllMockAccounts()).find(
        (a) => a.user.email.toLowerCase() === email && a.password === payload.password,
      );
      if (!match) {
        throw new ApiClientError(401, {
          code: 'UNAUTHORIZED',
          message: 'Invalid email or password.',
        });
      }
      if (!match.user.isActive) {
        throw new ApiClientError(403, { code: 'FORBIDDEN', message: 'Account is deactivated.' });
      }
      return { token: makeMockToken(match.user.id), user: match.user };
    }
    return request<AuthPayload>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async register(payload: RegisterRequest): Promise<AuthPayload> {
    if (USE_MOCK) {
      await delay();
      const fields: Record<string, string> = {};
      const email = payload.email.trim().toLowerCase();
      const mobile = normalizeMobile(payload.mobile.trim());
      if (!payload.name.trim()) fields.name = 'Name is required';
      if (!email) {
        fields.email = 'Email is required';
      } else if (!EMAIL_RE.test(email)) {
        fields.email = 'Enter a valid email address';
      }
      if (!mobile) {
        fields.mobile = 'Mobile number is required';
      } else if (!BD_MOBILE_RE.test(mobile)) {
        fields.mobile = 'Enter a valid Bangladesh mobile number (01XXXXXXXXX)';
      }
      if (payload.password.length < 6) fields.password = 'Minimum 6 characters';
      if (payload.role !== 'FREELANCER' && payload.role !== 'CLIENT') {
        throw new ApiClientError(403, {
          code: 'FORBIDDEN',
          message: 'Admin accounts cannot be registered publicly.',
        });
      }
      if (Object.keys(fields).length > 0) {
        throw new ApiClientError(400, {
          code: 'VALIDATION_ERROR',
          message: 'Please fix the highlighted fields.',
          fields,
        });
      }
      const existing = (await getAllMockAccounts()).find(
        (a) =>
          a.user.email.toLowerCase() === email ||
          normalizeMobile(a.user.mobile) === mobile,
      );
      if (existing) {
        throw new ApiClientError(409, {
          code: 'VALIDATION_ERROR',
          message: 'An account with this email or mobile already exists.',
        });
      }
      const newUser: User = {
        id: createRandomId('usr'),
        name: payload.name.trim(),
        email,
        mobile,
        role: payload.role,
        dob: payload.dob || undefined,
        isActive: true,
      };
      saveCustomMockAccount({ user: newUser, password: payload.password });
      return { token: makeMockToken(newUser.id), user: newUser };
    }
    return request<AuthPayload>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async me(): Promise<User> {
    if (USE_MOCK) {
      await delay(100);
      return requireMockUser();
    }
    return request<User>('/api/auth/me');
  },

  async lookupUser(email: string): Promise<User> {
    const cleaned = email.trim().toLowerCase();
    if (USE_MOCK) {
      await delay(150);
      requireMockUser();
      if (!EMAIL_RE.test(cleaned)) {
        throw new ApiClientError(400, {
          code: 'VALIDATION_ERROR',
          message: 'Enter a valid email address.',
          fields: { email: 'Enter a valid email address' },
        });
      }
      const found = (await getAllMockAccounts()).find(
        (a) => a.user.email.toLowerCase() === cleaned,
      );
      if (!found) {
        throw new ApiClientError(404, { code: 'NOT_FOUND', message: 'User not found.' });
      }
      return found.user;
    }
    return request<User>(`/api/users/lookup?email=${encodeURIComponent(cleaned)}`);
  },

  async listContracts(): Promise<Contract[]> {
    if (USE_MOCK) {
      await delay(150);
      const user = requireMockUser();
      const contracts = await getMockContracts();
      if (user.role === 'ADMIN') return contracts;
      if (user.role === 'FREELANCER') {
        return contracts.filter((c) => c.freelancerId === user.id);
      }
      return contracts.filter((c) => c.clientId === user.id);
    }
    return request<Contract[]>('/api/contracts');
  },

  async getContract(id: string): Promise<Contract> {
    if (USE_MOCK) {
      await delay(120);
      const user = requireMockUser();
      const found = (await getMockContracts()).find((c) => c.id === id);
      if (!found) {
        throw new ApiClientError(404, { code: 'NOT_FOUND', message: 'Contract not found.' });
      }
      if (
        user.role !== 'ADMIN' &&
        found.freelancerId !== user.id &&
        found.clientId !== user.id
      ) {
        throw new ApiClientError(403, { code: 'FORBIDDEN', message: 'Access denied.' });
      }
      return found;
    }
    return request<Contract>(`/api/contracts/${encodeURIComponent(id)}`);
  },

  async createContract(payload: CreateContractRequest): Promise<Contract> {
    if (USE_MOCK) {
      await delay(200);
      const user = requireMockUser();
      if (user.role !== 'FREELANCER') {
        throw new ApiClientError(403, {
          code: 'FORBIDDEN',
          message: 'Only freelancers can create contracts.',
        });
      }
      const cleanedEmail = payload.clientEmail.trim().toLowerCase();
      if (!EMAIL_RE.test(cleanedEmail)) {
        throw new ApiClientError(400, {
          code: 'VALIDATION_ERROR',
          message: 'Enter a valid email address.',
          fields: { clientEmail: 'Enter a valid email address' },
        });
      }
      const clientAccount = (await getAllMockAccounts()).find(
        (a) => a.user.email.toLowerCase() === cleanedEmail,
      );
      if (!clientAccount) {
        throw new ApiClientError(404, { code: 'NOT_FOUND', message: 'Client email not found.' });
      }
      if (clientAccount.user.role !== 'CLIENT') {
        throw new ApiClientError(400, {
          code: 'VALIDATION_ERROR',
          message: 'Selected user must have the CLIENT role.',
          fields: { clientEmail: 'Selected user must be a CLIENT' },
        });
      }
      if (!payload.terms.trim()) {
        throw new ApiClientError(400, {
          code: 'VALIDATION_ERROR',
          message: 'Terms are required.',
          fields: { terms: 'Terms are required' },
        });
      }
      if (!isValidRevisionLimit(payload.revisionLimit)) {
        throw new ApiClientError(400, {
          code: 'VALIDATION_ERROR',
          message: 'Revision limit must be an integer between 0 and 10.',
        });
      }
      if (payload.milestones.length === 0) {
        throw new ApiClientError(400, {
          code: 'VALIDATION_ERROR',
          message: 'Add at least one milestone.',
        });
      }

      const normalizedAmounts: string[] = [];
      for (const m of payload.milestones) {
        if (!m.title.trim()) {
          throw new ApiClientError(400, {
            code: 'VALIDATION_ERROR',
            message: 'Every milestone requires a title.',
          });
        }
        const paisa = parsePaisa(m.amount);
        if (paisa === null) {
          throw new ApiClientError(400, {
            code: 'VALIDATION_ERROR',
            message: 'Milestone amounts must be valid decimals with at most 2 decimal places.',
          });
        }
        if (paisa <= 0n) {
          throw new ApiClientError(400, {
            code: 'VALIDATION_ERROR',
            message: 'Every milestone amount must be greater than zero.',
          });
        }
        normalizedAmounts.push(fromPaisa(paisa));
      }

      const total = sumAmounts(normalizedAmounts);
      const totalPaisa = parsePaisa(total);
      if (totalPaisa === null || totalPaisa <= 0n) {
        throw new ApiClientError(400, {
          code: 'VALIDATION_ERROR',
          message: 'Total contract value must be greater than zero.',
        });
      }

      const contracts = await getMockContracts();
      const id = createRandomId('cnt');
      const seqNum = nextContractSeq(contracts);
      const year = new Date().getUTCFullYear();
      const created: Contract = {
        id,
        contractNumber: `SC-${year}-${seqNum}`,
        freelancerId: user.id,
        clientId: clientAccount.user.id,
        freelancerName: user.name,
        clientName: clientAccount.user.name,
        clientEmail: clientAccount.user.email,
        terms: payload.terms.trim(),
        price: total,
        revisionLimit: payload.revisionLimit,
        status: 'DRAFT',
        version: 1,
        createdAt: new Date().toISOString(),
        signatures: [],
        document: null,
        milestones: payload.milestones.map((m, idx) => ({
          id: createRandomId(`ms-${idx + 1}`),
          contractId: id,
          seq: idx + 1,
          title: m.title.trim(),
          amount: normalizedAmounts[idx],
          status: 'PENDING',
          revisionsUsed: 0,
          dueAt: m.dueAt || null,
          submissions: [],
        })),
      };
      contracts.unshift(created);
      saveMockContracts(contracts);
      await appendMockAudit(
        user.id,
        'CONTRACT_CREATED',
        'Contract',
        created.id,
        `${created.contractNumber} · ${created.price} USD`,
      );
      await appendMockNotif(
        created.clientId,
        `New draft contract ${created.contractNumber} created by ${user.name}.`,
        `contract-created-${created.id}`,
      );
      return created;
    }
    return request<Contract>('/api/contracts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateContract(id: string, payload: UpdateContractRequest): Promise<Contract> {
    if (USE_MOCK) {
      await delay(160);
      const user = requireMockUser();
      const contracts = await getMockContracts();
      const contract = contracts.find((c) => c.id === id);
      if (!contract) throw new ApiClientError(404, { code: 'NOT_FOUND', message: 'Not found.' });
      if (user.role !== 'FREELANCER' || contract.freelancerId !== user.id) {
        throw new ApiClientError(403, {
          code: 'FORBIDDEN',
          message: 'Only the contract freelancer can edit.',
        });
      }
      if (contract.status !== 'DRAFT') {
        throw new ApiClientError(409, {
          code: 'INVALID_STATE',
          message: 'Terms are locked after sending.',
        });
      }
      if (!payload.terms.trim()) {
        throw new ApiClientError(400, {
          code: 'VALIDATION_ERROR',
          message: 'Terms are required.',
        });
      }
      if (!isValidRevisionLimit(payload.revisionLimit)) {
        throw new ApiClientError(400, {
          code: 'VALIDATION_ERROR',
          message: 'Revision limit must be an integer between 0 and 10.',
        });
      }
      contract.terms = payload.terms.trim();
      contract.revisionLimit = payload.revisionLimit;
      saveMockContracts(contracts);
      await appendMockAudit(
        user.id,
        'CONTRACT_UPDATED',
        'Contract',
        contract.id,
        `${contract.contractNumber} · Draft terms updated`,
      );
      await appendMockNotif(
        contract.clientId,
        `Draft contract ${contract.contractNumber} was updated.`,
        `contract-updated-${contract.id}-${Date.now()}`,
      );
      return contract;
    }
    return request<Contract>(`/api/contracts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async downloadPdf(id: string): Promise<void> {
    if (USE_MOCK) {
      throw new ApiClientError(409, {
        code: 'INVALID_STATE',
        message: 'PDF download is unavailable in mock mode (connect live backend).',
      });
    }
    return downloadAuthenticatedFile(
      `/api/contracts/${encodeURIComponent(id)}/pdf/download`,
      `contract-${id}.pdf`,
    );
  },

  async downloadSubmissionFile(submissionId: string, fileName?: string | null): Promise<void> {
    if (USE_MOCK) {
      throw new ApiClientError(409, {
        code: 'INVALID_STATE',
        message: 'Proof file download is unavailable in mock mode (connect live backend).',
      });
    }
    return downloadAuthenticatedFile(
      `/api/submissions/${encodeURIComponent(submissionId)}/file`,
      fileName || `submission-${submissionId}`,
    );
  },

  async transitionContract(
    id: string,
    action: 'send' | 'view' | 'accept' | 'cancel',
  ): Promise<Contract> {
    if (USE_MOCK) {
      await delay(160);
      const user = requireMockUser();
      const contracts = await getMockContracts();
      const contract = contracts.find((c) => c.id === id);
      if (!contract) throw new ApiClientError(404, { code: 'NOT_FOUND', message: 'Not found.' });

      if (action === 'send') {
        if (user.role !== 'FREELANCER' || contract.freelancerId !== user.id) {
          throw new ApiClientError(403, { code: 'FORBIDDEN', message: 'Forbidden' });
        }
        if (contract.status !== 'DRAFT') {
          throw new ApiClientError(409, { code: 'INVALID_STATE', message: 'Invalid state.' });
        }
        contract.status = 'SENT';
      } else if (action === 'view') {
        if (user.role !== 'CLIENT' || contract.clientId !== user.id) {
          throw new ApiClientError(403, { code: 'FORBIDDEN', message: 'Forbidden' });
        }
        if (contract.status !== 'SENT') {
          throw new ApiClientError(409, {
            code: 'INVALID_STATE',
            message: 'Only SENT contracts can be marked as viewed.',
          });
        }
        contract.status = 'VIEWED';
      } else if (action === 'accept') {
        if (user.role !== 'CLIENT' || contract.clientId !== user.id) {
          throw new ApiClientError(403, { code: 'FORBIDDEN', message: 'Forbidden' });
        }
        if (contract.status !== 'SENT' && contract.status !== 'VIEWED') {
          throw new ApiClientError(409, { code: 'INVALID_STATE', message: 'Invalid state.' });
        }
        contract.status = 'ACCEPTED';
      } else if (action === 'cancel') {
        if (contract.freelancerId !== user.id && contract.clientId !== user.id) {
          throw new ApiClientError(403, { code: 'FORBIDDEN', message: 'Forbidden' });
        }
        if (contract.status === 'CANCELLED' || contract.status === 'COMPLETED') {
          throw new ApiClientError(409, {
            code: 'INVALID_STATE',
            message: 'Contract can no longer be cancelled.',
          });
        }
        const hasFunded = contract.milestones?.some((m) => m.status !== 'PENDING');
        if (hasFunded) {
          throw new ApiClientError(409, {
            code: 'INVALID_STATE',
            message: 'Cannot cancel after funding.',
          });
        }
        contract.status = 'CANCELLED';
      }
      saveMockContracts(contracts);
      const notifyUserId =
        user.id === contract.freelancerId ? contract.clientId : contract.freelancerId;
      await appendMockAudit(
        user.id,
        `CONTRACT_${action.toUpperCase()}`,
        'Contract',
        contract.id,
        `${contract.contractNumber} -> ${contract.status}`,
      );
      await appendMockNotif(
        notifyUserId,
        `${contract.contractNumber} status updated to ${contract.status}.`,
        `contract-${action}-${contract.id}-${Date.now()}`,
      );
      return contract;
    }
    return request<Contract>(`/api/contracts/${encodeURIComponent(id)}/${action}`, {
      method: 'POST',
    });
  },

  async signContract(id: string, signatureText: string): Promise<SignContractResponse> {
    if (USE_MOCK) {
      await delay(180);
      const user = requireMockUser();
      const cleanedSig = signatureText.trim();
      if (!cleanedSig) {
        throw new ApiClientError(400, {
          code: 'VALIDATION_ERROR',
          message: 'Signature text is required.',
          fields: { data: 'Required' },
        });
      }
      const contracts = await getMockContracts();
      const contract = contracts.find((c) => c.id === id);
      if (!contract) throw new ApiClientError(404, { code: 'NOT_FOUND', message: 'Not found.' });
      if (
        (user.role !== 'FREELANCER' && user.role !== 'CLIENT') ||
        (contract.freelancerId !== user.id && contract.clientId !== user.id)
      ) {
        throw new ApiClientError(403, {
          code: 'FORBIDDEN',
          message: 'Only contract parties can sign.',
        });
      }
      if (contract.status !== 'ACCEPTED') {
        throw new ApiClientError(409, {
          code: 'INVALID_STATE',
          message: 'Contract must be accepted before signing.',
        });
      }
      const sigs = contract.signatures ?? [];
      if (sigs.some((s) => s.userId === user.id)) {
        throw new ApiClientError(409, {
          code: 'INVALID_STATE',
          message: 'You have already signed this contract.',
        });
      }
      sigs.push({
        id: createRandomId('sig'),
        contractId: contract.id,
        userId: user.id,
        signerName: user.name,
        signerRole: user.role,
        contentHash: `sha256-${contract.contractNumber}-v${contract.version}`,
        signedAt: new Date().toISOString(),
        data: cleanedSig,
      });
      contract.signatures = sigs;
      const hasFreelancer = sigs.some((s) => s.userId === contract.freelancerId);
      const hasClient = sigs.some((s) => s.userId === contract.clientId);
      if (hasFreelancer && hasClient) {
        contract.status = 'SIGNED';
      }
      saveMockContracts(contracts);
      const counterpartyId =
        user.id === contract.freelancerId ? contract.clientId : contract.freelancerId;
      await appendMockAudit(
        user.id,
        contract.status === 'SIGNED' ? 'CONTRACT_SIGNED' : 'CONTRACT_PARTIAL_SIGN',
        'Contract',
        contract.id,
        `${contract.contractNumber} · Signed by ${user.name}`,
      );
      await appendMockNotif(
        counterpartyId,
        contract.status === 'SIGNED'
          ? `${contract.contractNumber} is now SIGNED by both parties.`
          : `${user.name} signed ${contract.contractNumber}. Your signature is pending.`,
        `sign-${contract.id}-${user.id}`,
      );
      return {
        contract,
        contentHash: `sha256-${contract.contractNumber}-v${contract.version}`,
        fullySigned: contract.status === 'SIGNED',
      };
    }
    return request<SignContractResponse>(`/api/contracts/${encodeURIComponent(id)}/sign`, {
      method: 'POST',
      body: JSON.stringify({ data: signatureText.trim() }),
    });
  },

  async generatePdf(id: string): Promise<DocumentMeta> {
    if (USE_MOCK) {
      await delay(260);
      const user = requireMockUser();
      const contracts = await getMockContracts();
      const contract = contracts.find((c) => c.id === id);
      if (!contract) throw new ApiClientError(404, { code: 'NOT_FOUND', message: 'Not found.' });
      if (
        user.role !== 'ADMIN' &&
        contract.freelancerId !== user.id &&
        contract.clientId !== user.id
      ) {
        throw new ApiClientError(403, {
          code: 'FORBIDDEN',
          message: 'Only contract participants or admin can generate PDF.',
        });
      }
      if (!PDF_ELIGIBLE_STATUSES.has(contract.status)) {
        throw new ApiClientError(409, {
          code: 'INVALID_STATE',
          message: 'PDF can only be generated after both parties sign.',
        });
      }
      const doc: DocumentMeta = {
        id: createRandomId('doc'),
        contractId: contract.id,
        version: contract.version,
        verificationId: createRandomId('sc-verify'),
        contentHash: `sha256-${contract.contractNumber}-v${contract.version}`,
        fileHash: null, // Demo record — real SHA-256 comes from pdf-service
        createdAt: new Date().toISOString(),
      };
      contract.document = doc;
      saveMockContracts(contracts);
      await appendMockAudit(
        user.id,
        'PDF_GENERATED',
        'Document',
        doc.id,
        `${contract.contractNumber} · Demo verification ID ${doc.verificationId}`,
      );
      if (user.role === 'ADMIN') {
        await appendMockNotif(
          contract.freelancerId,
          `Demo PDF record generated for ${contract.contractNumber}.`,
          `pdf-${doc.id}-f`,
        );
        await appendMockNotif(
          contract.clientId,
          `Demo PDF record generated for ${contract.contractNumber}.`,
          `pdf-${doc.id}-c`,
        );
      } else {
        const targetId =
          user.id === contract.freelancerId ? contract.clientId : contract.freelancerId;
        await appendMockNotif(
          targetId,
          `Demo PDF record generated for ${contract.contractNumber}.`,
          `pdf-${doc.id}`,
        );
      }
      return doc;
    }
    return request<DocumentMeta>(`/api/contracts/${encodeURIComponent(id)}/pdf`, {
      method: 'POST',
    });
  },

  async fundMilestone(milestoneId: string, payload: FundMilestoneRequest): Promise<Contract> {
    if (USE_MOCK) {
      await delay(220);
      const normalizedTrx = payload.trxId.trim().toUpperCase();
      const idempotencyKey = payload.idempotencyKey.trim();
      if (!normalizedTrx) {
        throw new ApiClientError(400, {
          code: 'VALIDATION_ERROR',
          message: 'Transaction ID is required.',
          fields: { trxId: 'Required' },
        });
      }
      if (!idempotencyKey) {
        throw new ApiClientError(400, {
          code: 'VALIDATION_ERROR',
          message: 'Idempotency key is required.',
        });
      }
      return mutateContractByMilestone(milestoneId, async (contract, idx, actor, ledger) => {
        if (actor.role !== 'CLIENT' || contract.clientId !== actor.id) {
          throw new ApiClientError(403, {
            code: 'FORBIDDEN',
            message: 'Only the contract client can fund.',
          });
        }
        const existingByKey = ledger.find(
          (l) => l.actorId === actor.id && l.idempotencyKey === idempotencyKey,
        );
        if (existingByKey) {
          if (existingByKey.milestoneId === milestoneId) {
            return; // Idempotent retry — return current contract state without duplicating
          }
          throw new ApiClientError(409, {
            code: 'INVALID_STATE',
            message: 'Idempotency key was already used for a different milestone.',
          });
        }
        if (contract.status !== 'SIGNED' && contract.status !== 'ACTIVE') {
          throw new ApiClientError(409, {
            code: 'INVALID_STATE',
            message: 'Contract must be SIGNED or ACTIVE before funding.',
          });
        }
        const ms = contract.milestones![idx];
        if (ms.status !== 'PENDING') {
          throw new ApiClientError(409, {
            code: 'INVALID_STATE',
            message: 'Milestone is not pending.',
          });
        }
        const duplicate = ledger.some(
          (l) => l.method === payload.method && l.trxId?.toUpperCase() === normalizedTrx,
        );
        if (duplicate) {
          throw new ApiClientError(409, {
            code: 'DUPLICATE_TRXID',
            message: 'Duplicate transaction ID.',
          });
        }
        ms.status = 'FUNDED';
        if (contract.status === 'SIGNED') {
          contract.status = 'ACTIVE';
        }
        ledger.unshift({
          id: createRandomId('led'),
          contractId: contract.id,
          contractNumber: contract.contractNumber,
          milestoneId: ms.id,
          milestoneTitle: ms.title,
          actorId: actor.id,
          type: 'FUND',
          amount: ms.amount,
          method: payload.method,
          trxId: normalizedTrx,
          idempotencyKey,
          createdAt: new Date().toISOString(),
        });
        await appendMockAudit(
          actor.id,
          'MILESTONE_FUNDED',
          'Milestone',
          ms.id,
          `${contract.contractNumber} · ${ms.title} · ${ms.amount} USD (${payload.method}/${normalizedTrx})`,
        );
        await appendMockNotif(
          contract.freelancerId,
          `Milestone "${ms.title}" on ${contract.contractNumber} funded (DEMO / SIMULATED).`,
          `fund-${ms.id}-${Date.now()}`,
        );
      });
    }
    return request<Contract>(`/api/milestones/${encodeURIComponent(milestoneId)}/fund`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async submitProof(milestoneId: string, payload: ProofSubmissionRequest): Promise<Contract> {
    const cleanedNote = payload.note.trim();
    const cleanedLink = payload.link?.trim() || '';
    if (!cleanedNote) {
      throw new ApiClientError(400, {
        code: 'VALIDATION_ERROR',
        message: 'Delivery note is required.',
        fields: { note: 'Delivery note is required' },
      });
    }
    if (cleanedLink && !isSafeHttpUrl(cleanedLink)) {
      throw new ApiClientError(400, {
        code: 'VALIDATION_ERROR',
        message: 'Optional link must start with http:// or https://.',
        fields: { link: 'Must start with http:// or https://' },
      });
    }
    if (payload.file) {
      validateUploadFile(payload.file);
    }

    if (USE_MOCK) {
      await delay(220);
      return mutateContractByMilestone(milestoneId, async (contract, idx, actor) => {
        if (actor.role !== 'FREELANCER' || contract.freelancerId !== actor.id) {
          throw new ApiClientError(403, {
            code: 'FORBIDDEN',
            message: 'Only the contract freelancer can submit proof.',
          });
        }
        if (contract.status !== 'ACTIVE') {
          throw new ApiClientError(409, {
            code: 'INVALID_STATE',
            message: 'Contract must be ACTIVE to submit proof.',
          });
        }
        const ms = contract.milestones![idx];
        if (ms.status !== 'FUNDED' && ms.status !== 'REVISION_REQUESTED') {
          throw new ApiClientError(409, {
            code: 'INVALID_STATE',
            message: 'Invalid state for proof submission.',
          });
        }
        const subs = ms.submissions ?? [];
        const nextNum = Math.max(0, ...subs.map((s) => s.number)) + 1;
        subs.unshift({
          id: createRandomId('sub'),
          milestoneId: ms.id,
          number: nextNum,
          note: cleanedNote,
          link: cleanedLink || null,
          fileName: payload.file?.name || null,
          createdAt: new Date().toISOString(),
        });
        ms.submissions = subs;
        ms.status = 'SUBMITTED';
        ms.reviewDueAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
        await appendMockAudit(
          actor.id,
          'PROOF_SUBMITTED',
          'Milestone',
          ms.id,
          `${contract.contractNumber} · ${ms.title} · Submission #${nextNum}`,
        );
        await appendMockNotif(
          contract.clientId,
          `Proof submitted for "${ms.title}" on ${contract.contractNumber}. 7-day review window started.`,
          `proof-${ms.id}-${nextNum}-${Date.now()}`,
        );
      });
    }
    const form = new FormData();
    form.append('note', cleanedNote);
    if (cleanedLink) form.append('link', cleanedLink);
    if (payload.file) form.append('file', payload.file);
    return request<Contract>(`/api/milestones/${encodeURIComponent(milestoneId)}/proof`, {
      method: 'POST',
      body: form,
    });
  },

  async approveMilestone(milestoneId: string): Promise<Contract> {
    if (USE_MOCK) {
      await delay(200);
      return mutateContractByMilestone(milestoneId, async (contract, idx, actor, ledger) => {
        if (actor.role !== 'CLIENT' || contract.clientId !== actor.id) {
          throw new ApiClientError(403, {
            code: 'FORBIDDEN',
            message: 'Only the contract client can approve.',
          });
        }
        const ms = contract.milestones![idx];
        if (ms.status !== 'SUBMITTED') {
          throw new ApiClientError(409, {
            code: 'INVALID_STATE',
            message: 'Milestone is not submitted.',
          });
        }
        ms.status = 'RELEASED';
        if (ms.submissions?.[0]) {
          ms.submissions[0].decision = 'APPROVED';
          ms.submissions[0].decidedAt = new Date().toISOString();
        }
        ledger.unshift({
          id: createRandomId('led'),
          contractId: contract.id,
          contractNumber: contract.contractNumber,
          milestoneId: ms.id,
          milestoneTitle: ms.title,
          actorId: actor.id,
          type: 'RELEASE',
          amount: ms.amount,
          method: 'SIMULATED_LEDGER',
          trxId: null,
          idempotencyKey: `approve-${ms.id}-${Date.now()}`,
          createdAt: new Date().toISOString(),
        });
        const allReleased = contract.milestones!.every((m) => m.status === 'RELEASED');
        if (allReleased) contract.status = 'COMPLETED';
        await appendMockAudit(
          actor.id,
          allReleased ? 'CONTRACT_COMPLETED' : 'MILESTONE_RELEASED',
          'Milestone',
          ms.id,
          `${contract.contractNumber} · ${ms.title} · ${ms.amount} USD (DEMO)`,
        );
        await appendMockNotif(
          contract.freelancerId,
          `Milestone "${ms.title}" on ${contract.contractNumber} approved & released (DEMO / SIMULATED).`,
          `approve-${ms.id}-${Date.now()}`,
        );
      });
    }
    return request<Contract>(`/api/milestones/${encodeURIComponent(milestoneId)}/approve`, {
      method: 'POST',
    });
  },

  async requestRevision(milestoneId: string, note: string): Promise<RevisionMilestoneResponse> {
    const cleanedNote = note.trim();
    if (!cleanedNote) {
      throw new ApiClientError(400, {
        code: 'VALIDATION_ERROR',
        message: 'Revision note is required.',
        fields: { note: 'Revision note is required' },
      });
    }
    if (USE_MOCK) {
      await delay(200);
      const updated = await mutateContractByMilestone(milestoneId, async (contract, idx, actor) => {
        if (actor.role !== 'CLIENT' || contract.clientId !== actor.id) {
          throw new ApiClientError(403, {
            code: 'FORBIDDEN',
            message: 'Only the contract client can request revision.',
          });
        }
        const ms = contract.milestones![idx];
        if (ms.status !== 'SUBMITTED') {
          throw new ApiClientError(409, {
            code: 'INVALID_STATE',
            message: 'Milestone is not submitted.',
          });
        }
        if (ms.revisionsUsed >= contract.revisionLimit) {
          throw new ApiClientError(409, {
            code: 'REVISION_LIMIT',
            message: 'Revision limit reached.',
          });
        }
        ms.revisionsUsed += 1;
        ms.status = 'REVISION_REQUESTED';
        if (ms.submissions?.[0]) {
          ms.submissions[0].decision = 'REVISION_REQUESTED';
          ms.submissions[0].decidedAt = new Date().toISOString();
          ms.submissions[0].revisionNote = cleanedNote;
        }
        await appendMockAudit(
          actor.id,
          'MILESTONE_REVISION_REQUESTED',
          'Milestone',
          ms.id,
          `${contract.contractNumber} · ${ms.title} · Revision ${ms.revisionsUsed}/${contract.revisionLimit}`,
        );
        await appendMockNotif(
          contract.freelancerId,
          `Revision requested on ${contract.contractNumber} · ${ms.title} (${ms.revisionsUsed}/${contract.revisionLimit}).`,
          `rev-${ms.id}-${ms.revisionsUsed}-${Date.now()}`,
        );
      });
      const updatedMilestone = updated.milestones?.find((m) => m.id === milestoneId);
      if (!updatedMilestone) {
        throw new ApiClientError(404, { code: 'NOT_FOUND', message: 'Milestone not found.' });
      }
      return { milestone: updatedMilestone };
    }
    return request<RevisionMilestoneResponse>(
      `/api/milestones/${encodeURIComponent(milestoneId)}/revision`,
      {
        method: 'POST',
        body: JSON.stringify({ note: cleanedNote }),
      },
    );
  },

  async refundMilestone(milestoneId: string): Promise<Contract> {
    if (USE_MOCK) {
      await delay(200);
      return mutateContractByMilestone(milestoneId, async (contract, idx, actor, ledger) => {
        if (actor.role !== 'FREELANCER' || contract.freelancerId !== actor.id) {
          throw new ApiClientError(403, {
            code: 'FORBIDDEN',
            message: 'Only the contract freelancer can refund.',
          });
        }
        const ms = contract.milestones![idx];
        if (ms.status !== 'FUNDED') {
          throw new ApiClientError(409, {
            code: 'INVALID_STATE',
            message: 'Only funded milestones can be refunded.',
          });
        }
        ms.status = 'REFUNDED';
        ledger.unshift({
          id: createRandomId('led'),
          contractId: contract.id,
          contractNumber: contract.contractNumber,
          milestoneId: ms.id,
          milestoneTitle: ms.title,
          actorId: actor.id,
          type: 'REFUND',
          amount: ms.amount,
          method: 'SIMULATED_LEDGER',
          trxId: null,
          idempotencyKey: `refund-${ms.id}-${Date.now()}`,
          createdAt: new Date().toISOString(),
        });
        await appendMockAudit(
          actor.id,
          'MILESTONE_REFUNDED',
          'Milestone',
          ms.id,
          `${contract.contractNumber} · ${ms.title} · ${ms.amount} USD (DEMO)`,
        );
        await appendMockNotif(
          contract.clientId,
          `Milestone "${ms.title}" on ${contract.contractNumber} refunded (DEMO / SIMULATED).`,
          `refund-${ms.id}-${Date.now()}`,
        );
      });
    }
    return request<Contract>(`/api/milestones/${encodeURIComponent(milestoneId)}/refund`, {
      method: 'POST',
    });
  },

  async listMyPayments(): Promise<LedgerEntry[]> {
    if (USE_MOCK) {
      await delay(150);
      const user = requireMockUser();
      const contracts = (await getMockContracts()).filter(
        (c) => user.role === 'ADMIN' || c.freelancerId === user.id || c.clientId === user.id,
      );
      const allowedIds = new Set(contracts.map((c) => c.id));
      return (await getMockLedger()).filter((e) => allowedIds.has(e.contractId));
    }
    return request<LedgerEntry[]>('/api/payments/me');
  },

  async listNotifications(): Promise<NotificationItem[]> {
    if (USE_MOCK) {
      await delay(120);
      const user = requireMockUser();
      const all = await getMockNotifs();
      return all.filter((n) => n.userId === user.id);
    }
    return request<NotificationItem[]>('/api/notifications');
  },

  async markNotificationRead(id: string): Promise<NotificationItem> {
    if (USE_MOCK) {
      await delay(100);
      const user = requireMockUser();
      const all = await getMockNotifs();
      const target = all.find((n) => n.id === id);
      if (!target) throw new ApiClientError(404, { code: 'NOT_FOUND', message: 'Not found.' });
      if (target.userId !== user.id) {
        throw new ApiClientError(403, { code: 'FORBIDDEN', message: 'Forbidden.' });
      }
      target.readAt = new Date().toISOString();
      saveMockNotifs(all);
      return target;
    }
    return request<NotificationItem>(`/api/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
    });
  },

  async verifyDocument(verificationId: string): Promise<VerifyRecord> {
    if (USE_MOCK) {
      await delay(160);
      const contracts = await getMockContracts();
      const found = contracts.find(
        (c) => c.document?.verificationId.toLowerCase() === verificationId.trim().toLowerCase(),
      );
      if (!found?.document) {
        return { verificationId, recordFound: false };
      }
      // Privacy rule: NEVER return name, mobile, email, or money amount
      return {
        verificationId: found.document.verificationId,
        recordFound: true,
        contractNumber: found.contractNumber,
        contractStatus: found.status,
        version: found.document.version,
        contentHash: found.document.contentHash,
        fileHash: found.document.fileHash,
        issuedAt: found.document.createdAt,
      };
    }
    try {
      return await request<VerifyRecord>(`/api/verify/${encodeURIComponent(verificationId)}`);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 404) {
        return { verificationId, recordFound: false };
      }
      throw err;
    }
  },

  async adminOverviewCounts(): Promise<AdminOverviewResponse> {
    if (USE_MOCK) {
      await delay(120);
      const user = requireMockUser();
      if (user.role !== 'ADMIN') {
        throw new ApiClientError(403, { code: 'FORBIDDEN', message: 'Admin only.' });
      }
      const contracts = await getMockContracts();
      const ledger = await getMockLedger();
      const auditLogs = await getMockAudit();
      const now = Date.now();
      const overdueMilestones = contracts.reduce(
        (sum, c) =>
          sum +
          (c.milestones ?? []).filter(
            (m) =>
              m.status === 'SUBMITTED' &&
              m.reviewDueAt &&
              new Date(m.reviewDueAt).getTime() < now,
          ).length,
        0,
      );
      return {
        demoMode: DEMO_MODE,
        counts: {
          totalUsers: (await getAllMockAccounts()).length,
          totalContracts: contracts.length,
          activeContracts: contracts.filter((c) => c.status === 'ACTIVE').length,
          completedContracts: contracts.filter((c) => c.status === 'COMPLETED').length,
          overdueMilestones,
          totalTransactions: ledger.length,
          totalAuditLogs: auditLogs.length,
        },
      };
    }
    return request<AdminOverviewResponse>('/api/admin/overview');
  },

  async adminTransactions(): Promise<LedgerEntry[]> {
    if (USE_MOCK) {
      await delay(100);
      const user = requireMockUser();
      if (user.role !== 'ADMIN') {
        throw new ApiClientError(403, { code: 'FORBIDDEN', message: 'Admin only.' });
      }
      return getMockLedger();
    }
    const res = await request<AdminTransactionsResponse>('/api/admin/transactions');
    return res.transactions;
  },

  async adminAuditLogs(): Promise<AuditLogEntry[]> {
    if (USE_MOCK) {
      await delay(100);
      const user = requireMockUser();
      if (user.role !== 'ADMIN') {
        throw new ApiClientError(403, { code: 'FORBIDDEN', message: 'Admin only.' });
      }
      return getMockAudit();
    }
    const res = await request<AdminAuditLogsResponse>('/api/admin/audit-logs');
    return res.auditLogs;
  },

  async adminServicesHealth(): Promise<ServiceHealth[]> {
    if (USE_MOCK) {
      await delay(100);
      const user = requireMockUser();
      if (user.role !== 'ADMIN') {
        throw new ApiClientError(403, { code: 'FORBIDDEN', message: 'Admin only.' });
      }
      const { INITIAL_MOCK_SERVICES } = await loadMockData();
      return INITIAL_MOCK_SERVICES.map((s) => ({
        ...s,
        checkedAt: new Date().toISOString(),
      }));
    }
    const res = await request<AdminServicesHealthResponse>('/api/admin/services-health');
    if (Array.isArray(res.services)) return res.services;
    const now = new Date().toISOString();
    const toService = (
      name: string,
      val: string | ServiceHealth | undefined,
      port?: string,
    ): ServiceHealth => {
      if (val && typeof val === 'object' && 'status' in val) {
        return { ...val, name: val.name || name, port: val.port || port };
      }
      const raw = typeof val === 'string' ? val.toUpperCase() : 'OFFLINE';
      const status: ServiceHealth['status'] =
        raw === 'OK' || raw === 'UP' || raw === 'ONLINE'
          ? 'ONLINE'
          : raw === 'DEGRADED'
            ? 'DEGRADED'
            : 'OFFLINE';
      return { name, status, port, checkedAt: now };
    };
    return [
      toService('backend', res.backend, '4000'),
      toService('database', res.database, '5432'),
      toService('pdf-service', res.pdfService, '4001'),
      toService('reminder-service', res.reminderService, '4002'),
    ];
  },

  async adminOverview(): Promise<AdminOverview> {
    const [overview, transactions, auditLogs, services] = await Promise.all([
      api.adminOverviewCounts(),
      api.adminTransactions(),
      api.adminAuditLogs(),
      api.adminServicesHealth(),
    ]);
    return {
      totalUsers: overview.counts.totalUsers,
      totalContracts: overview.counts.totalContracts,
      totalVolume: sumAmounts(transactions.filter((e) => e.type === 'FUND').map((e) => e.amount)),
      releasedVolume: sumAmounts(
        transactions.filter((e) => e.type === 'RELEASE').map((e) => e.amount),
      ),
      transactions,
      auditLogs,
      services,
    };
  },

  async adminUsers(): Promise<User[]> {
    if (USE_MOCK) {
      await delay(120);
      const user = requireMockUser();
      if (user.role !== 'ADMIN') {
        throw new ApiClientError(403, { code: 'FORBIDDEN', message: 'Admin only.' });
      }
      return (await getAllMockAccounts()).map((a) => a.user);
    }
    return request<User[]>('/api/admin/users');
  },

  async adminUpdateUserStatus(id: string, isActive: boolean): Promise<User> {
    if (USE_MOCK) {
      await delay(180);
      const actor = requireMockUser();
      if (actor.role !== 'ADMIN') {
        throw new ApiClientError(403, { code: 'FORBIDDEN', message: 'Admin only.' });
      }
      if (DEMO_MODE) {
        throw new ApiClientError(403, {
          code: 'FORBIDDEN',
          message: 'Destructive admin actions are disabled in DEMO MODE.',
        });
      }
      if (actor.id === id && !isActive) {
        throw new ApiClientError(409, {
          code: 'INVALID_STATE',
          message: 'Admin cannot deactivate their own account.',
        });
      }
      const match = (await getAllMockAccounts()).find((a) => a.user.id === id);
      if (!match) {
        throw new ApiClientError(404, { code: 'NOT_FOUND', message: 'User not found.' });
      }
      saveMockUserStatusOverride(id, isActive);
      const updated: User = { ...match.user, isActive };
      await appendMockAudit(
        actor.id,
        isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
        'User',
        id,
        `${updated.email} -> ${isActive ? 'ACTIVE' : 'INACTIVE'}`,
      );
      return updated;
    }
    return request<User>(`/api/admin/users/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    });
  },

  async adminContracts(): Promise<Contract[]> {
    if (USE_MOCK) {
      await delay(120);
      const user = requireMockUser();
      if (user.role !== 'ADMIN') {
        throw new ApiClientError(403, { code: 'FORBIDDEN', message: 'Admin only.' });
      }
      return await getMockContracts();
    }
    return request<Contract[]>('/api/admin/contracts');
  },

  async adminRunRemindersNow(): Promise<{ remindersCreated: number }> {
    if (USE_MOCK) {
      await delay(240);
      const user = requireMockUser();
      if (user.role !== 'ADMIN') {
        throw new ApiClientError(403, { code: 'FORBIDDEN', message: 'Admin only.' });
      }
      const contracts = await getMockContracts();
      const now = Date.now();
      let remindersCreated = 0;

      for (const contract of contracts) {
        for (const ms of contract.milestones ?? []) {
          if (
            ms.status === 'SUBMITTED' &&
            ms.reviewDueAt &&
            new Date(ms.reviewDueAt).getTime() < now
          ) {
            const added = await appendMockNotif(
              contract.clientId,
              `Reminder: 7-day review overdue for ${contract.contractNumber} · ${ms.title}. Please review (no auto-release).`,
              `rem-${ms.id}-7d`,
            );
            if (added) remindersCreated += 1;
          }
        }
      }

      await appendMockAudit(
        user.id,
        'REMINDER_JOB_RUN',
        'Service',
        'reminder-service',
        `Manual trigger · ${remindersCreated} new overdue reminder(s) created`,
      );
      return { remindersCreated };
    }
    return request<{ remindersCreated: number }>('/api/admin/reminders/run-now', {
      method: 'POST',
    });
  },
};
