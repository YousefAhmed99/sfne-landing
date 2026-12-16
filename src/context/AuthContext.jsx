import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { authApi } from '../api/auth';
import { clearStoredSession } from '../api/client';

export const AuthContext = createContext(null);

function normalizeUser(raw = {}, fallback = {}) {
  const src = raw?.object && typeof raw.object === 'object' ? raw.object : raw;
  const claimRole = src?.role || src?.roles || src?.Role || src?.Roles || fallback.roles || [];
  const roles = Array.isArray(claimRole) ? claimRole.filter(Boolean).map(String) : [claimRole].filter(Boolean).map(String);
  return {
    ...fallback,
    ...src,
    userId: src?.userId || src?.id || src?.Id || fallback.userId || '',
    email: src?.email || src?.Email || fallback.email || '',
    userName: src?.userName || src?.username || src?.UserName || fallback.userName || '',
    firstName: src?.firstName || src?.FirstName || fallback.firstName || '',
    lastName: src?.lastName || src?.LastName || fallback.lastName || '',
    phoneNumber: src?.phoneNumber || src?.PhoneNumber || fallback.phoneNumber || '',
    profileImageUrl: src?.profileImageUrl || src?.ProfileImageUrl || fallback.profileImageUrl || '',
    roles,
  };
}

export function AuthProvider({ children, modalOpener }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);
  const userRef = useRef(null);

  useEffect(() => { userRef.current = user; }, [user]);

  const clearLocalSession = useCallback(() => {
    setUser(null);
    userRef.current = null;
    clearStoredSession(); // clears any legacy local/session token storage
  }, []);

  const loadProfile = useCallback(async () => {
    try {
      const res = await authApi.getAccountInfo();
      if (res?.isSuccess && res.object) {
        const next = normalizeUser(res.object, userRef.current || {});
        setUser(next);
        userRef.current = next;
        return next;
      }
      // 401/403 means no valid cookie session
      if (res?.status === 401 || res?.status === 403) {
        clearLocalSession();
      }
      return null;
    } catch {
      return null;
    }
  }, [clearLocalSession]);

  // Cookie-first session restore: ask backend who the user is.
  const didInit = useRef(false);
  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    let cancelled = false;
    (async () => {
      await loadProfile();
      if (!cancelled) setIsLoading(false);
    })();
    return () => { cancelled = true; };
  }, [loadProfile]);

  // React to 401 refresh failures from the low-level client.
  useEffect(() => {
    const onExpired = () => {
      clearLocalSession();
      setSessionExpired(true);
    };
    window.addEventListener('sfne:session-expired', onExpired);
    window.addEventListener('auth:logout', onExpired);
    return () => {
      window.removeEventListener('sfne:session-expired', onExpired);
      window.removeEventListener('auth:logout', onExpired);
    };
  }, [clearLocalSession]);

  const login = useCallback(async ({ email, password }) => {
    const res = await authApi.login({ email, password });
    if (res?.isSuccess) {
      // Primary source of truth: /Account/info (works with HttpOnly cookies).
      const profile = await loadProfile();
      // Backward compat: if backend returns user/token payload, normalize it.
      if (!profile && res.object && typeof res.object === 'object') {
        const fallback = normalizeUser({ ...res.object, email: res.object.email || email }, {});
        if (fallback.email || fallback.userName || fallback.userId) {
          setUser(fallback);
          userRef.current = fallback;
        }
      }
      return { ...res, user: userRef.current || profile || null };
    }
    return res;
  }, [loadProfile]);

  const register = useCallback((data) => authApi.register(data), []);
  const confirmEmail = useCallback(({ userId, code }) => authApi.confirmEmail({ userId, code }), []);
  const resendConfirmEmail = useCallback(({ email }) => authApi.resendConfirmEmail({ email }), []);
  const forgotPassword = useCallback(({ email }) => authApi.forgotPassword({ email }), []);
  const resetPassword = useCallback(({ email, code, newPassword }) => authApi.resetPassword({ email, code, newPassword }), []);

  const logout = useCallback(async ({ localOnly = false } = {}) => {
    if (!localOnly) {
      try { await authApi.logout(); } catch { /* always clear locally */ }
    }
    clearLocalSession();
    setSessionExpired(false);
  }, [clearLocalSession]);

  const updateProfile = useCallback(async (formData) => {
    const res = await authApi.updateAccountInfo(formData);
    if (res?.isSuccess) await loadProfile();
    return res;
  }, [loadProfile]);

  const changePassword = useCallback(({ currentPassword, newPassword }) => authApi.changePassword({ currentPassword, newPassword }), []);

  // Backward-compat for GoogleCallbackPage old flow (token in URL).
  const saveSession = useCallback(async (_token, _refreshToken, userData = null) => {
    if (userData && typeof userData === 'object') {
      const next = normalizeUser(userData, userRef.current || {});
      setUser(next);
      userRef.current = next;
    }
    // Cookie model: real session comes from backend cookies; hydrate from /Account/info.
    await loadProfile();
    return userRef.current;
  }, [loadProfile]);

  const value = {
    token: null, // cookie mode: JS cannot read HttpOnly token
    refreshToken: null,
    user,
    isAuthenticated: Boolean(user),
    isLoading,
    sessionExpired,
    clearSessionExpired: () => setSessionExpired(false),
    login,
    register,
    confirmEmail,
    resendConfirmEmail,
    forgotPassword,
    resetPassword,
    logout,
    refreshSession: loadProfile, // compat name; cookie refresh is handled by api client
    loadProfile,
    updateProfile,
    changePassword,
    saveSession,
    open: modalOpener,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
