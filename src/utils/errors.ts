import { ApiClientError } from '../api/client';
import type { TranslationDict } from '../i18n/en';

const GENERIC_MESSAGES = new Set([
  'Please fix the highlighted fields.',
  'Invalid state.',
  'Request failed',
  'Something went wrong.',
  'Forbidden',
  'Not found.',
]);

export function formatApiError(err: unknown, t: TranslationDict): string {
  if (err instanceof ApiClientError) {
    const mapped = t.errCodes[err.code];
    const msg = err.message?.trim();
    if (!mapped) {
      return msg || t.errCodes.UNKNOWN_ERROR;
    }
    if (
      msg &&
      (err.code === 'VALIDATION_ERROR' || err.code === 'INVALID_STATE' || err.code === 'FORBIDDEN') &&
      !GENERIC_MESSAGES.has(msg) &&
      msg !== mapped &&
      (!err.fields || Object.keys(err.fields).length === 0)
    ) {
      return `${mapped} (${msg})`;
    }
    return mapped;
  }
  return t.errCodes.UNKNOWN_ERROR;
}

export function localizeFieldError(value: string, t: TranslationDict): string {
  return t.fieldErrors[value] || value;
}

export function localizeRole(role: string | undefined, t: TranslationDict): string {
  if (role === 'FREELANCER') return t.roleFreelancer;
  if (role === 'CLIENT') return t.roleClient;
  if (role === 'ADMIN') return t.roleAdmin;
  return role || '—';
}
