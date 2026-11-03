/**
 * API Client & Token Management for SFNE System
 * Backend: https://sfeg-system.runasp.net
 */

export const API_BASE = 'https://sfeg-system.runasp.net';

const STORAGE_KEYS = {
  TOKEN: 'sfne_access_token',
  REFRESH_TOKEN: 'sfne_refresh_token',
  USER: 'sfne_user',
};

// ======================== Storage Helpers ========================

export function getStoredAccessToken() {
  try {
    return localStorage.getItem(STORAGE_KEYS.TOKEN);
  } catch {
    return null;
  }
}

export function getStoredRefreshToken() {
  try {
    return localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
  } catch {
    return null;
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredSession(token, refreshToken, user = null) {
  try {
    if (token) localStorage.setItem(STORAGE_KEYS.TOKEN, token);
    if (refreshToken) localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
    if (user) localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  } catch (err) {
    console.error('Failed to save session to storage:', err);
  }
}

export function clearStoredSession() {
  try {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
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
    const jsonPayload = decodeURIComponent(
      atob(base64)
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
  // Expired if current time > expiration time minus 30 seconds buffer
  return Date.now() >= (payload.exp * 1000 - 30000);
}

// ======================== API Fetch Wrapper ========================

let isRefreshing = false;
let refreshSubscribers = [];

function subscribeTokenRefresh(cb) {
  refreshSubscribers.push(cb);
}

function onRefreshed(newToken) {
  refreshSubscribers.forEach((cb) => cb(newToken));
  refreshSubscribers = [];
}

/**
 * Execute HTTP requests with auto-Bearer and auto-refresh on 401
 */
export async function apiFetch(endpoint, options = {}) {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}${endpoint}`;
  const headers = new Headers(options.headers || {});

  // Add Authorization header if available
  let token = getStoredAccessToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  // Set default Content-Type for JSON (unless it's FormData)
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (!isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const config = {
    ...options,
    headers,
  };

  try {
    let response = await fetch(url, config);

    // If 401 Unauthorized and not already refreshing, attempt token refresh
    if (response.status === 401 && !options._retry && !endpoint.includes('/refresh-token') && !endpoint.includes('/login')) {
      const refreshToken = getStoredRefreshToken();

      if (!refreshToken || !token) {
        clearStoredSession();
        return parseResponse(response);
      }

      if (isRefreshing) {
        // Wait for active refresh to finish
        return new Promise((resolve, reject) => {
          subscribeTokenRefresh(async (newToken) => {
            if (!newToken) {
              resolve(parseResponse(response));
              return;
            }
            try {
              headers.set('Authorization', `Bearer ${newToken}`);
              const retryRes = await fetch(url, { ...config, headers, _retry: true });
              resolve(parseResponse(retryRes));
            } catch (err) {
              reject(err);
            }
          });
        });
      }

      isRefreshing = true;
      try {
        const refreshRes = await fetch(`${API_BASE}/api/Author/refresh-token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, refreshToken }),
        });

        const refreshData = await refreshRes.json().catch(() => null);

        if (refreshRes.ok && refreshData?.isSuccess && refreshData?.object) {
          const newToken = refreshData.object.token || refreshData.object.accessToken;
          const newRefreshToken = refreshData.object.refreshToken || refreshToken;

          setStoredSession(newToken, newRefreshToken);
          onRefreshed(newToken);
          isRefreshing = false;

          // Retry initial request
          headers.set('Authorization', `Bearer ${newToken}`);
          const retryRes = await fetch(url, { ...config, headers, _retry: true });
          return parseResponse(retryRes);
        } else {
          // Refresh failed or expired
          isRefreshing = false;
          onRefreshed(null);
          clearStoredSession();
          window.dispatchEvent(new CustomEvent('sfne:session-expired'));
          return parseResponse(response);
        }
      } catch (refreshErr) {
        isRefreshing = false;
        onRefreshed(null);
        clearStoredSession();
        window.dispatchEvent(new CustomEvent('sfne:session-expired'));
        return parseResponse(response);
      }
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

async function parseResponse(response) {
  const status = response.status;
  const text = await response.text();
  let json = null;

  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (json && typeof json === 'object') {
    return {
      status,
      isSuccess: json.isSuccess !== undefined ? json.isSuccess : response.ok,
      message: json.message || (response.ok ? 'Success' : `Error ${status}`),
      object: json.object !== undefined ? json.object : null,
      errors: Array.isArray(json.errors) ? json.errors : (json.errors ? [json.errors] : []),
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
