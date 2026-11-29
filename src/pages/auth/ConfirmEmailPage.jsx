import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Mail,
  KeyRound,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  UserRound,
  Info,
} from 'lucide-react';
import { useAuth, useT, useLangChangeReset } from '../../ctx';
import { D } from '../../data';
import { getErrorMessage, isInvalidCodeError } from '../../api/errorHandler';
import { validateCode, validateEmail } from '../../utils/validation';

const PENDING_KEY = 'sfne_pending_confirmation';

function readPendingConfirmation() {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function ConfirmEmailPage() {
  const t = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const { confirmEmail, resendConfirmEmail } = useAuth();

  const searchParams = new URLSearchParams(location.search);
  const pending = readPendingConfirmation();

  const paramEmail =
    searchParams.get('email') || location.state?.email || pending.email || '';
  const paramUserId =
    searchParams.get('userId') || location.state?.userId || pending.userId || '';
  const paramCode = searchParams.get('code') || '';
  const initialMessage = location.state?.message || '';

  const [email, setEmail] = useState(paramEmail);
  const [userId, setUserId] = useState(paramUserId);
  const [code, setCode] = useState(paramCode);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState(null);
  const [errorIsCode, setErrorIsCode] = useState(false);
  const [success, setSuccess] = useState(initialMessage ? { text: initialMessage } : null);
  const [cooldown, setCooldown] = useState(0);
  const [fieldErrors, setFieldErrors] = useState({});
  const autoSubmitted = useRef(false);

  useLangChangeReset(() => {
    setError(null);
    setSuccess(null);
    setFieldErrors({});
  });

  // Resend cooldown timer
  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => setCooldown((prev) => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  // Auto-submit when the confirmation link already contains userId + code.
  useEffect(() => {
    if (autoSubmitted.current) return;
    if (paramUserId && paramCode) {
      autoSubmitted.current = true;
      handleSubmit({ preventDefault() {} });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();

    const nextErrors = {};
    if (!userId.trim()) nextErrors.userId = t(D.auth.userIdLabel);
    const codeState = validateCode(code);
    if (codeState) nextErrors.code = t(D.auth.codeRequired);

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsLoading(true);
    setError(null);
    setErrorIsCode(false);
    setSuccess(null);

    try {
      const res = await confirmEmail({
        userId: userId.trim(),
        code: code.trim(),
      });

      if (res.isSuccess) {
        try {
          sessionStorage.removeItem(PENDING_KEY);
        } catch {
          /* ignore */
        }

        setSuccess({
          text:
            document.documentElement.lang === 'ar'
              ? 'تم تأكيد بريدك الإلكتروني بنجاح! سيتم تحويلك إلى صفحة تسجيل الدخول...'
              : 'Email verified successfully! Redirecting to login...',
          verified: true,
        });

        setTimeout(() => {
          navigate('/login', {
            replace: true,
            state: {
              email: email.trim(),
              message:
                document.documentElement.lang === 'ar'
                  ? 'تم تأكيد الحساب بنجاح. يمكنك تسجيل الدخول الآن.'
                  : 'Account confirmed. You can now log in.',
            },
          });
        }, 2200);
      } else {
        const lang = document.documentElement.lang || 'ar';
        setError(getErrorMessage(res, lang));
        setErrorIsCode(isInvalidCodeError(res));
      }
    } catch (err) {
      setError(err.message || t(D.auth.genericError));
    } finally {
      setIsLoading(false);
    }
  }

  async function handleResend() {
    if (cooldown > 0 || isResending) return;

    const emailState = validateEmail(email);
    if (emailState) {
      setError(
        emailState === 'invalid' ? t(D.auth.emailInvalid) : t(D.auth.emailRequired)
      );
      return;
    }

    setIsResending(true);
    setError(null);
    setErrorIsCode(false);

    try {
      const res = await resendConfirmEmail({ email: email.trim() });
      if (res.isSuccess) {
        const newUserId = res.object?.userId || res.object?.id || userId;
        setUserId(newUserId);
        try {
          sessionStorage.setItem(
            PENDING_KEY,
            JSON.stringify({ email: email.trim(), userId: newUserId })
          );
        } catch {
          /* ignore */
        }
        setSuccess({
          text:
            document.documentElement.lang === 'ar'
              ? 'تمت إعادة إرسال رمز التأكيد إلى بريدك الإلكتروني بنجاح.'
              : 'Confirmation code resent to your email.',
        });
        setCooldown(60);
      } else {
        const lang = document.documentElement.lang || 'ar';
        setError(getErrorMessage(res, lang));
        setErrorIsCode(isInvalidCodeError(res));
      }
    } catch (err) {
      setError(err.message || t(D.auth.genericError));
    } finally {
      setIsResending(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="wrap">
        <div className="auth-card">
          <Link to="/login" className="auth-back-link">
            <ArrowRight size={16} className="flip" />
            <span>{t(D.auth.backToLogin)}</span>
          </Link>

          <div className="auth-header">
            <div className="auth-header-icon">
              <Mail size={32} />
            </div>
            <h2>{t(D.auth.confirmTitle)}</h2>
            <p>{t(D.auth.confirmSub)}</p>
          </div>

          <p className="auth-helper-text">
            <Info size={14} />
            <span>{t(D.auth.confirmHelp)}</span>
          </p>

          {success && (
            <div className="auth-alert success" role="status">
              <CheckCircle2 size={18} />
              <span>{success.text}</span>
            </div>
          )}

          {error && (
            <div className="auth-alert error" role="alert">
              <AlertCircle size={18} />
              <div className="auth-alert-content">
                <span>{error}</span>
                {errorIsCode && (
                  <button
                    type="button"
                    className="auth-alert-action link-button"
                    onClick={handleResend}
                    disabled={isResending || cooldown > 0}
                  >
                    {t(D.auth.requestNewCode)}
                  </button>
                )}
              </div>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <div className="label-row">
                <label htmlFor="confirm-user">{t(D.auth.userIdLabel)}</label>
                <small className="label-hint">{t(D.auth.userIdHint)}</small>
              </div>
              <div className={`input-wrap${fieldErrors.userId ? ' invalid' : ''}`}>
                <UserRound size={18} className="input-icon" />
                <input
                  id="confirm-user"
                  type="text"
                  value={userId}
                  onChange={(e) => {
                    setUserId(e.target.value);
                    if (fieldErrors.userId) setFieldErrors((p) => ({ ...p, userId: '' }));
                  }}
                  placeholder={t(D.auth.userIdPlaceholder)}
                  required
                  dir="ltr"
                  autoComplete="off"
                  aria-invalid={Boolean(fieldErrors.userId)}
                />
              </div>
              {fieldErrors.userId && (
                <small className="field-error">{fieldErrors.userId}</small>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="confirm-code">{t(D.auth.codeLabel)}</label>
              <div className={`input-wrap${fieldErrors.code ? ' invalid' : ''}`}>
                <KeyRound size={18} className="input-icon" />
                <input
                  id="confirm-code"
                  type="text"
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    if (fieldErrors.code) setFieldErrors((p) => ({ ...p, code: '' }));
                  }}
                  placeholder={t(D.auth.codePlaceholder)}
                  required
                  dir="ltr"
                  autoComplete="one-time-code"
                  autoFocus={!paramCode}
                  aria-invalid={Boolean(fieldErrors.code)}
                />
              </div>
              {fieldErrors.code && <small className="field-error">{fieldErrors.code}</small>}
              <small className="label-hint">{t(D.auth.verifyCodeHelp)}</small>
            </div>

            <button
              type="submit"
              className="btn accent lg auth-submit-btn"
              disabled={isLoading || !code || !userId}
            >
              {isLoading ? (
                <span className="btn-spinner" />
              ) : (
                <span>{t(D.auth.confirmBtn)}</span>
              )}
            </button>
          </form>

          {/* Resend section */}
          <div className="auth-resend-box">
            <div className="form-group">
              <label htmlFor="confirm-email">{t(D.auth.email)}</label>
              <div className="input-wrap">
                <Mail size={18} className="input-icon" />
                <input
                  id="confirm-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t(D.auth.emailPlaceholder)}
                  dir="ltr"
                  autoComplete="email"
                />
              </div>
            </div>

            <button
              type="button"
              className="btn ghost sm resend-btn"
              onClick={handleResend}
              disabled={isResending || cooldown > 0}
            >
              <RefreshCw size={14} className={isResending ? 'spin' : ''} />
              {cooldown > 0 ? (
                <span>
                  {t(D.auth.resendIn)} {cooldown} {t(D.auth.seconds)}
                </span>
              ) : (
                <span>{t(D.auth.resendBtn)}</span>
              )}
            </button>
          </div>

          <div className="auth-footer-prompt">
            <Link to="/login" className="auth-link-bold">
              {t(D.auth.backToLogin)}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
