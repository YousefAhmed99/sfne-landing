import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import { authApi } from '../api/auth';
import {
  getStoredAccessToken,
  getStoredRefreshToken,
  getStoredUser,
  getStoredRememberMe,
  setStoredSession,
  clearStoredSession,
  parseJwt,
  isTokenExpired,
} from '../api/client';

export const AuthContext = createContext(null);

export function AuthProvider({ children, modalOpener }) {
  const [token, setToken] = useState(getStoredAccessToken());
  const [refreshToken, setRefreshToken] = useState(getStoredRefreshToken());
  const [user, setUser] = useState(getStoredUser());
  const [isLoading, setIsLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);

  // Keep a ref so stable callbacks can read the latest user without re-creating.
  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // Extract user profile from JWT claims, merged over any cached profile data.
  const extractUserFromToken = useCallback((jwtToken, fallback = {}) => {
    if (!jwtToken) return fallback || null;
    const claims = parseJwt(jwtToken) || {};
    const claimRole =
      claims.role ||
      claims.roles ||
      claims['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ||
      [];

    return {
      ...fallback,
      userId:
        fallback.userId ||
        claims.sub ||
        claims.nameid ||
        claims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ||
        '',
      email:
        fallback.email ||
        claims.email ||
        claims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] ||
        '',
      userName:
        fallback.userName ||
        claims.unique_name ||
        claims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] ||
        '',
      firstName: fallback.firstName || claims.given_name || '',
      lastName: fallback.lastName || claims.family_name || '',
      phoneNumber: fallback.phoneNumber || '',
      profileImageUrl: fallback.profileImageUrl || '',
      roles: Array.isArray(claimRole) ? claimRole : [claimRole].filter(Boolean),
    };
  }, []);

  // Clear React state + browser storage without calling the backend.
  const clearLocalSession = useCallback(() => {
    setToken(null);
    setRefreshToken(null);
    setUser(null);
    clearStoredSession();
  }, []);

  // Save session to state & storage.
  // rememberMe=true → localStorage (persists); false → sessionStorage (tab only)
  const saveSession = useCallback(
    (newToken, newRefreshToken, userData = null, rememberMe = getStoredRememberMe()) => {
      setToken(newToken);
      setRefreshToken(newRefreshToken);

      const baseUser = userRef.current || {};
      const mergedUser = userData
        ? { ...baseUser, ...userData }
        : extractUserFromToken(newToken, baseUser) || baseUser;

      setUser(mergedUser);
      userRef.current = mergedUser;
      setStoredSession(newToken, newRefreshToken, mergedUser, rememberMe);
      setSessionExpired(false);

      return mergedUser;
    },
    [extractUserFromToken]
  );

  // Logout & clear session. Also revokes the refresh token server-side.
  const logout = useCallback(
    async ({ localOnly = false } = {}) => {
      const curToken = getStoredAccessToken();
      const curRefresh = getStoredRefreshToken();

      if (!localOnly && curToken) {
        try {
          if (curRefresh) {
            await authApi.revokeRefreshToken({ token: curToken, refreshToken: curRefresh });
          }
          await authApi.logout();
        } catch (err) {
          // Logout must always succeed locally even if the network/revoke fails.
          console.warn('Logout cleanup warning:', err);
        }
      }

      clearLocalSession();
      setSessionExpired(false);
    },
    [clearLocalSession]
  );

  // Load the latest account profile from the backend.
  const loadProfile = useCallback(async () => {
    const curToken = getStoredAccessToken();
    if (!curToken) return null;

    try {
      const res = await authApi.getAccountInfo();
      if (res.isSuccess && res.object) {
        const data = res.object;
        const prev = userRef.current || {};
        const updated = {
          ...prev,
          ...data,
          firstName: data.firstName || data.FirstName || prev.firstName || '',
          lastName: data.lastName || data.LastName || prev.lastName || '',
          email: data.email || data.Email || prev.email || '',
          userName: data.userName || data.UserName || prev.userName || '',
          phoneNumber: data.phoneNumber || data.PhoneNumber || prev.phoneNumber || '',
          profileImageUrl:
            data.profileImageUrl || data.ProfileImageUrl || prev.profileImageUrl || '',
        };
        userRef.current = updated;
        setUser(updated);
        setStoredSession(
          curToken,
          getStoredRefreshToken(),
          updated,
          getStoredRememberMe()
        );
        return data;
      }
    } catch (err) {
      console.error('Failed to load profile:', err);
    }
    return null;
  }, []);

  // Refresh the access token (called by the interval or initial auth check).
  const refreshSession = useCallback(async () => {
    const curToken = getStoredAccessToken();
    const curRefresh = getStoredRefreshToken();

    if (!curToken || !curRefresh) {
      clearLocalSession();
      return false;
    }

    try {
      const res = await authApi.refreshToken({
        token: curToken,
        refreshToken: curRefresh,
      });

      if (res.isSuccess && res.object) {
        const newToken = res.object.token || res.object.accessToken || res.object.jwtToken || curToken;
        const newRefresh = res.object.refreshToken || curRefresh;
        saveSession(newToken, newRefresh, userRef.current, getStoredRememberMe());
        return true;
      }
    } catch (err) {
      console.warn('Token refresh failed:', err);
    }

    clearLocalSession();
    setSessionExpired(true);
    return false;
  }, [saveSession, clearLocalSession]);

  // Initial auth check (runs once).
  const didInit = useRef(false);
  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    let cancelled = false;

    (async function initAuth() {
      const storedToken = getStoredAccessToken();
      const storedRefresh = getStoredRefreshToken();

      if (storedToken) {
        if (isTokenExpired(storedToken)) {
          if (storedRefresh) {
            await refreshSession();
          } else {
            clearLocalSession();
          }
        } else {
          setToken(storedToken);
          setRefreshToken(storedRefresh);
          const cachedUser =
            getStoredUser() || extractUserFromToken(storedToken, userRef.current || {});
          setUser(cachedUser);
          userRef.current = cachedUser;
          // Refresh profile in the background.
          loadProfile().catch(() => {});
        }
      }

      if (!cancelled) setIsLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [refreshSession, loadProfile, extractUserFromToken, clearLocalSession]);

  // React to token refreshes triggered by the low-level API client.
  useEffect(() => {
    const onSessionExpired = () => {
      clearLocalSession();
      setSessionExpired(true);
    };

    const onTokensRefreshed = (event) => {
      const detail = event.detail || {};
      if (!detail.token) return;
      setToken(detail.token);
      setRefreshToken(detail.refreshToken || getStoredRefreshToken());
      if (detail.user) {
        setUser(detail.user);
        userRef.current = detail.user;
      }
    };

    window.addEventListener('sfne:session-expired', onSessionExpired);
    window.addEventListener('sfne:tokens-refreshed', onTokensRefreshed);

    return () => {
      window.removeEventListener('sfne:session-expired', onSessionExpired);
      window.removeEventListener('sfne:tokens-refreshed', onTokensRefreshed);
    };
  }, [clearLocalSession]);

  // Check every minute whether the access token is close to expiry.
  useEffect(() => {
    if (!token) return undefined;

    const interval = setInterval(() => {
      const current = getStoredAccessToken();
      if (current && isTokenExpired(current)) {
        refreshSession().catch(() => {});
      }
    }, 60 * 1000);

    return () => clearInterval(interval);
  }, [token, refreshSession]);

  // ======================== Action Methods ========================

  const login = useCallback(
    async ({ email, password, rememberMe = true }) => {
      const res = await authApi.login({ email, password });

      if (res.isSuccess && res.object) {
        const accToken = res.object.token || res.object.accessToken || res.object.jwtToken;
        const refToken = res.object.refreshToken || '';

        if (!accToken) {
          return {
            ...res,
            isSuccess: false,
            message: 'User.InvalidJwtToken',
            errors: ['Login succeeded but no access token was returned.'],
          };
        }

        saveSession(
          accToken,
          refToken,
          {
            userId: res.object.userId || res.object.id || '',
            email: res.object.email || email,
            userName: res.object.userName || res.object.username || '',
            firstName: res.object.firstName || '',
            lastName: res.object.lastName || '',
            phoneNumber: res.object.phoneNumber || '',
          },
          rememberMe
        );

        // Load the full account profile in the background.
        loadProfile().catch(() => {});
      }

      return res;
    },
    [saveSession, loadProfile]
  );

  const register = useCallback((data) => authApi.register(data), []);
  const confirmEmail = useCallback(({ userId, code }) => authApi.confirmEmail({ userId, code }), []);
  const resendConfirmEmail = useCallback(({ email }) => authApi.resendConfirmEmail({ email }), []);
  const forgotPassword = useCallback(({ email }) => authApi.forgotPassword({ email }), []);
  const resetPassword = useCallback(
    ({ email, code, newPassword }) => authApi.resetPassword({ email, code, newPassword }),
    []
  );

  const updateProfile = useCallback(
    async (formData) => {
      const res = await authApi.updateAccountInfo(formData);
      if (res.isSuccess) await loadProfile();
      return res;
    },
    [loadProfile]
  );

  const changePassword = useCallback(
    ({ currentPassword, newPassword }) =>
      authApi.changePassword({ currentPassword, newPassword }),
    []
  );

  const value = {
    token,
    refreshToken,
    user,
    isAuthenticated: Boolean(token),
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
    refreshSession,
    loadProfile,
    updateProfile,
    changePassword,
    saveSession,
    open: modalOpener, // For backwards compatibility with previous CTA modal triggers
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
