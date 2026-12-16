import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Lock,
  Mail,
} from 'lucide-react';
import { useAuth, useLangChangeReset, useT } from '../../ctx';
import { D } from '../../data';
import { authApi } from '../../api/auth';
import { captainsApi, normalizeApplication } from '../../api/captains';
import { professionalsApi, normalizeProfessionalApplication } from '../../api/professionals';
import { gymOwnersApi, normalizeGymOwnerApplication } from '../../api/gymOwners';
import {
  getErrorMessage,
  isCaptainApprovalError,
  isEmailNotConfirmedError,
} from '../../api/errorHandler';
import { validateEmail } from '../../utils/validation';
import { formatLocalizedDate } from '../captain/components';
import { GoogleIcon } from './GoogleIcon';

function normalizeRoles(user) {
  const claim = user?.roles || user?.role || [];
  const values = Array.isArray(claim) ? claim : [claim];
  return values.filter(Boolean).map(String);
}

/** The single login form used by /login for every account type. */
export function AuthLoginForm() {
  const t = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const successMessageFromNav = location.state?.message;
  const errorFromNav = location.state?.error;
  const initialEmail = location.state?.email || '';

  const [email, setEmail] = useState(initialEmail);
  const emailRef = useRef(initialEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(errorFromNav || null);
  const [isUnconfirmed, setIsUnconfirmed] = useState(false);
  const [isCaptainApproval, setIsCaptainApproval] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [statusResult, setStatusResult] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);

  const emailError = fieldErrors.email;
  const passwordError = fieldErrors.password;

  const resetStatusBox = () => {
    setStatusResult(null);
    setStatusLoading(false);
  };

  useLangChangeReset(() => {
    setError(null);
    setIsUnconfirmed(false);
    setIsCaptainApproval(false);
    setFieldErrors({});
    resetStatusBox();
  });

  const destinationFromState = () => {
    const from = location.state?.from;
    return (typeof from === 'string' && from) || from?.pathname || '';
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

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
    setIsCaptainApproval(false);
    resetStatusBox();

    try {
      const res = await login({
        email: email.trim(),
        password,
        rememberMe,
      });

      if (res.isSuccess) {
        // Cookie model: login() hydrates user from /Account/info (source of truth).
        const roles = normalizeRoles(res.user);
        const isCaptain = roles.some((role) => role.toLowerCase() === 'captain');
        navigate(
          destinationFromState() || (isCaptain ? '/captain/my-application' : '/'),
          { replace: true }
        );
        return;
      }

      const lang = document.documentElement.lang || 'ar';
      const approvalBlocked = res.status === 403 || isCaptainApprovalError(res);
      setIsUnconfirmed(isEmailNotConfirmedError(res));
      setIsCaptainApproval(approvalBlocked);

      if (approvalBlocked) {
        const lookupEmail = email.trim();

        // Professional flow: if an application exists, redirect to the
        // professional status page (spec requirement) with a clear message.
        try {
          const proRes = await professionalsApi.getStatusByEmail(lookupEmail);
          if (proRes.isSuccess && proRes.object) {
            const proApp = normalizeProfessionalApplication(proRes.object);
            if (proApp.statusKey === 'pending' || proApp.statusKey === 'rejected' || proApp.statusKey === 'approved') {
              navigate(`/professional/status?email=${encodeURIComponent(lookupEmail)}`, {
                replace: true,
                state: {
                  email: lookupEmail,
                  message: D.professional.loginNotApproved,
                  fromLogin403: true,
                },
              });
              return;
            }
          }
        } catch {
          // Fall through to gym owner/captain handling below.
        }

        // Gym owner flow: redirect to gym owner status page when an application exists.
        try {
          const gymRes = await gymOwnersApi.getApplicationStatusByEmail(lookupEmail);
          if (gymRes.isSuccess && gymRes.object) {
            const gymApp = normalizeGymOwnerApplication(gymRes.object);
            if (gymApp.statusKey === 'pending' || gymApp.statusKey === 'rejected' || gymApp.statusKey === 'approved') {
              navigate(`/gym-owner/status?email=${encodeURIComponent(lookupEmail)}`, {
                replace: true,
                state: {
                  email: lookupEmail,
                  message: D.gymOwner.loginNotApproved,
                  fromLogin403: true,
                },
              });
              return;
            }
          }
        } catch {
          // Fall through to captain handling below.
        }

        setError(t(D.captain.loginNotApproved));

        // Captain lookup: show localized pending/rejected box when found.
        setStatusLoading(true);
        try {
          const statusResponse = await captainsApi.getApplicationStatus(lookupEmail);
          if (statusResponse.isSuccess && statusResponse.object) {
            const application = normalizeApplication(statusResponse.object);
            if (
              emailRef.current.trim() === lookupEmail &&
              (application.statusKey === 'pending' ||
                application.statusKey === 'rejected')
            ) {
              setStatusResult(application);
            }
          }
        } catch {
          // The generic 403 message is enough when the lookup is unavailable.
        } finally {
          setStatusLoading(false);
        }
        return;
      }

      // 401 / other errors keep the existing behavior.
      setError(getErrorMessage(res, lang));
    } catch (err) {
      setError(err.message || t(D.auth.genericError));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    const returnUrl = `${window.location.origin}/auth/google-callback`;
    try {
      sessionStorage.setItem(
        'sfne_post_login_redirect',
        destinationFromState() || '/'
      );
    } catch {
      /* storage can be unavailable in private mode */
    }
    window.location.href = authApi.getGoogleLoginUrl(returnUrl);
  };

  const handleEmailChange = (value) => {
    emailRef.current = value;
    setEmail(value);
    resetStatusBox();
    if (fieldErrors.email) {
      setFieldErrors((previous) => ({ ...previous, email: '' }));
    }
  };

  const showStatusBox = Boolean(statusLoading || statusResult);
  const statusLang = document.documentElement.lang || 'ar';

  return (
    <>
      <div className="auth-header">
        <span className="auth-header-icon"><Lock size={26} /></span>
        <h2>{t(D.auth.loginTitle)}</h2>
        <p>{t(D.auth.loginSub)}</p>
      </div>

      {successMessageFromNav && (
        <div className="auth-alert success" role="status">
          <CheckCircle2 size={18} />
          <span>{successMessageFromNav}</span>
        </div>
      )}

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
            {isCaptainApproval && (
              <Link
                to={`/captain/status?email=${encodeURIComponent(email.trim())}`}
                className="auth-alert-action"
              >
                {t(D.captain.trackApplication)} &larr;
              </Link>
            )}
          </div>
        </div>
      )}

      {showStatusBox && (
        <div className="login-status-box" role="status" aria-live="polite">
          {statusLoading ? (
            <div className="auth-helper-text">
              <span className="mini-spinner" />
              <span>{t(D.captain.loadingStatus)}</span>
            </div>
          ) : statusResult?.statusKey === 'pending' ? (
            <>
              <Info size={18} />
              <span>{t(D.captain.loginStatusPending)}</span>
              <div className="login-status-line">
                <span>{t(D.captain.submittedAt)}</span>
                <b>{formatLocalizedDate(statusResult.submittedAt, statusLang)}</b>
              </div>
              <div className="login-status-actions">
                <Link to="/captain/status" className="btn ghost xs">
                  {t(D.captain.trackApplication)}
                </Link>
              </div>
            </>
          ) : statusResult?.statusKey === 'rejected' ? (
            <>
              <AlertCircle size={18} />
              <span>{t(D.captain.loginStatusRejected)}</span>
              {statusResult.rejectionReason && (
                <div className="login-status-line">
                  <span>{t(D.captain.rejectionReason)}</span>
                  <b>{statusResult.rejectionReason}</b>
                </div>
              )}
              <div className="login-status-actions">
                {statusResult.id && (
                  <Link
                    to={`/captain/resubmit/${encodeURIComponent(statusResult.id)}`}
                    state={{ application: statusResult }}
                    className="btn accent xs"
                  >
                    {t(D.captain.editResubmit)}
                  </Link>
                )}
                <Link to="/captain/status" className="btn ghost xs">
                  {t(D.captain.trackApplication)}
                </Link>
              </div>
            </>
          ) : null}
        </div>
      )}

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

      <form className="auth-form login-form" onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="login-email">{t(D.auth.email)}</label>
          <div className={`input-wrap${emailError ? ' invalid' : ''}`}>
            <Mail size={18} className="input-icon" />
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(event) => handleEmailChange(event.target.value)}
              placeholder={t(D.auth.emailPlaceholder)}
              required
              autoComplete="email"
              aria-invalid={Boolean(emailError)}
              aria-describedby={emailError ? 'login-email-error' : undefined}
            />
          </div>
          {emailError && (
            <small id="login-email-error" className="field-error" role="alert">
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
              onChange={(event) => {
                setPassword(event.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((previous) => ({ ...previous, password: '' }));
                }
              }}
              placeholder={t(D.auth.passwordPlaceholder)}
              required
              autoComplete="current-password"
              aria-invalid={Boolean(passwordError)}
              aria-describedby={passwordError ? 'login-password-error' : undefined}
            />
            <button
              type="button"
              className="input-btn"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={t(showPassword ? D.captain.hidePassword : D.captain.showPassword)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {passwordError && (
            <small id="login-password-error" className="field-error" role="alert">
              {passwordError}
            </small>
          )}
        </div>

        <div className="form-group-inline">
          <label className="checkbox-label" htmlFor="login-remember">
            <input
              id="login-remember"
              type="checkbox"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.target.checked)}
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

      <div className="auth-footer-links">
        <span>{t(D.auth.noAccount)}</span>
        <Link to="/register" className="auth-link-bold">
          {t(D.roleChoice.createAccount)}
        </Link>
        <Link to="/captain/status" className="auth-link-bold">
          {t(D.captain.trackApplication)}
        </Link>
      </div>
    </>
  );
}
