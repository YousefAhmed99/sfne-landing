import { useEffect, useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth, useT } from '../../ctx';
import { D } from '../../data';
import { authApi } from '../../api/auth';
import { GoogleIcon } from './LoginPage';

export function GoogleCallbackPage() {
  const t = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const { saveSession, loadProfile } = useAuth();

  const [status, setStatus] = useState('loading'); // 'loading' | 'success' | 'error'
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    async function processOAuthCallback() {
      try {
        const searchParams = new URLSearchParams(location.search);
        const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''));

        // Check for error in query or hash
        const error = searchParams.get('error') || hashParams.get('error');
        if (error) {
          setStatus('error');
          setErrorMessage(
            searchParams.get('error_description') ||
            searchParams.get('message') ||
            (document.documentElement.lang === 'ar'
              ? 'فشلت عملية المصادقة عبر Google. يرجى المحاولة مجدداً.'
              : 'Google authentication failed. Please try again.')
          );
          return;
        }

        // Check for tokens directly passed in query or hash
        const token =
          searchParams.get('token') ||
          searchParams.get('accessToken') ||
          hashParams.get('token') ||
          hashParams.get('accessToken');

        const refreshToken =
          searchParams.get('refreshToken') || hashParams.get('refreshToken') || '';

        if (token) {
          saveSession(token, refreshToken);
          await loadProfile().catch(() => {});
          setStatus('success');
          setTimeout(() => {
            navigate('/', { replace: true });
          }, 1500);
          return;
        }

        // If backend callback needs to be triggered
        const res = await authApi.googleCallback(window.location.href);

        if (res.isSuccess && res.object) {
          const accToken = res.object.token || res.object.accessToken;
          const refToken = res.object.refreshToken || '';
          saveSession(accToken, refToken, {
            userId: res.object.userId || res.object.id,
            email: res.object.email || '',
            userName: res.object.userName || '',
          });
          await loadProfile().catch(() => {});
          setStatus('success');
          setTimeout(() => {
            navigate('/', { replace: true });
          }, 1500);
        } else {
          setStatus('error');
          setErrorMessage(
            res.errors?.[0] ||
            res.message ||
            (document.documentElement.lang === 'ar'
              ? 'تعذر التحقق من تسجيل الدخول عبر Google.'
              : 'Unable to verify Google sign-in.')
          );
        }
      } catch (err) {
        setStatus('error');
        setErrorMessage(err.message || 'An unexpected error occurred during Google sign-in.');
      }
    }

    processOAuthCallback();
  }, [location, saveSession, loadProfile, navigate]);

  return (
    <div className="auth-page">
      <div className="wrap">
        <div className="auth-card auth-callback-card">
          <div className="google-icon-wrapper">
            <GoogleIcon />
          </div>

          {status === 'loading' && (
            <div className="callback-state">
              <span className="page-spinner" />
              <h3>{t(D.auth.googleLoading)}</h3>
              <p className="muted">{t(D.auth.loginSub)}</p>
            </div>
          )}

          {status === 'success' && (
            <div className="callback-state success">
              <CheckCircle2 size={36} className="text-success" />
              <h3>{t(D.auth.googleSuccess)}</h3>
            </div>
          )}

          {status === 'error' && (
            <div className="callback-state error">
              <AlertCircle size={36} className="text-danger" />
              <h3>{t(['خطأ في تسجيل الدخول', 'Sign-in Failed'])}</h3>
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
