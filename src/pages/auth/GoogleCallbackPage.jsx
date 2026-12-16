import { useEffect, useRef, useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth, useT } from '../../ctx';
import { D } from '../../data';
import { authApi } from '../../api/auth';
import { getErrorMessage } from '../../api/errorHandler';
import { GoogleIcon } from './LoginPage';

function readPostLoginRedirect() {
  try {
    const value = sessionStorage.getItem('sfne_post_login_redirect');
    sessionStorage.removeItem('sfne_post_login_redirect');
    return value && value.startsWith('/') ? value : '/';
  } catch {
    return '/';
  }
}

export function GoogleCallbackPage() {
  const t = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const { saveSession, loadProfile } = useAuth();

  const [status, setStatus] = useState('loading'); // 'loading' | 'success' | 'error'
  const [errorMessage, setErrorMessage] = useState('');
  const processed = useRef(false);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    async function finishLogin(token, refreshToken, returnedUser) {
      saveSession(token, refreshToken, returnedUser || null, true);
      await loadProfile().catch(() => {});
      setStatus('success');
      const destination = readPostLoginRedirect();
      setTimeout(() => navigate(destination, { replace: true }), 1200);
    }

    async function processOAuthCallback() {
      try {
        const searchParams = new URLSearchParams(location.search);
        const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''));
        const get = (key) => searchParams.get(key) || hashParams.get(key);

        // 1. Error returned by the backend / Google
        const oauthError = get('error');
        if (oauthError) {
          setStatus('error');
          setErrorMessage(
            get('error_description') ||
              get('message') ||
              (document.documentElement.lang === 'ar'
                ? D.auth.googleErrorDesc[0]
                : D.auth.googleErrorDesc[1])
          );
          return;
        }

        // 2. Tokens placed in the query string or hash fragment
        const token = get('token') || get('accessToken') || get('jwtToken');
        const refreshToken = get('refreshToken') || '';

        if (token) {
          await finishLogin(token, refreshToken);
          return;
        }

        // 3. Backend OAuth callback flow (when this page is the redirect URI)
        const code = get('code');
        const state = get('state');

        if (code) {
          const res = await authApi.googleCallback(
            `${window.location.origin}/auth/google-callback`,
            { code, state }
          );

          if (res.isSuccess) {
            const obj = res.object || {};
            const accToken = obj.token || obj.accessToken || obj.jwtToken;
            const refToken = obj.refreshToken || '';
            if (accToken) {
              await finishLogin(accToken, refToken, obj.user || obj);
              return;
            }
          }

          const lang = document.documentElement.lang || 'ar';
          setStatus('error');
          setErrorMessage(getErrorMessage(res, lang));
          return;
        }

        // 4. Cookie mode: backend may have set HttpOnly cookies and redirected back.
        const profile = await loadProfile().catch(() => null);
        if (profile) {
          setStatus('success');
          const destination = readPostLoginRedirect();
          setTimeout(() => navigate(destination, { replace: true }), 800);
          return;
        }

        // 5. Nothing usable in the URL and no active cookie session.
        setStatus('error');
        setErrorMessage(
          document.documentElement.lang === 'ar'
            ? 'لم يتم استلام بيانات الدخول من Google. يرجى المحاولة مرة أخرى.'
            : 'No sign-in data was returned from Google. Please try again.'
        );
      } catch (err) {
        setStatus('error');
        setErrorMessage(err.message || t(D.auth.googleErrorDesc));
      }
    }

    processOAuthCallback();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="auth-page">
      <div className="wrap">
        <div className="auth-card auth-callback-card">
          <div className="google-icon-wrapper">
            <GoogleIcon />
          </div>

          {status === 'loading' && (
            <div className="callback-state" role="status" aria-live="polite">
              <span className="page-spinner" />
              <h3>{t(D.auth.googleLoading)}</h3>
              <p className="muted">{t(D.auth.loginSub)}</p>
            </div>
          )}

          {status === 'success' && (
            <div className="callback-state success" role="status" aria-live="polite">
              <CheckCircle2 size={36} className="text-success" />
              <h3>{t(D.auth.googleSuccess)}</h3>
            </div>
          )}

          {status === 'error' && (
            <div className="callback-state error" role="alert">
              <AlertCircle size={36} className="text-danger" />
              <h3>{t(D.auth.googleErrorTitle)}</h3>
              <p className="auth-error-desc">{errorMessage}</p>
              <div className="callback-actions">
                <Link to="/login" className="btn accent lg">
                  <span>{t(D.auth.backToLogin)}</span>
                </Link>
                <Link to="/" className="btn ghost sm">
                  <span>{t(D.auth.backToHome)}</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
