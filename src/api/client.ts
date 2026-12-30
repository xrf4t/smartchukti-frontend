import type {
  AdminOverview,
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
  UpdateContractRequest,
  User,
  VerifyRecord,
} from './types';
import {
  DEMO_ACCOUNTS,
  INITIAL_MOCK_AUDIT_LOGS,
  INITIAL_MOCK_CONTRACTS,
  INITIAL_MOCK_LEDGER,
  INITIAL_MOCK_NOTIFICATIONS,
  INITIAL_MOCK_SERVICES,
  type MockAccount,
} from './mockData';
import { sumAmounts, toPaisa } from '../utils/money';

const TOKEN_KEY = 'smartchukti_token';
const USER_KEY = 'smartchukti_user';
const MOCK_USERS_KEY = 'smartchukti_mock_users';
const MOCK_CONTRACTS_KEY = 'smartchukti_mock_contracts';
const MOCK_LEDGER_KEY = 'smartchukti_mock_ledger';
const MOCK_NOTIFS_KEY = 'smartchukti_mock_notifs';
const MOCK_AUDIT_KEY = 'smartchukti_mock_audit';

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB (Vercel Function limit)
const ALLOWED_UPLOAD_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];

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

export function getStoredToken(): string | null {
  return window.sessionStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): User | null {
  const raw = window.sessionStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function saveSession(token: string, user: User): void {
  window.sessionStorage.setItem(TOKEN_KEY, token);
  window.sessionStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession(): void {
  window.sessionStorage.removeItem(TOKEN_KEY);
  window.sessionStorage.removeItem(USER_KEY);
}

function getAllMockAccounts(): MockAccount[] {
  const raw = window.sessionStorage.getItem(MOCK_USERS_KEY);
  let custom: MockAccount[] = [];
  if (raw) {
    try {
      custom = JSON.parse(raw) as MockAccount[];
    } catch {
      custom = [];
    }
  }
  return [...DEMO_ACCOUNTS, ...custom];
}

function saveCustomMockAccount(account: MockAccount): void {
  const raw = window.sessionStorage.getItem(MOCK_USERS_KEY);
  let custom: MockAccount[] = [];
  if (raw) {
    try {
      custom = JSON.parse(raw) as MockAccount[];
    } catch {
      custom = [];
    }
  }
  custom.push(account);
  window.sessionStorage.setItem(MOCK_USERS_KEY, JSON.stringify(custom));
}

function getMockContracts(): Contract[] {
  const raw = window.sessionStorage.getItem(MOCK_CONTRACTS_KEY);
  if (!raw) return structuredClone(INITIAL_MOCK_CONTRACTS);
  try {
    return JSON.parse(raw) as Contract[];
  } catch {
    return structuredClone(INITIAL_MOCK_CONTRACTS);
  }
}

function saveMockContracts(list: Contract[]): void {
  window.sessionStorage.setItem(MOCK_CONTRACTS_KEY, JSON.stringify(list));
}

function getMockLedger(): LedgerEntry[] {
  const raw = window.sessionStorage.getItem(MOCK_LEDGER_KEY);
  if (!raw) return structuredClone(INITIAL_MOCK_LEDGER);
  try {
    return JSON.parse(raw) as LedgerEntry[];
  } catch {
    return structuredClone(INITIAL_MOCK_LEDGER);
  }
}

function saveMockLedger(list: LedgerEntry[]): void {
  window.sessionStorage.setItem(MOCK_LEDGER_KEY, JSON.stringify(list));
}

function getMockNotifs(): NotificationItem[] {
  const raw = window.sessionStorage.getItem(MOCK_NOTIFS_KEY);
  if (!raw) return structuredClone(INITIAL_MOCK_NOTIFICATIONS);
  try {
    return JSON.parse(raw) as NotificationItem[];
  } catch {
    return structuredClone(INITIAL_MOCK_NOTIFICATIONS);
  }
}

function saveMockNotifs(list: NotificationItem[]): void {
  window.sessionStorage.setItem(MOCK_NOTIFS_KEY, JSON.stringify(list));
}

function getMockAudit(): AuditLogEntry[] {
  const raw = window.sessionStorage.getItem(MOCK_AUDIT_KEY);
  if (!raw) return structuredClone(INITIAL_MOCK_AUDIT_LOGS);
  try {
    return JSON.parse(raw) as AuditLogEntry[];
  } catch {
    return structuredClone(INITIAL_MOCK_AUDIT_LOGS);
  }
}

function saveMockAudit(list: AuditLogEntry[]): void {
  window.sessionStorage.setItem(MOCK_AUDIT_KEY, JSON.stringify(list));
}

function appendMockAudit(
  actorId: string | null,
  action: string,
  entityType: string,
  entityId: string,
  meta: string,
): void {
  const list = getMockAudit();
  list.unshift({
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actorId,
    action,
    entityType,
    entityId,
    meta,
    createdAt: new Date().toISOString(),
  });
  saveMockAudit(list);
}

function appendMockNotif(userId: string, message: string, dedupKey: string): boolean {
  const list = getMockNotifs();
  if (list.some((n) => n.dedupKey === dedupKey)) return false;
  list.unshift({
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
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
  return user;
}

function makeMockToken(userId: string): string {
  return `demo-jwt-${userId}-${Date.now()}`;
}

function delay(ms = 180): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function handleUnauthorized(): void {
  clearSession();
  if (window.location.pathname !== '/login') {
    window.location.assign('/login');
  }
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
      json && !json.success
        ? json.error
        : { code: 'UNKNOWN_ERROR', message: `Request failed (${res.status})` };
    throw new ApiClientError(res.status, errBody);
  }

  return json.data;
}

function mutateContractByMilestone(
  milestoneId: string,
  fn: (contract: Contract, milestoneIndex: number, actor: User, ledger: LedgerEntry[]) => void,
): Contract {
  const actor = requireMockUser();
  const contracts = getMockContracts();
  const ledger = getMockLedger();
  const contract = contracts.find((c) => c.milestones?.some((m) => m.id === milestoneId));
  if (!contract || !contract.milestones) {
    throw new ApiClientError(404, { code: 'NOT_FOUND', message: 'Milestone not found.' });
  }
  const idx = contract.milestones.findIndex((m) => m.id === milestoneId);
  fn(contract, idx, actor, ledger);
  saveMockContracts(contracts);
  saveMockLedger(ledger);
  return contract;
}

export const api = {
  async login(payload: LoginRequest): Promise<AuthPayload> {
    if (USE_MOCK) {
      await delay();
      const email = payload.email.trim().toLowerCase();
      if (!email || !payload.password) {
        throw new ApiClientError(400, {
          code: 'VALIDATION_ERROR',
          message: 'Email and password are required.',
          fields: {
            ...(!email ? { email: 'Required' } : {}),
            ...(!payload.password ? { password: 'Required' } : {}),
          },
        });
      }
      const match = getAllMockAccounts().find(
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
      if (!payload.name.trim()) fields.name = 'Name is required';
      if (!payload.email.trim()) fields.email = 'Email is required';
      if (!payload.mobile.trim()) fields.mobile = 'Mobile number is required';
      if (payload.password.length < 6) fields.password = 'Minimum 6 characters';
      if (Object.keys(fields).length > 0) {
        throw new ApiClientError(400, {
          code: 'VALIDATION_ERROR',
          message: 'Please fix the highlighted fields.',
          fields,
        });
      }
      const email = payload.email.trim().toLowerCase();
      const mobile = payload.mobile.trim();
      const existing = getAllMockAccounts().find(
        (a) => a.user.email.toLowerCase() === email || a.user.mobile === mobile,
      );
      if (existing) {
        throw new ApiClientError(409, {
          code: 'VALIDATION_ERROR',
          message: 'An account with this email or mobile already exists.',
        });
      }
      const newUser: User = {
        id: `usr-${Date.now()}`,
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
    if (USE_MOCK) {
      await delay(150);
      requireMockUser();
      const found = getAllMockAccounts().find(
        (a) => a.user.email.toLowerCase() === email.trim().toLowerCase(),
      );
      if (!found) {
        throw new ApiClientError(404, { code: 'NOT_FOUND', message: 'User not found.' });
      }
      return found.user;
    }
    return request<User>(`/api/users/lookup?email=${encodeURIComponent(email.trim())}`);
  },

  async listContracts(): Promise<Contract[]> {
    if (USE_MOCK) {
      await delay(150);
      const user = requireMockUser();
      const contracts = getMockContracts();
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
      const found = getMockContracts().find((c) => c.id === id);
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
    return request<Contract>(`/api/contracts/${id}`);
  },

  async createContract(payload: CreateContractRequest): Promise<Contract> {
    if (USE_MOCK) {
      await delay(200);
      const user = requireMockUser();
      if (user.role !== 'FREELANCER') {
        throw new ApiClientError(403, { code: 'FORBIDDEN', message: 'Only freelancers can create contracts.' });
      }
      const clientAccount = getAllMockAccounts().find(
        (a) => a.user.email.toLowerCase() === payload.clientEmail.trim().toLowerCase(),
      );
      if (!clientAccount) {
        throw new ApiClientError(404, { code: 'NOT_FOUND', message: 'Client email not found.' });
      }
      if (payload.milestones.length === 0) {
        throw new ApiClientError(400, {
          code: 'VALIDATION_ERROR',
          message: 'Add at least one milestone.',
        });
      }
      const total = sumAmounts(payload.milestones.map((m) => m.amount));
      if (toPaisa(total) <= 0n) {
        throw new ApiClientError(400, {
          code: 'VALIDATION_ERROR',
          message: 'Total contract value must be greater than zero.',
        });
      }
      const contracts = getMockContracts();
      const id = `cnt-${Date.now()}`;
      const seqNum = 103 + contracts.length;
      const created: Contract = {
        id,
        contractNumber: `SC-2026-${seqNum}`,
        freelancerId: user.id,
        clientId: clientAccount.user.id,
        freelancerName: user.name,
        clientName: clientAccount.user.name,
        clientEmail: clientAccount.user.email,
        terms: payload.terms.trim(),
        price: total,
        revisionLimit: Math.max(0, payload.revisionLimit),
        status: 'DRAFT',
        version: 1,
        createdAt: new Date().toISOString(),
        signatures: [],
        document: null,
        milestones: payload.milestones.map((m, idx) => ({
          id: `ms-${Date.now()}-${idx + 1}`,
          contractId: id,
          seq: idx + 1,
          title: m.title.trim(),
          amount: sumAmounts([m.amount]),
          status: 'PENDING',
          revisionsUsed: 0,
          dueAt: m.dueAt || null,
          submissions: [],
        })),
      };
      contracts.unshift(created);
      saveMockContracts(contracts);
      appendMockAudit(
        user.id,
        'CONTRACT_CREATED',
        'Contract',
        created.id,
        `${created.contractNumber} · ${created.price} BDT`,
      );
      appendMockNotif(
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
      const contracts = getMockContracts();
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
      contract.terms = payload.terms.trim();
      contract.revisionLimit = Math.max(0, payload.revisionLimit);
      saveMockContracts(contracts);
      appendMockAudit(
        user.id,
        'CONTRACT_UPDATED',
        'Contract',
        contract.id,
        `${contract.contractNumber} · Draft terms updated`,
      );
      appendMockNotif(
        contract.clientId,
        `Draft contract ${contract.contractNumber} was updated.`,
        `contract-updated-${contract.id}-${Date.now()}`,
      );
      return contract;
    }
    return request<Contract>(`/api/contracts/${id}`, {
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
    const token = getStoredToken();
    const res = await fetch(`${API_BASE}/api/contracts/${id}/pdf/download`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (res.status === 401) {
      handleUnauthorized();
      throw new ApiClientError(401, { code: 'UNAUTHORIZED', message: 'Session expired.' });
    }
    if (!res.ok) {
      throw new ApiClientError(res.status, {
        code: 'UNKNOWN_ERROR',
        message: `Download failed (${res.status})`,
      });
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `contract-${id}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  },

  async downloadSubmissionFile(submissionId: string, fileName?: string | null): Promise<void> {
    if (USE_MOCK) {
      throw new ApiClientError(409, {
        code: 'INVALID_STATE',
        message: 'Proof file download is unavailable in mock mode (connect live backend).',
      });
    }
    const token = getStoredToken();
    const res = await fetch(`${API_BASE}/api/submissions/${submissionId}/file`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (res.status === 401) {
      handleUnauthorized();
      throw new ApiClientError(401, { code: 'UNAUTHORIZED', message: 'Session expired.' });
    }
    if (!res.ok) {
      throw new ApiClientError(res.status, {
        code: 'UNKNOWN_ERROR',
        message: `Download failed (${res.status})`,
      });
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName || `submission-${submissionId}`;
    a.click();
    URL.revokeObjectURL(url);
  },

  async transitionContract(
    id: string,
    action: 'send' | 'view' | 'accept' | 'cancel',
  ): Promise<Contract> {
    if (USE_MOCK) {
      await delay(160);
      const user = requireMockUser();
      const contracts = getMockContracts();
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
        if (contract.status === 'SENT') contract.status = 'VIEWED';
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
      const notifyUserId = user.id === contract.freelancerId ? contract.clientId : contract.freelancerId;
      appendMockAudit(
        user.id,
        `CONTRACT_${action.toUpperCase()}`,
        'Contract',
        contract.id,
        `${contract.contractNumber} -> ${contract.status}`,
      );
      appendMockNotif(
        notifyUserId,
        `${contract.contractNumber} status updated to ${contract.status}.`,
        `contract-${action}-${contract.id}-${Date.now()}`,
      );
      return contract;
    }
    return request<Contract>(`/api/contracts/${id}/${action}`, { method: 'POST' });
  },

  async signContract(id: string, signatureText: string): Promise<Contract> {
    if (USE_MOCK) {
      await delay(180);
      const user = requireMockUser();
      const contracts = getMockContracts();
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
        throw new ApiClientError(409, { code: 'INVALID_STATE', message: 'Contract must be accepted before signing.' });
      }
      const sigs = contract.signatures ?? [];
      if (sigs.some((s) => s.userId === user.id)) {
        throw new ApiClientError(409, {
          code: 'INVALID_STATE',
          message: 'You have already signed this contract.',
        });
      }
      sigs.push({
        id: `sig-${Date.now()}`,
        contractId: contract.id,
        userId: user.id,
        signerName: user.name,
        signerRole: user.role,
        contentHash: `sha256-${contract.contractNumber}-v${contract.version}`,
        signedAt: new Date().toISOString(),
        data: signatureText.trim() || user.name,
      });
      contract.signatures = sigs;
      const hasFreelancer = sigs.some((s) => s.userId === contract.freelancerId);
      const hasClient = sigs.some((s) => s.userId === contract.clientId);
      if (hasFreelancer && hasClient) {
        contract.status = 'SIGNED';
      }
      saveMockContracts(contracts);
      const counterpartyId = user.id === contract.freelancerId ? contract.clientId : contract.freelancerId;
      appendMockAudit(
        user.id,
        contract.status === 'SIGNED' ? 'CONTRACT_SIGNED' : 'CONTRACT_PARTIAL_SIGN',
        'Contract',
        contract.id,
        `${contract.contractNumber} · Signed by ${user.name}`,
      );
      appendMockNotif(
        counterpartyId,
        contract.status === 'SIGNED'
          ? `${contract.contractNumber} is now SIGNED by both parties.`
          : `${user.name} signed ${contract.contractNumber}. Your signature is pending.`,
        `sign-${contract.id}-${user.id}`,
      );
      return contract;
    }
    return request<Contract>(`/api/contracts/${id}/sign`, {
      method: 'POST',
      body: JSON.stringify({ data: signatureText }),
    });
  },

  async generatePdf(id: string): Promise<DocumentMeta> {
    if (USE_MOCK) {
      await delay(260);
      const user = requireMockUser();
      const contracts = getMockContracts();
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
      const doc: DocumentMeta = {
        id: `doc-${Date.now()}`,
        contractId: contract.id,
        version: contract.version,
        verificationId: `${contract.contractNumber.toLowerCase()}-verify`,
        contentHash: `sha256-${contract.contractNumber}-v${contract.version}`,
        fileHash: null, // Demo record — real SHA-256 comes from pdf-service
        createdAt: new Date().toISOString(),
      };
      contract.document = doc;
      saveMockContracts(contracts);
      appendMockAudit(
        user.id,
        'PDF_GENERATED',
        'Document',
        doc.id,
        `${contract.contractNumber} · Demo verification ID ${doc.verificationId}`,
      );
      const targetId = user.id === contract.freelancerId ? contract.clientId : contract.freelancerId;
      appendMockNotif(
        targetId,
        `Demo PDF record generated for ${contract.contractNumber}.`,
        `pdf-${doc.id}`,
      );
      return doc;
    }
    return request<DocumentMeta>(`/api/contracts/${id}/pdf`, { method: 'POST' });
  },

  async fundMilestone(milestoneId: string, payload: FundMilestoneRequest): Promise<Contract> {
    if (USE_MOCK) {
      await delay(220);
      const normalizedTrx = payload.trxId.trim().toUpperCase();
      if (!normalizedTrx) {
        throw new ApiClientError(400, {
          code: 'VALIDATION_ERROR',
          message: 'Transaction ID is required.',
          fields: { trxId: 'Required' },
        });
      }
      return mutateContractByMilestone(milestoneId, (contract, idx, actor, ledger) => {
        if (actor.role !== 'CLIENT' || contract.clientId !== actor.id) {
          throw new ApiClientError(403, {
            code: 'FORBIDDEN',
            message: 'Only the contract client can fund.',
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
          throw new ApiClientError(409, { code: 'INVALID_STATE', message: 'Milestone is not pending.' });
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
          id: `led-${Date.now()}`,
          contractId: contract.id,
          contractNumber: contract.contractNumber,
          milestoneId: ms.id,
          milestoneTitle: ms.title,
          actorId: actor.id,
          type: 'FUND',
          amount: ms.amount,
          method: payload.method,
          trxId: normalizedTrx,
          idempotencyKey: payload.idempotencyKey,
          createdAt: new Date().toISOString(),
        });
        appendMockAudit(
          actor.id,
          'MILESTONE_FUNDED',
          'Milestone',
          ms.id,
          `${contract.contractNumber} · ${ms.title} · ${ms.amount} BDT (${payload.method}/${normalizedTrx})`,
        );
        appendMockNotif(
          contract.freelancerId,
          `Milestone "${ms.title}" on ${contract.contractNumber} funded (DEMO / SIMULATED).`,
          `fund-${ms.id}-${Date.now()}`,
        );
      });
    }
    return request<Contract>(`/api/milestones/${milestoneId}/fund`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async submitProof(milestoneId: string, payload: ProofSubmissionRequest): Promise<Contract> {
    if (USE_MOCK) {
      await delay(220);
      if (payload.file) {
        if (payload.file.size > MAX_UPLOAD_BYTES) {
          throw new ApiClientError(413, { code: 'FILE_TOO_LARGE', message: 'Max file size is 4 MB.' });
        }
        if (!ALLOWED_UPLOAD_TYPES.includes(payload.file.type)) {
          throw new ApiClientError(400, {
            code: 'VALIDATION_ERROR',
            message: 'Only JPG, PNG, and PDF files are allowed.',
          });
        }
      }
      return mutateContractByMilestone(milestoneId, (contract, idx, actor) => {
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
          throw new ApiClientError(409, { code: 'INVALID_STATE', message: 'Invalid state for proof submission.' });
        }
        const subs = ms.submissions ?? [];
        subs.unshift({
          id: `sub-${Date.now()}`,
          milestoneId: ms.id,
          number: subs.length + 1,
          note: payload.note.trim(),
          link: payload.link?.trim() || null,
          fileName: payload.file?.name || null,
          createdAt: new Date().toISOString(),
        });
        ms.submissions = subs;
        ms.status = 'SUBMITTED';
        ms.reviewDueAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
        appendMockAudit(
          actor.id,
          'PROOF_SUBMITTED',
          'Milestone',
          ms.id,
          `${contract.contractNumber} · ${ms.title} · Submission #${subs.length}`,
        );
        appendMockNotif(
          contract.clientId,
          `Proof submitted for "${ms.title}" on ${contract.contractNumber}. 7-day review window started.`,
          `proof-${ms.id}-${subs.length}-${Date.now()}`,
        );
      });
    }
    const form = new FormData();
    form.append('note', payload.note);
    if (payload.link) form.append('link', payload.link);
    if (payload.file) form.append('file', payload.file);
    return request<Contract>(`/api/milestones/${milestoneId}/proof`, {
      method: 'POST',
      body: form,
    });
  },

  async approveMilestone(milestoneId: string): Promise<Contract> {
    if (USE_MOCK) {
      await delay(200);
      return mutateContractByMilestone(milestoneId, (contract, idx, actor, ledger) => {
        if (actor.role !== 'CLIENT' || contract.clientId !== actor.id) {
          throw new ApiClientError(403, {
            code: 'FORBIDDEN',
            message: 'Only the contract client can approve.',
          });
        }
        const ms = contract.milestones![idx];
        if (ms.status !== 'SUBMITTED') {
          throw new ApiClientError(409, { code: 'INVALID_STATE', message: 'Milestone is not submitted.' });
        }
        ms.status = 'RELEASED';
        if (ms.submissions?.[0]) {
          ms.submissions[0].decision = 'APPROVED';
          ms.submissions[0].decidedAt = new Date().toISOString();
        }
        ledger.unshift({
          id: `led-${Date.now()}`,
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
        appendMockAudit(
          actor.id,
          allReleased ? 'CONTRACT_COMPLETED' : 'MILESTONE_RELEASED',
          'Milestone',
          ms.id,
          `${contract.contractNumber} · ${ms.title} · ${ms.amount} BDT (DEMO)`,
        );
        appendMockNotif(
          contract.freelancerId,
          `Milestone "${ms.title}" on ${contract.contractNumber} approved & released (DEMO / SIMULATED).`,
          `approve-${ms.id}-${Date.now()}`,
        );
      });
    }
    return request<Contract>(`/api/milestones/${milestoneId}/approve`, { method: 'POST' });
  },

  async requestRevision(milestoneId: string, note: string): Promise<Contract> {
    if (USE_MOCK) {
      await delay(200);
      return mutateContractByMilestone(milestoneId, (contract, idx, actor) => {
        if (actor.role !== 'CLIENT' || contract.clientId !== actor.id) {
          throw new ApiClientError(403, {
            code: 'FORBIDDEN',
            message: 'Only the contract client can request revision.',
          });
        }
        const ms = contract.milestones![idx];
        if (ms.status !== 'SUBMITTED') {
          throw new ApiClientError(409, { code: 'INVALID_STATE', message: 'Milestone is not submitted.' });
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
          ms.submissions[0].note = `${ms.submissions[0].note} [Revision note: ${note.trim()}]`;
        }
        appendMockAudit(
          actor.id,
          'MILESTONE_REVISION_REQUESTED',
          'Milestone',
          ms.id,
          `${contract.contractNumber} · ${ms.title} · Revision ${ms.revisionsUsed}/${contract.revisionLimit}`,
        );
        appendMockNotif(
          contract.freelancerId,
          `Revision requested on ${contract.contractNumber} · ${ms.title} (${ms.revisionsUsed}/${contract.revisionLimit}).`,
          `rev-${ms.id}-${ms.revisionsUsed}-${Date.now()}`,
        );
      });
    }
    return request<Contract>(`/api/milestones/${milestoneId}/revision`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    });
  },

  async refundMilestone(milestoneId: string): Promise<Contract> {
    if (USE_MOCK) {
      await delay(200);
      return mutateContractByMilestone(milestoneId, (contract, idx, actor, ledger) => {
        if (actor.role !== 'FREELANCER' || contract.freelancerId !== actor.id) {
          throw new ApiClientError(403, {
            code: 'FORBIDDEN',
            message: 'Only the contract freelancer can refund.',
          });
        }
        const ms = contract.milestones![idx];
        if (ms.status !== 'FUNDED') {
          throw new ApiClientError(409, { code: 'INVALID_STATE', message: 'Only funded milestones can be refunded.' });
        }
        ms.status = 'REFUNDED';
        ledger.unshift({
          id: `led-${Date.now()}`,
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
        appendMockAudit(
          actor.id,
          'MILESTONE_REFUNDED',
          'Milestone',
          ms.id,
          `${contract.contractNumber} · ${ms.title} · ${ms.amount} BDT (DEMO)`,
        );
        appendMockNotif(
          contract.clientId,
          `Milestone "${ms.title}" on ${contract.contractNumber} refunded (DEMO / SIMULATED).`,
          `refund-${ms.id}-${Date.now()}`,
        );
      });
    }
    return request<Contract>(`/api/milestones/${milestoneId}/refund`, { method: 'POST' });
  },

  async listMyPayments(): Promise<LedgerEntry[]> {
    if (USE_MOCK) {
      await delay(150);
      const user = requireMockUser();
      const contracts = getMockContracts().filter(
        (c) => user.role === 'ADMIN' || c.freelancerId === user.id || c.clientId === user.id,
      );
      const allowedIds = new Set(contracts.map((c) => c.id));
      return getMockLedger().filter((e) => allowedIds.has(e.contractId));
    }
    return request<LedgerEntry[]>('/api/payments/me');
  },

  async listNotifications(): Promise<NotificationItem[]> {
    if (USE_MOCK) {
      await delay(120);
      const user = requireMockUser();
      const all = getMockNotifs();
      if (user.role === 'ADMIN') return all;
      return all.filter((n) => n.userId === user.id);
    }
    return request<NotificationItem[]>('/api/notifications');
  },

  async markNotificationRead(id: string): Promise<NotificationItem> {
    if (USE_MOCK) {
      await delay(100);
      const user = requireMockUser();
      const all = getMockNotifs();
      const target = all.find((n) => n.id === id);
      if (!target) throw new ApiClientError(404, { code: 'NOT_FOUND', message: 'Not found.' });
      if (user.role !== 'ADMIN' && target.userId !== user.id) {
        throw new ApiClientError(403, { code: 'FORBIDDEN', message: 'Forbidden.' });
      }
      target.readAt = new Date().toISOString();
      saveMockNotifs(all);
      return target;
    }
    return request<NotificationItem>(`/api/notifications/${id}/read`, { method: 'PATCH' });
  },

  async verifyDocument(verificationId: string): Promise<VerifyRecord> {
    if (USE_MOCK) {
      await delay(160);
      const contracts = getMockContracts();
      const found = contracts.find(
        (c) => c.document?.verificationId.toLowerCase() === verificationId.trim().toLowerCase(),
      );
      if (!found?.document) {
        return { verificationId, found: false };
      }
      // Privacy rule: NEVER return name, mobile, or money amount
      return {
        verificationId: found.document.verificationId,
        found: true,
        version: found.document.version,
        fileHash: found.document.fileHash,
        issuedAt: found.document.createdAt,
      };
    }
    return request<VerifyRecord>(`/api/verify/${encodeURIComponent(verificationId)}`);
  },

  async adminOverview(): Promise<AdminOverview> {
    if (USE_MOCK) {
      await delay(150);
      const user = requireMockUser();
      if (user.role !== 'ADMIN') {
        throw new ApiClientError(403, { code: 'FORBIDDEN', message: 'Admin only.' });
      }
      const contracts = getMockContracts();
      const ledger = getMockLedger();
      return {
        totalUsers: getAllMockAccounts().length,
        totalContracts: contracts.length,
        totalVolume: sumAmounts(contracts.map((c) => c.price)),
        releasedVolume: sumAmounts(
          ledger.filter((e) => e.type === 'RELEASE').map((e) => e.amount),
        ),
        transactions: ledger,
        auditLogs: getMockAudit(),
        services: INITIAL_MOCK_SERVICES.map((s) => ({
          ...s,
          checkedAt: new Date().toISOString(),
        })),
      };
    }
    return request<AdminOverview>('/api/admin/overview');
  },

  async adminUsers(): Promise<User[]> {
    if (USE_MOCK) {
      await delay(120);
      const user = requireMockUser();
      if (user.role !== 'ADMIN') {
        throw new ApiClientError(403, { code: 'FORBIDDEN', message: 'Admin only.' });
      }
      return getAllMockAccounts().map((a) => a.user);
    }
    return request<User[]>('/api/admin/users');
  },

  async adminContracts(): Promise<Contract[]> {
    if (USE_MOCK) {
      await delay(120);
      const user = requireMockUser();
      if (user.role !== 'ADMIN') {
        throw new ApiClientError(403, { code: 'FORBIDDEN', message: 'Admin only.' });
      }
      return getMockContracts();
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
      const contracts = getMockContracts();
      const now = Date.now();
      const dayKey = new Date(now).toISOString().slice(0, 10);
      let remindersCreated = 0;

      for (const contract of contracts) {
        for (const ms of contract.milestones ?? []) {
          if (
            ms.status === 'SUBMITTED' &&
            ms.reviewDueAt &&
            new Date(ms.reviewDueAt).getTime() < now
          ) {
            const added = appendMockNotif(
              contract.clientId,
              `Reminder: 7-day review overdue for ${contract.contractNumber} · ${ms.title}. Please review (no auto-release).`,
              `rem-${ms.id}-${dayKey}`,
            );
            if (added) remindersCreated += 1;
          }
        }
      }

      appendMockAudit(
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
