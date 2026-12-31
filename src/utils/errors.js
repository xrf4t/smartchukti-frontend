import { ApiClientError } from '../api/client';

/** @typedef {import('../i18n/en').TranslationDict} TranslationDict */

const GENERIC_MESSAGES = new Set([
  'Please fix the highlighted fields.',
  'Invalid state.',
  'Request failed',
  'Something went wrong.',
  'Forbidden',
  'Not found.',
]);

/**
 * @param {unknown} err
 * @param {TranslationDict} t
 * @returns {string}
 */
export function formatApiError(err, t) {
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

/**
 * @param {string} value
 * @param {TranslationDict} t
 * @returns {string}
 */
export function localizeFieldError(value, t) {
  return t.fieldErrors[value] || value;
}

/**
 * @param {string | undefined} role
 * @param {TranslationDict} t
 * @returns {string}
 */
export function localizeRole(role, t) {
  if (role === 'FREELANCER') return t.roleFreelancer;
  if (role === 'CLIENT') return t.roleClient;
  if (role === 'ADMIN') return t.roleAdmin;
  return role || '—';
}
