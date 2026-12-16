/**
 * API Client & Token Management for SFNE System
 * Backend: https://sfeg-system.runasp.net
 *
 * Requests go to the same origin by default (`/api/...`, `/Account/...`).
 * The dev server, `vite preview`, Vercel and Netlify proxy those paths to the
 * backend, which avoids relying on backend CORS support.
 *
 * Set `VITE_API_BASE=https://sfeg-system.runasp.net` to call the backend
 * directly instead (only works when the backend sends CORS headers).
 */

const ENV_BASE =
  typeof import.meta !== 'undefined' && import.meta.env
    ? (import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_BASE || '')
    : '';

export const API_BASE = (ENV_BASE || '').replace(/\/$/, '');

/**
 * Absolute backend origin. Used for full-page OAuth navigations, where the
 * backend must set its correlation cookie on its own domain (proxying the
 * redirect would move that cookie to the website domain and break the flow).
 */
export const BACKEND_ORIGIN = (ENV_BASE || 'https://sfeg-system.runasp.net').replace(/\/$/, '');

/**
 * Cookie-mode auth is the primary model (HttpOnly AuthToken/RefreshToken).
 * Legacy token storage is kept only for backward compatibility.
 */
export const AUTH_COOKIE_MODE = true;

const STORAGE_KEYS = {
  TOKEN: 'sfne_access_token',
  REFRESH_TOKEN: 'sfne_refresh_token',
  USER: 'sfne_user',
  REMEMBER: 'sfne_remember_me',
};

// Auth routes that must never trigger the automatic refresh/retry logic.
const NO_REFRESH_ENDPOINTS = [
  '/login',
  '/register',
  '/confirm-email',
  '/resend-confirm-email',
  '/resend-change-password',
  '/reset-password',
  '/refresh-token',
  '/revoke-refresh-token',
  '/logout',
  '/google-callback',
];

const isBrowser = typeof window !== 'undefined';

// ======================== Storage Helpers ========================

export function getStoredRememberMe() {
  try {
    return localStorage.getItem(STORAGE_KEYS.REMEMBER) !== 'false';
  } catch {
    return true;
  }
}

export function getStoredAccessToken() {
  try {
    // Check both storages — the user might have changed "remember me" preference.
    return localStorage.getItem(STORAGE_KEYS.TOKEN) || sessionStorage.getItem(STORAGE_KEYS.TOKEN);
  } catch {
    return null;
  }
}

export function getStoredRefreshToken() {
  try {
    return (
      localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN) ||
      sessionStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN)
    );
  } catch {
    return null;
  }
}

export function getStoredUser() {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEYS.USER) || sessionStorage.getItem(STORAGE_KEYS.USER);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Save session tokens and user to storage.
 * @param {string} token - Access token
 * @param {string} refreshToken - Refresh token
 * @param {object|null} user - User object. When omitted the existing cached user is kept.
 * @param {boolean} rememberMe - true → localStorage (persists), false → sessionStorage (tab only)
 */
export function setStoredSession(token, refreshToken, user = null, rememberMe = getStoredRememberMe()) {
  try {
    const existingUser = user || getStoredUser();
    const target = rememberMe ? localStorage : sessionStorage;
    const other = rememberMe ? sessionStorage : localStorage;

    localStorage.setItem(STORAGE_KEYS.REMEMBER, rememberMe ? 'true' : 'false');

    // Avoid stale tokens lingering in the other storage.
    [target, other].forEach((storage) => {
      storage.removeItem(STORAGE_KEYS.TOKEN);
      storage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
      storage.removeItem(STORAGE_KEYS.USER);
    });

    if (token) target.setItem(STORAGE_KEYS.TOKEN, token);
    if (refreshToken) target.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
    if (existingUser) target.setItem(STORAGE_KEYS.USER, JSON.stringify(existingUser));
  } catch (err) {
    console.error('Failed to save session to storage:', err);
  }
}

export function clearStoredSession() {
  try {
    [localStorage, sessionStorage].forEach((storage) => {
      storage.removeItem(STORAGE_KEYS.TOKEN);
      storage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
      storage.removeItem(STORAGE_KEYS.USER);
    });
    localStorage.removeItem(STORAGE_KEYS.REMEMBER);
  } catch (err) {
    console.error('Failed to clear session:', err);
  }
}

