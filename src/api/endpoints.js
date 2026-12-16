/**
 * API endpoint paths (single source of truth for frontend routing).
 * Base URL comes from env/client (VITE_API_BASE_URL / VITE_API_BASE).
 */

export const ENDPOINTS = {
  // Author (auth)
  login: '/api/Author/login',
  loginGoogle: '/api/Author/login-google',
  googleCallback: '/api/Author/google-callback',
  register: '/api/Author/register',
  confirmEmail: '/api/Author/confirm-email',
  resendConfirmEmail: '/api/Author/resend-confirm-email',
  forgotPassword: '/api/Author/resend-change-password',
  resetPassword: '/api/Author/reset-password',
  refreshToken: '/api/Author/refresh-token',
  revokeRefreshToken: '/api/Author/revoke-refresh-token',
  logout: '/api/Author/logout',

  // Account (no /api prefix)
  accountInfo: '/Account/info',
  accountInfoUpdate: '/Account/info-Update',
  accountChangePassword: '/Account/change-password',

  // Captains
  captainsApply: '/api/Captains/apply',
  captainsMyApplication: '/api/Captains/my-application',
  captainsApplicationStatus: '/api/Captains/application-status',
  captainsResubmit: (id) => `/api/Captains/applications/${encodeURIComponent(id)}/resubmit`,

  // GymOwners
  gymOwnersApply: '/api/GymOwners/apply',
  gymOwnersMyApplication: '/api/GymOwners/my-application',
  gymOwnersApplicationStatus: '/api/GymOwners/application-status',
  gymOwnersResubmit: (id) => `/api/GymOwners/applications/${encodeURIComponent(id)}/resubmit`,

  // Professionals
  professionalsApply: '/api/Professionals/apply',
  professionalsMyApplication: '/api/Professionals/my-application',
  professionalsApplicationStatus: '/api/Professionals/application-status',
  professionalsResubmit: (id) => `/api/Professionals/applications/${encodeURIComponent(id)}/resubmit`,
};
