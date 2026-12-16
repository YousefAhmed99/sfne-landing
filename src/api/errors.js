/**
 * Normalizes backend/transport errors into a user-facing message.
 * Supports:
 * - our apiFetch envelope { status, message, errors, raw }
 * - axios-like errors { response: { status, data } }
 * - ProblemDetails { title, detail, errors }
 */
import { getErrorMessage as getMappedMessage } from './errorHandler';

function normalizeErrors(errors) {
  if (!errors) return [];
  if (Array.isArray(errors)) return errors.map(String).filter(Boolean);
  if (typeof errors === 'string') return [errors];
  if (typeof errors === 'object') {
    return Object.values(errors).flat().map(String).filter(Boolean);
  }
  return [];
}

function toEnvelope(err) {
  if (!err) return { status: 0, message: 'NetworkError', errors: ['Unexpected error'] };

  // Axios-like error
  if (err.response) {
    const status = err.response.status;
    const data = err.response.data ?? null;
    if (data && typeof data === 'object') {
      const errors = normalizeErrors(data.errors);
      const detail = !data.message && !data.errors && (data.detail || data.title)
        ? String(data.detail || data.title)
        : '';
      return {
        status,
        message: data.message || detail || (status === 401 ? 'User.InvalidJwtToken' : `Error ${status}`),
        errors: detail ? [detail, ...errors] : errors,
        raw: data,
      };
    }
    return { status, message: `Error ${status}`, errors: [], raw: data };
  }

  // Our apiFetch envelope / plain object
  if (typeof err === 'object' && ('status' in err || 'isSuccess' in err || 'message' in err || 'errors' in err)) {
    const errors = normalizeErrors(err.errors);
    const raw = err.raw && typeof err.raw === 'object' ? err.raw : null;
    const detail = raw && !err.message && !errors.length && (raw.detail || raw.title)
      ? String(raw.detail || raw.title)
      : '';
    return {
      status: err.status ?? 0,
      message: err.message || detail || (err.status === 0 ? 'NetworkError' : `Error ${err.status ?? ''}`),
      errors: detail ? [detail, ...errors] : errors,
      raw: raw || err,
    };
  }

  if (err instanceof Error) {
    const msg = /network|failed to fetch/i.test(err.message) ? 'NetworkError' : err.message;
    return { status: 0, message: msg, errors: [err.message] };
  }

  return { status: 0, message: 'NetworkError', errors: [String(err)] };
}

export function getErrorMessage(err, lang = (typeof document !== 'undefined' ? document.documentElement.lang : 'ar') || 'ar') {
  return getMappedMessage(toEnvelope(err), lang);
}

export { normalizeErrors, toEnvelope };
