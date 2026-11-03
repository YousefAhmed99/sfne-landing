import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../api/auth';
import {
  getStoredAccessToken,
  getStoredRefreshToken,
  getStoredUser,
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

  // Helper to extract user profile from token claims
  const extractUserFromToken = useCallback((jwtToken, fallback = {}) => {
    if (!jwtToken) return null;
    const claims = parseJwt(jwtToken) || {};
    return {
      userId: fallback.userId || claims.sub || claims.nameid || claims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] || '',
      email: fallback.email || claims.email || claims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] || '',
      userName: fallback.userName || claims.unique_name || claims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] || '',
      firstName: fallback.firstName || '',
      lastName: fallback.lastName || '',
      phoneNumber: fallback.phoneNumber || '',
      profileImageUrl: fallback.profileImageUrl || '',
      roles: claims.role || claims['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] || [],
    };
  }, []);

  // Save session to state & localStorage
  const saveSession = useCallback((newToken, newRefreshToken, userData = null) => {
    setToken(newToken);
    setRefreshToken(newRefreshToken);

    const mergedUser = userData
      ? { ...userData }
      : extractUserFromToken(newToken);

    setUser(mergedUser);
    setStoredSession(newToken, newRefreshToken, mergedUser);
  }, [extractUserFromToken]);

  // Logout & clear session
  const logout = useCallback(async () => {
    const curToken = token || getStoredAccessToken();
    const curRefresh = refreshToken || getStoredRefreshToken();

    try {
      if (curToken && curRefresh) {
        await authApi.revokeRefreshToken({ token: curToken, refreshToken: curRefresh });
      }
      await authApi.logout();
    } catch (err) {
      console.warn('Logout cleanup warning:', err);
    } finally {
      setToken(null);
      setRefreshToken(null);
      setUser(null);
      clearStoredSession();
    }
  }, [token, refreshToken]);

  // Load account info from backend
  const loadProfile = useCallback(async () => {
    const curToken = token || getStoredAccessToken();
    if (!curToken) return null;

    try {
      const res = await authApi.getAccountInfo();
      if (res.isSuccess && res.object) {
        setUser((prev) => {
          const updated = {
            ...prev,
            ...res.object,
            firstName: res.object.firstName || res.object.FirstName || prev?.firstName || '',
            lastName: res.object.lastName || res.object.LastName || prev?.lastName || '',
            email: res.object.email || res.object.Email || prev?.email || '',
            userName: res.object.userName || res.object.UserName || prev?.userName || '',
            phoneNumber: res.object.phoneNumber || res.object.PhoneNumber || prev?.phoneNumber || '',
            profileImageUrl: res.object.profileImageUrl || res.object.ProfileImageUrl || prev?.profileImageUrl || '',
          };
          setStoredSession(curToken, refreshToken || getStoredRefreshToken(), updated);
          return updated;
        });
        return res.object;
      }
    } catch (err) {
      console.error('Failed to load profile:', err);
    }
    return null;
  }, [token, refreshToken]);

  // Refresh token session
  const refreshSession = useCallback(async () => {
    const curToken = token || getStoredAccessToken();
    const curRefresh = refreshToken || getStoredRefreshToken();

    if (!curToken || !curRefresh) {
      await logout();
      return false;
    }

    try {
      const res = await authApi.refreshToken({ token: curToken, refreshToken: curRefresh });
      if (res.isSuccess && res.object) {
        const newToken = res.object.token || res.object.accessToken || curToken;
        const newRefresh = res.object.refreshToken || curRefresh;
        saveSession(newToken, newRefresh);
        return true;
      } else {
        await logout();
        return false;
      }
    } catch {
      await logout();
      return false;
    }
  }, [token, refreshToken, saveSession, logout]);

  // Initial check on mount
  useEffect(() => {
    async function initAuth() {
      const storedToken = getStoredAccessToken();
      const storedRefresh = getStoredRefreshToken();

      if (storedToken) {
        if (isTokenExpired(storedToken)) {
          if (storedRefresh) {
            await refreshSession();
          } else {
            clearStoredSession();
            setToken(null);
            setUser(null);
          }
        } else {
          // Token is valid
          const parsedUser = getStoredUser() || extractUserFromToken(storedToken);
          setUser(parsedUser);
          // Refresh profile in background
          loadProfile().catch(() => {});
        }
      }
      setIsLoading(false);
    }

    initAuth();

    // Listen to session expired events from apiFetch
    const handleExpired = () => {
      logout();
    };
    window.addEventListener('sfne:session-expired', handleExpired);

    return () => {
      window.removeEventListener('sfne:session-expired', handleExpired);
    };
  }, [refreshSession, loadProfile, extractUserFromToken, logout]);

  // Auto-refresh interval (every 4 minutes check if token is getting close to expiry)
  useEffect(() => {
    if (!token) return;

    const interval = setInterval(() => {
      if (token && isTokenExpired(token)) {
        refreshSession().catch(() => {});
      }
    }, 60 * 1000);

    return () => clearInterval(interval);
  }, [token, refreshSession]);

  // ======================== Action Methods ========================

  const login = async ({ email, password }) => {
    const res = await authApi.login({ email, password });
    if (res.isSuccess && res.object) {
      const accToken = res.object.token || res.object.accessToken || res.object.jwtToken;
      const refToken = res.object.refreshToken || '';
      saveSession(accToken, refToken, {
        userId: res.object.userId || res.object.id,
        email: res.object.email || email,
        userName: res.object.userName || '',
        firstName: res.object.firstName || '',
        lastName: res.object.lastName || '',
      });
      // Load full account profile
      loadProfile().catch(() => {});
    }
    return res;
  };

  const register = async (data) => {
    return authApi.register(data);
  };

  const confirmEmail = async ({ userId, code }) => {
    return authApi.confirmEmail({ userId, code });
  };

  const resendConfirmEmail = async ({ email }) => {
    return authApi.resendConfirmEmail({ email });
  };

  const forgotPassword = async ({ email }) => {
    return authApi.forgotPassword({ email });
  };

  const resetPassword = async ({ email, code, newPassword }) => {
    return authApi.resetPassword({ email, code, newPassword });
  };

  const updateProfile = async (formData) => {
    const res = await authApi.updateAccountInfo(formData);
    if (res.isSuccess) {
      await loadProfile();
    }
    return res;
  };

  const changePassword = async ({ currentPassword, newPassword }) => {
    return authApi.changePassword({ currentPassword, newPassword });
  };

  const value = {
    token,
    refreshToken,
    user,
    isAuthenticated: Boolean(token && user),
    isLoading,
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
