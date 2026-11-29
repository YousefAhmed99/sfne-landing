import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Mail,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Check,
  X,
  ArrowRight,
  RefreshCw,
  Info,
} from 'lucide-react';
import { useAuth, useT, useLangChangeReset } from '../../ctx';
import { D } from '../../data';
import { getErrorMessage, isInvalidCodeError } from '../../api/errorHandler';
import {
  getPasswordChecks,
  isPasswordValid,
  validateCode,
  validateEmail,
} from '../../utils/validation';

export function ResetPasswordPage() {
  const t = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const { resetPassword, forgotPassword } = useAuth();

  const searchParams = new URLSearchParams(location.search);
  const initialEmail = searchParams.get('email') || location.state?.email || '';
  const initialCode = searchParams.get('code') || '';
  const initialMessage = location.state?.message || '';

  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState(initialCode);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState(null);
  const [errorIsCode, setErrorIsCode] = useState(false);
  const [success, setSuccess] = useState(initialMessage ? { text: initialMessage } : null);
  const [fieldErrors, setFieldErrors] = useState({});

  // Password criteria check
  const checks = getPasswordChecks(newPassword);
  const passwordValid = isPasswordValid(newPassword);
  const doPasswordsMatch =
    newPassword.length > 0 && newPassword === confirmPassword;

  useLangChangeReset(() => {
    setError(null);
    setSuccess(null);
    setFieldErrors({});
  });

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => setCooldown((prev) => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const validateForm = () => {
    const errors = {};

    const emailState = validateEmail(email);
    if (emailState) {
      errors.email =
        emailState === 'invalid' ? t(D.auth.emailInvalid) : t(D.auth.emailRequired);
    }
    if (validateCode(code)) errors.code = t(D.auth.codeRequired);
    if (!passwordValid) errors.newPassword = t(D.auth.pwRequirementsError);
    if (!doPasswordsMatch) errors.confirmPassword = t(D.auth.passwordsNoMatchInline);

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setErrorIsCode(false);
    setSuccess(null);

    if (!validateForm()) return;

    setIsLoading(true);

    try {
      const res = await resetPassword({
        email: email.trim(),
        code: code.trim(),
        newPassword,
      });

      if (res.isSuccess) {
        setSuccess({
          text:
            document.documentElement.lang === 'ar'
              ? 'تم تغيير كلمة المرور بنجاح! سيتم تحويلك إلى تسجيل الدخول...'
              : 'Password reset successfully! Redirecting to login...',
        });

        setTimeout(() => {
          navigate('/login', {
            replace: true,
            state: {
              email: email.trim(),
              message:
                document.documentElement.lang === 'ar'
                  ? 'تم تغيير كلمة المرور بنجاح. يمكنك تسجيل الدخول الآن.'
                  : 'Password updated. You can now log in with your new password.',
            },
          });
        }, 2000);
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
  };

  const handleResend = async () => {
    if (cooldown > 0 || isResending) return;

    const emailState = validateEmail(email);
    if (emailState) {
      setFieldErrors((prev) => ({
        ...prev,
        email: emailState === 'invalid' ? t(D.auth.emailInvalid) : t(D.auth.emailRequired),
      }));
      return;
    }

    setIsResending(true);
    setError(null);
    setErrorIsCode(false);

    try {
      const res = await forgotPassword({ email: email.trim() });
      if (res.isSuccess) {
        setSuccess({
          text:
            document.documentElement.lang === 'ar'
              ? 'تم إرسال رمز استعادة جديد إلى بريدك الإلكتروني.'
              : 'A new reset code was sent to your email.',
        });
        setCooldown(60);
      } else {
        const lang = document.documentElement.lang || 'ar';
        setError(getErrorMessage(res, lang));
      }
    } catch (err) {
      setError(err.message || t(D.auth.genericError));
    } finally {
      setIsResending(false);
    }
  };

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
              <KeyRound size={32} />
            </div>
            <h2>{t(D.auth.resetTitle)}</h2>
            <p>{t(D.auth.resetSub)}</p>
          </div>

          <p className="auth-helper-text">
            <Info size={14} />
            <span>{t(D.auth.verifyCodeHelp)}</span>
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
                    {cooldown > 0
                      ? `${t(D.auth.resendIn)} ${cooldown} ${t(D.auth.seconds)}`
                      : t(D.auth.requestNewCode)}
                  </button>
                )}
              </div>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="reset-email">{t(D.auth.email)}</label>
              <div className={`input-wrap${fieldErrors.email ? ' invalid' : ''}`}>
                <Mail size={18} className="input-icon" />
                <input
                  id="reset-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
                  }}
                  placeholder={t(D.auth.emailPlaceholder)}
                  required
                  dir="ltr"
                  autoComplete="email"
                  aria-invalid={Boolean(fieldErrors.email)}
                />
              </div>
              {fieldErrors.email && (
                <small className="field-error">{fieldErrors.email}</small>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="reset-code">{t(D.auth.codeLabel)}</label>
              <div className={`input-wrap${fieldErrors.code ? ' invalid' : ''}`}>
                <KeyRound size={18} className="input-icon" />
                <input
                  id="reset-code"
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
                  aria-invalid={Boolean(fieldErrors.code)}
                />
              </div>
              {fieldErrors.code && <small className="field-error">{fieldErrors.code}</small>}
            </div>

            <div className="form-group">
              <label htmlFor="reset-newpass">{t(D.auth.newPassword)}</label>
              <div className={`input-wrap${fieldErrors.newPassword ? ' invalid' : ''}`}>
                <Lock size={18} className="input-icon" />
                <input
                  id="reset-newpass"
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (fieldErrors.newPassword) {
                      setFieldErrors((p) => ({ ...p, newPassword: '' }));
                    }
                  }}
                  placeholder={t(D.auth.passwordPlaceholder)}
                  required
                  dir="ltr"
                  autoComplete="new-password"
                  aria-invalid={Boolean(fieldErrors.newPassword)}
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
              {fieldErrors.newPassword && (
                <small className="field-error">{fieldErrors.newPassword}</small>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="reset-confirmpass">{t(D.auth.confirmPassword)}</label>
              <div className={`input-wrap${fieldErrors.confirmPassword ? ' invalid' : ''}`}>
                <Lock size={18} className="input-icon" />
                <input
                  id="reset-confirmpass"
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (fieldErrors.confirmPassword) {
                      setFieldErrors((p) => ({ ...p, confirmPassword: '' }));
                    }
                  }}
                  placeholder={t(D.auth.passwordPlaceholder)}
                  required
                  dir="ltr"
                  autoComplete="new-password"
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                />
                <button
                  type="button"
                  className="input-btn"
                  onClick={() => setShowConfirm(!showConfirm)}
                  aria-label={showConfirm ? 'Hide password' : 'Show password'}
                >
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <small className="field-error">{fieldErrors.confirmPassword}</small>
              )}
            </div>

            {/* Password Criteria */}
            {newPassword.length > 0 && (
              <div className="pw-criteria-box">
                <span className="pw-criteria-title">{t(D.auth.pwRequirements)}</span>
                <div className="pw-criteria-grid">
                  {[
                    ['pwLength', checks.pwLength],
                    ['pwUpper', checks.pwUpper],
                    ['pwLower', checks.pwLower],
                    ['pwNumber', checks.pwNumber],
                    ['pwSymbol', checks.pwSymbol],
                  ].map(([key, valid]) => (
                    <div key={key} className={`pw-check-item ${valid ? 'valid' : ''}`}>
                      {valid ? <Check size={14} /> : <X size={14} />}
                      <span>{t(D.auth[key])}</span>
                    </div>
                  ))}
                  {confirmPassword.length > 0 && (
                    <div className={`pw-check-item ${doPasswordsMatch ? 'valid' : ''}`}>
                      {doPasswordsMatch ? <Check size={14} /> : <X size={14} />}
                      <span>
                        {doPasswordsMatch ? t(D.auth.pwMatch) : t(D.auth.pwNoMatch)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            <button
              type="submit"
              className="btn accent lg auth-submit-btn"
              disabled={isLoading || !email || !code || !passwordValid || !doPasswordsMatch}
            >
              {isLoading ? (
                <span className="btn-spinner" />
              ) : (
                <span>{t(D.auth.setNewPassBtn)}</span>
              )}
            </button>
          </form>

          <div className="auth-resend-box">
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
                <span>{t(D.auth.resendResetBtn)}</span>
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
