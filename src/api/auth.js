/**
 * Authentication & Account API Service
 * Integrates all SFNE Authentication & Account Endpoints
 */

import {
  apiFetch,
  BACKEND_ORIGIN,
  getStoredAccessToken,
  getStoredRefreshToken,
} from './client';

export const authApi = {
  /**
   * 1. Login with Email and Password
   * POST /api/Author/login
   */
  async login({ email, password }) {
    return apiFetch('/api/Author/login', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), password }),
    });
  },

  /**
   * 2. Build Google OAuth Login URL
   * GET /api/Author/login-google?returnUrl=...
   */
  getGoogleLoginUrl(returnUrl) {
    const finalReturnUrl = returnUrl || `${window.location.origin}/auth/google-callback`;
    // Full-page navigation (not fetch): the backend sets its OAuth correlation
    // cookie here, so it must be reached on its own origin rather than the proxy.
    return `${BACKEND_ORIGIN}/api/Author/login-google?returnUrl=${encodeURIComponent(finalReturnUrl)}`;
  },

  /**
   * 3. Google Callback API
   * GET /api/Author/google-callback?returnUrl=...
   *
   * Some deployments use this endpoint as the Google OAuth redirect URI,
   * in which case the caller must forward the `code` and `state` values.
   */
  async googleCallback(returnUrl, params = {}) {
    const query = new URLSearchParams();
    if (returnUrl) query.set('returnUrl', returnUrl);
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, value);
      }
    });
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return apiFetch(`/api/Author/google-callback${suffix}`, {
      method: 'GET',
    });
  },

  /**
   * 4. Register new user
   * POST /api/Author/register
   * Body: { email, userName, password, firstName, lastName }
   */
  async register({ email, userName, password, firstName, lastName }) {
    return apiFetch('/api/Author/register', {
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

  /**
   * 5. Confirm email with verification code
   * POST /api/Author/confirm-email
   * Body: { userId, code }
   */
  async confirmEmail({ userId, code }) {
    return apiFetch('/api/Author/confirm-email', {
      method: 'POST',
      body: JSON.stringify({
        userId: String(userId).trim(),
        code: String(code).trim(),
      }),
    });
  },

  /**
   * 6. Resend email confirmation code
   * POST /api/Author/resend-confirm-email
   * Body: { email }
   */
  async resendConfirmEmail({ email }) {
    return apiFetch('/api/Author/resend-confirm-email', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim() }),
    });
  },

  /**
   * 7. Forgot Password / Request password reset code
   * POST /api/Author/resend-change-password
   * Body: { email }
   */
  async forgotPassword({ email }) {
    return apiFetch('/api/Author/resend-change-password', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim() }),
    });
  },

  /**
   * 8. Reset password with code and new password
   * POST /api/Author/reset-password
   * Body: { email, code, newPassword }
   */
  async resetPassword({ email, code, newPassword }) {
    return apiFetch('/api/Author/reset-password', {
      method: 'POST',
      body: JSON.stringify({
        email: email.trim(),
        code: String(code).trim(),
        newPassword,
      }),
    });
  },

  /**
   * 9. Refresh Access Token
   * POST /api/Author/refresh-token
   * Body: { token, refreshToken }
   */
  async refreshToken({ token, refreshToken }) {
    const t = token || getStoredAccessToken();
    const rt = refreshToken || getStoredRefreshToken();
    return apiFetch('/api/Author/refresh-token', {
      method: 'POST',
      body: JSON.stringify({ token: t, refreshToken: rt }),
    });
  },

  /**
   * 10. Revoke Refresh Token
   * POST /api/Author/revoke-refresh-token
   * Body: { token, refreshToken }
   */
  async revokeRefreshToken({ token, refreshToken }) {
    const t = token || getStoredAccessToken();
    const rt = refreshToken || getStoredRefreshToken();
    return apiFetch('/api/Author/revoke-refresh-token', {
      method: 'POST',
      body: JSON.stringify({ token: t, refreshToken: rt }),
    });
  },

  /**
   * 11. Logout (Server-side token invalidation)
   * POST /api/Author/logout
   */
  async logout() {
    return apiFetch('/api/Author/logout', {
      method: 'POST',
    });
  },

  // ======================== Account Endpoints ========================

  /**
   * Get Current User Account Profile
   * GET /Account/info
   */
  async getAccountInfo() {
    return apiFetch('/Account/info', {
      method: 'GET',
    });
  },

  /**
   * Update Account Profile
   * PUT /Account/info-Update
   * multipart/form-data: FirstName, LastName, Email, PhoneNumber, ProfileImageUrl (file)
   */
  async updateAccountInfo(formData) {
    return apiFetch('/Account/info-Update', {
      method: 'PUT',
      body: formData, // FormData instance
    });
  },

  /**
   * Change Password
   * PUT /Account/change-password
   * Body: { currentPassword, newPassword }
   */
  async changePassword({ currentPassword, newPassword }) {
    return apiFetch('/Account/change-password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },
};
