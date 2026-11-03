import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, KeyRound, AlertCircle, CheckCircle2, ArrowRight, RefreshCw } from 'lucide-react';
import { useAuth, useT } from '../../ctx';
import { D } from '../../data';
import { getErrorMessage } from '../../api/errorHandler';

export function ConfirmEmailPage() {
  const t = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const { confirmEmail, resendConfirmEmail } = useAuth();

  // Extract from query params or route state
  const searchParams = new URLSearchParams(location.search);
  const paramEmail = searchParams.get('email') || location.state?.email || '';
  const paramUserId = searchParams.get('userId') || location.state?.userId || '';
  const paramCode = searchParams.get('code') || '';
  const initialMessage = location.state?.message || '';

  const [emailOrUserId, setEmailOrUserId] = useState(paramUserId || paramEmail);
  const [code, setCode] = useState(paramCode);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(initialMessage ? { text: initialMessage } : null);
  const [cooldown, setCooldown] = useState(0);

  // Resend cooldown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!code || !emailOrUserId) return;

    setIsLoading(true);
    setError(null);

    try {
      // Send confirmation to backend: { userId: emailOrUserId, code }
      const res = await confirmEmail({
        userId: emailOrUserId.trim(),
        code: code.trim(),
      });

      if (res.isSuccess) {
        setSuccess({
          text:
            document.documentElement.lang === 'ar'
              ? 'تم تأكيد بريدك الإلكتروني بنجاح! سيتم تحويلك إلى صفحة تسجيل الدخول...'
              : 'Email verified successfully! Redirecting to login...',
          verified: true,
        });

        setTimeout(() => {
          navigate('/login', {
            state: {
              email: emailOrUserId.includes('@') ? emailOrUserId : '',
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
      }
    } catch (err) {
      setError(err.message || 'Verification failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || isResending) return;

    const emailToSend = emailOrUserId.includes('@') ? emailOrUserId : paramEmail;
    if (!emailToSend) {
      setError(
        document.documentElement.lang === 'ar'
          ? 'يرجى إدخال البريد الإلكتروني لإعادة إرسال رمز التأكيد.'
          : 'Please enter your email to resend confirmation code.'
      );
      return;
    }

    setIsResending(true);
    setError(null);

    try {
      const res = await resendConfirmEmail({ email: emailToSend });
      if (res.isSuccess) {
        setSuccess({
          text:
            document.documentElement.lang === 'ar'
              ? 'تمت إعادة إرسال رمز التأكيد إلى بريدك الإلكتروني بنجاح.'
              : 'Confirmation code resent to your email.',
        });
        setCooldown(60); // 60 seconds cooldown
      } else {
        const lang = document.documentElement.lang || 'ar';
        setError(getErrorMessage(res, lang));
      }
    } catch (err) {
      setError(err.message || 'Failed to resend code.');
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
              <Mail size={32} />
            </div>
            <h2>{t(D.auth.confirmTitle)}</h2>
            <p>{t(D.auth.confirmSub)}</p>
          </div>

          {success && (
            <div className="auth-alert success" role="status">
              <CheckCircle2 size={18} />
              <span>{success.text}</span>
            </div>
          )}

          {error && (
            <div className="auth-alert error" role="alert">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="confirm-user">{t(D.auth.userIdLabel)}</label>
              <div className="input-wrap">
                <Mail size={18} className="input-icon" />
                <input
                  id="confirm-user"
                  type="text"
                  value={emailOrUserId}
                  onChange={(e) => setEmailOrUserId(e.target.value)}
                  placeholder="name@example.com"
                  required
                  dir="ltr"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="confirm-code">{t(D.auth.codeLabel)}</label>
              <div className="input-wrap">
                <KeyRound size={18} className="input-icon" />
                <input
                  id="confirm-code"
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder={t(D.auth.codePlaceholder)}
                  required
                  dir="ltr"
                  maxLength={16}
                  className="code-input-field"
                  autoFocus
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn accent lg auth-submit-btn"
              disabled={isLoading || !code || !emailOrUserId}
            >
              {isLoading ? (
                <span className="btn-spinner" />
              ) : (
                <span>{t(D.auth.confirmBtn)}</span>
              )}
            </button>
          </form>

          {/* Resend Section */}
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
