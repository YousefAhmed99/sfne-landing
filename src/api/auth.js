/**
 * Authentication & Account API Service
 * Integrates SFNE Authentication & Account endpoints.
 * Primary auth model: HttpOnly cookies (AuthToken/RefreshToken) set by backend.
 */

import { apiFetch, BACKEND_ORIGIN, getStoredAccessToken, getStoredRefreshToken } from './client';
import { ENDPOINTS } from './endpoints';

export const authApi = {
  async login({ email, password }) {
    return apiFetch(ENDPOINTS.login, {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), password }),
    });
  },

  getGoogleLoginUrl(returnUrl) {
    const finalReturnUrl = returnUrl || `${window.location.origin}/auth/google-callback`;
    return `${BACKEND_ORIGIN}${ENDPOINTS.loginGoogle}?returnUrl=${encodeURIComponent(finalReturnUrl)}`;
  },

  async googleCallback(returnUrl, params = {}) {
    const query = new URLSearchParams();
    if (returnUrl) query.set('returnUrl', returnUrl);
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') query.set(key, value);
    });
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return apiFetch(`${ENDPOINTS.googleCallback}${suffix}`, { method: 'GET' });
  },

  async register({ email, userName, password, firstName, lastName }) {
    return apiFetch(ENDPOINTS.register, {
      method: 'POST',
      body: JSON.stringify({
        email: email.trim(),
        userName: userName.trim(),
        password,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      }),
    });
  },

  async confirmEmail({ userId, code }) {
    return apiFetch(ENDPOINTS.confirmEmail, {
      method: 'POST',
      body: JSON.stringify({ userId: String(userId).trim(), code: String(code).trim() }),
    });
  },

  async resendConfirmEmail({ email }) {
    return apiFetch(ENDPOINTS.resendConfirmEmail, {
      method: 'POST',
      body: JSON.stringify({ email: email.trim() }),
    });
  },

  async forgotPassword({ email }) {
    return apiFetch(ENDPOINTS.forgotPassword, {
      method: 'POST',
      body: JSON.stringify({ email: email.trim() }),
    });
  },

  async resetPassword({ email, code, newPassword }) {
    return apiFetch(ENDPOINTS.resetPassword, {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), code: String(code).trim(), newPassword }),
    });
  },

  async refreshToken({ token, refreshToken } = {}) {
    const t = token || getStoredAccessToken();
    const rt = refreshToken || getStoredRefreshToken();
    // Cookie mode: backend can read HttpOnly cookies; send empty body first-compatible payload.
    // If legacy tokens exist, include them too.
    const body = t && rt ? { token: t, refreshToken: rt } : {};
    return apiFetch(ENDPOINTS.refreshToken, { method: 'POST', body: JSON.stringify(body) });
  },

  async revokeRefreshToken({ token, refreshToken } = {}) {
    const t = token || getStoredAccessToken();
    const rt = refreshToken || getStoredRefreshToken();
    const body = t && rt ? { token: t, refreshToken: rt } : {};
    return apiFetch(ENDPOINTS.revokeRefreshToken, { method: 'POST', body: JSON.stringify(body) });
  },

  async logout() {
    return apiFetch(ENDPOINTS.logout, { method: 'POST' });
  },

  async getAccountInfo() {
    return apiFetch(ENDPOINTS.accountInfo, { method: 'GET' });
  },

  async updateAccountInfo(formData) {
    return apiFetch(ENDPOINTS.accountInfoUpdate, { method: 'PUT', body: formData });
  },

  async changePassword({ currentPassword, newPassword }) {
    return apiFetch(ENDPOINTS.accountChangePassword, {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },
};
