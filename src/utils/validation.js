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
