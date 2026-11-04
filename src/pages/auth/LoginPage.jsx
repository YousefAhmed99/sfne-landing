import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { useAuth, useT, useLangChangeReset } from '../../ctx';
import { D } from '../../data';
import { authApi } from '../../api/auth';
import { getErrorMessage, isEmailNotConfirmedError } from '../../api/errorHandler';
import { validateEmail } from '../../utils/validation';

export function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

export function LoginPage() {
  const t = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const successMessageFromNav = location.state?.message;
  const errorFromNav = location.state?.error;
  const initialEmail = location.state?.email || '';

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(errorFromNav || null);
  const [isUnconfirmed, setIsUnconfirmed] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const emailError = fieldErrors.email;
  const passwordError = fieldErrors.password;

  useLangChangeReset(() => {
    setError(null);
    setIsUnconfirmed(false);
    setFieldErrors({});
  });

  const handleSubmit = async (e) => {
    e.preventDefault();

    const nextErrors = {};
    const emailState = validateEmail(email);
    if (emailState === 'required') nextErrors.email = t(D.auth.emailRequired);
    else if (emailState === 'invalid') nextErrors.email = t(D.auth.emailInvalid);
    if (!password) nextErrors.password = t(D.auth.requiredPassword);

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsLoading(true);
    setError(null);
    setIsUnconfirmed(false);

    try {
      const res = await login({ email: email.trim(), password, rememberMe });

      if (res.isSuccess) {
        const from = location.state?.from;
        const destination =
          (typeof from === 'string' && from) || from?.pathname || '/';
        navigate(destination, { replace: true });
      } else {
        const lang = document.documentElement.lang || 'ar';
        setError(getErrorMessage(res, lang));
        setIsUnconfirmed(isEmailNotConfirmedError(res));
      }
    } catch (err) {
      setError(err.message || t(D.auth.genericError));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    const returnUrl = `${window.location.origin}/auth/google-callback`;
    try {
      const from = location.state?.from;
      const destination =
        (typeof from === 'string' && from) || from?.pathname || '/';
      sessionStorage.setItem('sfne_post_login_redirect', destination);
    } catch {
      /* storage can be unavailable in private mode */
    }
    window.location.href = authApi.getGoogleLoginUrl(returnUrl);
  };

  return (
    <div className="auth-page">
      <div className="wrap">
        <div className="auth-card">
          <Link to="/" className="auth-back-link">
            <ArrowRight size={16} className="flip" />
            <span>{t(D.auth.backToHome)}</span>
          </Link>

          <div className="auth-header">
            <h2>{t(D.auth.loginTitle)}</h2>
            <p>{t(D.auth.loginSub)}</p>
          </div>

          {/* Success banner if routed from registration / password reset */}
          {successMessageFromNav && (
            <div className="auth-alert success" role="status">
              <CheckCircle2 size={18} />
              <span>{successMessageFromNav}</span>
            </div>
          )}

          {/* Error banner (login errors + expired session notices) */}
          {error && (
            <div className="auth-alert error" role="alert">
              <AlertCircle size={18} />
              <div className="auth-alert-content">
                <span>{error}</span>
                {isUnconfirmed && (
                  <Link
                    to={`/confirm-email?email=${encodeURIComponent(email.trim())}`}
                    className="auth-alert-action"
                  >
                    {t(D.auth.verifyAccountBtn)} &larr;
                  </Link>
                )}
              </div>
            </div>
          )}

          {/* Google OAuth Button */}
          <button
            type="button"
            className="btn-google"
            onClick={handleGoogleSignIn}
            disabled={isLoading}
          >
            <GoogleIcon />
            <span>{t(D.auth.googleBtn)}</span>
          </button>

          <div className="auth-divider">
            <span>{t(D.auth.orDivider)}</span>
          </div>

          {/* Standard Login Form */}
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="login-email">{t(D.auth.email)}</label>
              <div className={`input-wrap${emailError ? ' invalid' : ''}`}>
                <Mail size={18} className="input-icon" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
                  }}
                  placeholder="name@example.com"
                  required
                  autoComplete="email"
                  dir="ltr"
                  aria-invalid={Boolean(emailError)}
                  aria-describedby={emailError ? 'login-email-error' : undefined}
                />
              </div>
              {emailError && (
                <small id="login-email-error" className="field-error">
                  {emailError}
                </small>
              )}
            </div>

            <div className="form-group">
              <div className="label-row">
                <label htmlFor="login-password">{t(D.auth.password)}</label>
                <Link to="/forgot-password" className="auth-link-sm">
                  {t(D.auth.forgotLink)}
                </Link>
              </div>
              <div className={`input-wrap${passwordError ? ' invalid' : ''}`}>
                <Lock size={18} className="input-icon" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
                  }}
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                  dir="ltr"
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={passwordError ? 'login-password-error' : undefined}
                />
                <button
                  type="button"
                  className="input-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {passwordError && (
                <small id="login-password-error" className="field-error">
                  {passwordError}
                </small>
              )}
            </div>

            <div className="form-group-inline">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>{t(D.auth.rememberMe)}</span>
              </label>
            </div>

            <button
              type="submit"
              className="btn accent lg auth-submit-btn"
              disabled={isLoading || !email || !password}
            >
              {isLoading ? (
                <span className="btn-spinner" />
              ) : (
                <span>{t(D.auth.loginBtn)}</span>
              )}
            </button>
          </form>

          <div className="auth-footer-prompt">
            <span>{t(D.auth.noAccount)}</span>
            <Link to="/register" className="auth-link-bold">
              {t(D.auth.signUpNow)}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