// ======================== JWT Parser ========================

export function parseJwt(token) {
  if (!token || typeof token !== 'string') return null;
  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const jsonPayload = decodeURIComponent(
      atob(padded)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

export function isTokenExpired(token) {
  const payload = parseJwt(token);
  if (!payload || !payload.exp) return false;
  // Treat the token as expired 30 seconds before its real expiry.
  return Date.now() >= payload.exp * 1000 - 30000;
}

// ======================== Refresh Coordination ========================

let isRefreshing = false;
let refreshSubscribers = [];

function subscribeTokenRefresh(cb) {
  refreshSubscribers.push(cb);
}

function onRefreshed(result) {
  refreshSubscribers.forEach((cb) => cb(result));
  refreshSubscribers = [];
}

function extractTokens(data) {
  const body = data || {};
  const obj = body.object || body.data || body;

  return {
    token: obj?.token || obj?.accessToken || obj?.jwtToken || body.token || '',
    refreshToken: obj?.refreshToken || body.refreshToken || '',
    user: obj?.user || obj?.account || body.user || null,
  };
}

async function performTokenRefresh() {
  const oldToken = getStoredAccessToken();
  const oldRefreshToken = getStoredRefreshToken();

  // Cookie mode: try empty body first (backend reads HttpOnly cookies).
  // Legacy mode: fallback to token/refreshToken body when stored tokens exist.
  const attempts = [
    { body: JSON.stringify({}), cookieMode: true },
  ];
  if (oldToken && oldRefreshToken) {
    attempts.push({ body: JSON.stringify({ token: oldToken, refreshToken: oldRefreshToken }), cookieMode: false });
  }

  let lastFailure = { ok: false, reason: 'refresh-rejected' };
  for (const attempt of attempts) {
    try {
      const res = await fetch(`${API_BASE}/api/Author/refresh-token`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: attempt.body,
      });

      const data = await res.json().catch(() => null);
      const { token, refreshToken, user } = extractTokens(data);
      const ok = res.ok && data && data.isSuccess !== false;

      // Cookie mode success: backend may return no tokens; cookies are the source of truth.
      if (ok && (attempt.cookieMode || token)) {
        const rememberMe = getStoredRememberMe();
        const nextUser = user || getStoredUser();
        if (token) {
          setStoredSession(token, refreshToken || oldRefreshToken || '', nextUser, rememberMe);
        }
        const detail = {
          token: token || oldToken || '',
          refreshToken: refreshToken || oldRefreshToken || '',
          user: nextUser,
          cookieMode: attempt.cookieMode && !token,
        };
        if (isBrowser) {
          window.dispatchEvent(new CustomEvent('sfne:tokens-refreshed', { detail }));
        }
        return { ok: true, ...detail };
      }

      lastFailure = { ok: false, reason: data?.message || 'refresh-rejected', status: res.status };
      // If cookie-mode attempt failed with auth error and we have legacy tokens, try them.
      if (!(attempt.cookieMode && oldToken && oldRefreshToken && (res.status === 400 || res.status === 401))) {
        // keep trying next attempt only in the specific fallback case above
      }
    } catch (error) {
      lastFailure = { ok: false, reason: error?.message || 'refresh-network-error' };
    }
  }
  return lastFailure;
}

function expireSession(reason) {
  clearStoredSession();
  if (isBrowser) {
    const detail = { reason: reason || 'refresh-failed' };
    window.dispatchEvent(new CustomEvent('sfne:session-expired', { detail }));
    window.dispatchEvent(new CustomEvent('auth:logout', { detail }));
  }
}

// ======================== API Fetch Wrapper ========================

function shouldTryRefresh(endpoint) {
  return !NO_REFRESH_ENDPOINTS.some((path) => endpoint.includes(path));
}

/**
 * Execute HTTP requests with automatic Bearer token and 401 refresh/retry.
 */
export async function apiFetch(endpoint, options = {}) {
  const { _retry, ...fetchOptions } = options;
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}${endpoint}`;
  const headers = new Headers(fetchOptions.headers || {});

  // Cookie mode is primary (HttpOnly cookies via credentials:'include').
  // Attach Bearer token only when a legacy token exists (backward compat).
  let token = getStoredAccessToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const isFormData =
    typeof FormData !== 'undefined' && fetchOptions.body instanceof FormData;
  // IMPORTANT: do not set Content-Type for FormData (browser adds boundary).
  if (!isFormData && !headers.has('Content-Type') && fetchOptions.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }
  if (!headers.has('Accept')) headers.set('Accept', 'application/json');

  const config = { credentials: 'include', ...fetchOptions, headers };

  try {
    let response = await fetch(url, config);

    if (
      response.status === 401 &&
      !_retry &&
      shouldTryRefresh(endpoint)
    ) {
      // Cookie mode may have no readable token/refresh token; still attempt refresh once.

      // Queue concurrent requests behind a single refresh call.
      if (isRefreshing) {
        return new Promise((resolve) => {
          subscribeTokenRefresh(async (result) => {
            if (!result?.ok || !result.token) {
              resolve(parseResponse(response));
              return;
            }
            try {
              headers.set('Authorization', `Bearer ${result.token}`);
              const retryRes = await fetch(url, { ...config, headers });
              resolve(parseResponse(retryRes));
            } catch (error) {
              resolve({
                isSuccess: false,
                message: error.message || 'NetworkError',
                errors: [error.message || 'Network request failed.'],
                status: 0,
              });
            }
          });
        });
      }

      isRefreshing = true;
      const result = await performTokenRefresh();
      isRefreshing = false;
      onRefreshed(result);

      if (result.ok) {
        headers.set('Authorization', `Bearer ${result.token}`);
        const retryRes = await fetch(url, { ...config, headers });
        return parseResponse(retryRes);
      }

      expireSession(result.reason);
      return parseResponse(response);
    }

    return parseResponse(response);
  } catch (error) {
    return {
      isSuccess: false,
      message: error.message || 'NetworkError',
      errors: [error.message || 'Network request failed. Please check your connection.'],
      status: 0,
    };
  }
}

function normalizeErrorList(errors) {
  if (!errors) return [];
  if (Array.isArray(errors)) return errors.map(String).filter(Boolean);
  if (typeof errors === 'string') return [errors];
  if (typeof errors === 'object') {
    return Object.values(errors)
      .flat()
      .map(String)
      .filter(Boolean);
  }
  return [];
}

async function parseResponse(response) {
  const status = response.status;
  const text = await response.text();
  let json = null;

  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  // Captain endpoints may return bare JSON (a string application ID on apply,
  // or a plain status object) instead of the app envelope. Treat successful
  // bare JSON as the response object; error responses and envelopes below are
  // handled exactly as before.
  const isEnvelope =
    json &&
    typeof json === 'object' &&
    !Array.isArray(json) &&
    (Object.prototype.hasOwnProperty.call(json, 'isSuccess') ||
      Object.prototype.hasOwnProperty.call(json, 'object'));

  if (response.ok && json !== null && json !== undefined && !isEnvelope) {
    return {
      status,
      isSuccess: true,
      message: 'Success',
      object: json,
      errors: [],
      totalCount: null,
      raw: json,
    };
  }

  if (json && typeof json === 'object') {
    // ASP.NET ProblemDetails ({ type, title, status, detail, instance }) has no
    // `message`/`errors`. Keep its text instead of dropping it. Envelope
    // responses keep behaving exactly as before.
    const hasEnvelopeFields =
      json.message !== undefined ||
      json.errors !== undefined ||
      json.isSuccess !== undefined ||
      json.object !== undefined ||
      json.totalCount !== undefined;
    const problemText =
      !hasEnvelopeFields && (json.detail || json.title)
        ? String(json.detail || json.title)
        : '';

    return {
      status,
      isSuccess: json.isSuccess !== undefined ? json.isSuccess : response.ok,
      message:
        json.message ||
        problemText ||
        (response.ok ? 'Success' : `Error ${status}`),
      object: json.object !== undefined ? json.object : null,
      errors: problemText ? [problemText] : normalizeErrorList(json.errors),
      totalCount: json.totalCount ?? null,
      raw: json,
    };
  }

  return {
    status,
    isSuccess: response.ok,
    message: text || (response.ok ? 'Success' : `Error ${status}`),
    object: null,
    errors: response.ok ? [] : [text || `Request failed with status ${status}`],
  };
}
