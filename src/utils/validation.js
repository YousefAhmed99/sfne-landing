/**
 * Shared client-side validation helpers.
 *
 * These mirror the validation rules enforced by the SFNE backend
 * (ASP.NET Identity password policy + basic account field rules).
 * Keep them framework-agnostic so they can be reused by forms and tests.
 */

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const USERNAME_RE = /^[A-Za-z0-9_.-]{3,30}$/;
export const NAME_RE = /^[\p{L}\p{M}' -]{2,50}$/u;

export const PASSWORD_RULES = [
  { key: 'pwLength', test: (pw) => pw.length >= 8 },
  { key: 'pwUpper', test: (pw) => /[A-Z]/.test(pw) },
  { key: 'pwLower', test: (pw) => /[a-z]/.test(pw) },
  { key: 'pwNumber', test: (pw) => /[0-9]/.test(pw) },
  { key: 'pwSymbol', test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];

/** Returns a check map: { pwLength: true, pwUpper: false, ... } */
export function getPasswordChecks(password = '') {
  return PASSWORD_RULES.reduce((acc, rule) => {
    acc[rule.key] = rule.test(password);
    return acc;
  }, {});
}

export function isPasswordValid(password = '') {
  return PASSWORD_RULES.every((rule) => rule.test(password));
}

// Captain passwords deliberately omit the trainee special-character rule.
export const CAPTAIN_PASSWORD_RULES = [
  { key: 'pwLength', test: (pw) => pw.length >= 8 },
  { key: 'pwUpper', test: (pw) => /[A-Z]/.test(pw) },
  { key: 'pwLower', test: (pw) => /[a-z]/.test(pw) },
  { key: 'pwNumber', test: (pw) => /[0-9]/.test(pw) },
];

export function getCaptainPasswordChecks(password = '') {
  return CAPTAIN_PASSWORD_RULES.reduce((acc, rule) => {
    acc[rule.key] = rule.test(password);
    return acc;
  }, {});
}

export function isCaptainPasswordValid(password = '') {
  return CAPTAIN_PASSWORD_RULES.every((rule) => rule.test(password));
}

/** Returns one of: '' | 'required' | 'invalid' */
export function validateEmail(value = '') {
  const email = String(value).trim();
  if (!email) return 'required';
  if (!EMAIL_RE.test(email)) return 'invalid';
  return '';
}

/** Returns one of: '' | 'required' | 'short' | 'invalid' */
export function validateName(value = '') {
  const name = String(value).trim();
  if (!name) return 'required';
  if (name.length < 2) return 'short';
  if (!NAME_RE.test(name)) return 'invalid';
  return '';
}

/** Returns one of: '' | 'required' | 'short' | 'invalid' */
export function validateUsername(value = '') {
  const username = String(value).trim();
  if (!username) return 'required';
  if (username.length < 3) return 'short';
  if (!USERNAME_RE.test(username)) return 'invalid';
  return '';
}

/** Returns one of: '' | 'required' */
export function validateCode(value = '') {
  return String(value).trim() ? '' : 'required';
}

// ======================== Captain application helpers ========================

/**
 * Loose format check; the backend remains the source of truth for phone rules.
 * Only digits with an optional leading `+` are accepted here.
 */
export function validatePhone(value = '') {
  const phone = String(value).trim();
  if (!phone) return 'required';
  if (!/^\+?\d+$/.test(phone)) return 'invalid';
  return '';
}

/** Captain names: 1-100 characters, without the trainee name regex. */
export function validateCaptainName(value = '') {
  const name = String(value ?? '');
  if (!name.trim()) return 'required';
  if (name.length > 100) return 'large';
  return '';
}

/** Returns one of: '' | 'required' */
export function validateRequired(value = '') {
  return String(value ?? '').trim() ? '' : 'required';
}

/** Returns one of: '' | 'required' */
export function validateGender(value) {
  return value === '' || value === undefined || value === null
    ? 'required'
    : '';
}

/** Returns one of: '' | 'required' */
export function validateSpecializations(values) {
  return Array.isArray(values) && values.length > 0 ? '' : 'required';
}

/** Optional integer years of experience (>= 0): '' | 'invalid' */
export function validateYearsOfExperience(value = '') {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  if (!/^\d+$/.test(raw)) return 'invalid';
  return Number(raw) >= 0 ? '' : 'invalid';
}

/** Returns one of: '' | 'type' | 'large' */
export function validateImageFile(file, maxBytes = 5 * 1024 * 1024) {
  if (!file) return '';
  if (!String(file.type || '').startsWith('image/')) return 'type';
  if (file.size > maxBytes) return 'large';
  return '';
}

const DOC_EXT_RE = /\.(jpg|jpeg|png|pdf)$/i;
const DOC_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png', 'application/pdf']);
const IMG_EXT_RE = /\.(jpg|jpeg|png)$/i;
const IMG_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png']);

/** Documents: jpg/jpeg/png/pdf, max 5MB. Returns '' | 'type' | 'large'. */
export function validateDocumentFile(file, maxBytes = 5 * 1024 * 1024) {
  if (!file) return '';
  const name = String(file.name || '');
  const type = String(file.type || '').toLowerCase();
  const okType = DOC_MIME.has(type) || DOC_EXT_RE.test(name);
  if (!okType) return 'type';
  if (file.size > maxBytes) return 'large';
  return '';
}

/** Profile image: jpg/jpeg/png only, max 5MB. Returns '' | 'type' | 'large'. */
export function validateProfileImageFile(file, maxBytes = 5 * 1024 * 1024) {
  if (!file) return '';
  const name = String(file.name || '');
  const type = String(file.type || '').toLowerCase();
  const okType = IMG_MIME.has(type) || (IMG_EXT_RE.test(name) && !/\.pdf$/i.test(name));
  if (!okType) return 'type';
  if (file.size > maxBytes) return 'large';
  return '';
}

/** Egyptian mobile pattern (010/011/012/015 + 8 digits), also allows +20 form. */
export function validateEgyptianMobile(value = '') {
  const raw = String(value).trim();
  if (!raw) return 'required';
  const compact = raw.replace(/[\s-]/g, '');
  const ok = /^(\+?20|0)?1[0125]\d{8}$/.test(compact);
  return ok ? '' : 'invalid';
}


// ======================== Gym owner application helpers ========================

export const GYM_OWNER_MAX_FILE_BYTES = 20 * 1024 * 1024;
const GYM_DOC_EXT_RE = /\.(jpg|jpeg|png|webp|pdf)$/i;
const GYM_DOC_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf']);
const GYM_IMG_EXT_RE = /\.(jpg|jpeg|png|webp)$/i;
const GYM_IMG_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

/** Gym owner documents: jpg/jpeg/png/webp/pdf, max 20MB. Returns '' | 'type' | 'large'. */
export function validateGymOwnerDocumentFile(file, maxBytes = GYM_OWNER_MAX_FILE_BYTES) {
  if (!file) return '';
  const name = String(file.name || '');
  const type = String(file.type || '').toLowerCase();
  const okType = GYM_DOC_MIME.has(type) || GYM_DOC_EXT_RE.test(name);
  if (!okType) return 'type';
  if (file.size > maxBytes) return 'large';
  return '';
}

/** Gym owner logo/image: jpg/jpeg/png/webp only, max 20MB. Returns '' | 'type' | 'large'. */
export function validateGymOwnerImageFile(file, maxBytes = GYM_OWNER_MAX_FILE_BYTES) {
  if (!file) return '';
  const name = String(file.name || '');
  const type = String(file.type || '').toLowerCase();
  const okType = GYM_IMG_MIME.has(type) || (GYM_IMG_EXT_RE.test(name) && !/\.pdf$/i.test(name));
  if (!okType) return 'type';
  if (file.size > maxBytes) return 'large';
  return '';
}

/** Strict Egyptian mobile per GymOwners API: ^01[0125][0-9]{8}$ */
export function validateGymOwnerEgyptianMobile(value = '') {
  const raw = String(value).trim();
  if (!raw) return 'required';
  return /^01[0125][0-9]{8}$/.test(raw) ? '' : 'invalid';
}
