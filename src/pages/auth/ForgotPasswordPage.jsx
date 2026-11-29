import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, AlertCircle, ArrowRight, Info } from 'lucide-react';
import { useAuth, useT, useLangChangeReset } from '../../ctx';
import { D } from '../../data';
import { getErrorMessage, isEmailNotConfirmedError } from '../../api/errorHandler';
import { validateEmail } from '../../utils/validation';

export function ForgotPasswordPage() {
  const t = useT();
  const navigate = useNavigate();
  const { forgotPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isUnconfirmed, setIsUnconfirmed] = useState(false);
  const [fieldError, setFieldError] = useState('');

  useLangChangeReset(() => {
    setError(null);
    setIsUnconfirmed(false);
    setFieldError('');
  });

  const handleSubmit = async (e) => {
    e.preventDefault();

    const emailState = validateEmail(email);
    if (emailState) {
      setFieldError(emailState === 'invalid' ? t(D.auth.emailInvalid) : t(D.auth.emailRequired));
      return;
    }

    setIsLoading(true);
    setError(null);
    setIsUnconfirmed(false);

    try {
      const res = await forgotPassword({ email: email.trim() });

      if (res.isSuccess) {
        const message =
          document.documentElement.lang === 'ar'
            ? 'تم إرسال رمز استعادة كلمة المرور إلى بريدك الإلكتروني.'
            : 'A password reset code has been sent to your email.';

        navigate(`/reset-password?email=${encodeURIComponent(email.trim())}`, {
          state: { email: email.trim(), message },
        });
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
            <h2>{t(D.auth.forgotTitle)}</h2>
            <p>{t(D.auth.forgotSub)}</p>
          </div>

          <p className="auth-helper-text">
            <Info size={14} />
            <span>{t(D.auth.forgotNote)}</span>
          </p>

          {error && (
            <div className="auth-alert error" role="alert">
              <AlertCircle size={18} />
              <div className="auth-alert-content">
                <span>{error}</span>
                {isUnconfirmed && email && (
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

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="forgot-email">{t(D.auth.email)}</label>
              <div className={`input-wrap${fieldError ? ' invalid' : ''}`}>
                <Mail size={18} className="input-icon" />
                <input
                  id="forgot-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldError) setFieldError('');
                  }}
                  placeholder={t(D.auth.emailPlaceholder)}
                  required
                  dir="ltr"
                  autoComplete="email"
                  aria-invalid={Boolean(fieldError)}
                  autoFocus
                />
              </div>
              {fieldError && <small className="field-error">{fieldError}</small>}
            </div>

            <button
              type="submit"
              className="btn accent lg auth-submit-btn"
              disabled={isLoading || !email}
            >
              {isLoading ? (
                <span className="btn-spinner" />
              ) : (
                <span>{t(D.auth.sendResetBtn)}</span>
              )}
            </button>
          </form>

          <div className="auth-footer-prompt">
            <span>{t(D.auth.hasAccount)}</span>
            <Link to="/login" className="auth-link-bold">
              {t(D.auth.backToLogin)}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
