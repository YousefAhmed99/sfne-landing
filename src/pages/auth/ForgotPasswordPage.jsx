import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { useAuth, useT } from '../../ctx';
import { D } from '../../data';
import { getErrorMessage } from '../../api/errorHandler';

export function ForgotPasswordPage() {
  const t = useT();
  const navigate = useNavigate();
  const { forgotPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) return;

    setIsLoading(true);
    setError(null);

    try {
      const res = await forgotPassword({ email });

      if (res.isSuccess) {
        // Navigate to Reset Password page with email prefilled
        navigate(`/reset-password?email=${encodeURIComponent(email)}`, {
          state: {
            email,
            message:
              document.documentElement.lang === 'ar'
                ? 'تم إرسال رمز استعادة كلمة المرور إلى بريدك الإلكتروني.'
                : 'Password reset code has been sent to your email.',
          },
        });
      } else {
        const lang = document.documentElement.lang || 'ar';
        setError(getErrorMessage(res, lang));
      }
    } catch (err) {
      setError(err.message || 'Request failed. Please try again.');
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
            <h2>{t(D.auth.forgotTitle)}</h2>
            <p>{t(D.auth.forgotSub)}</p>
          </div>

          {error && (
            <div className="auth-alert error" role="alert">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="forgot-email">{t(D.auth.email)}</label>
              <div className="input-wrap">
                <Mail size={18} className="input-icon" />
                <input
                  id="forgot-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  required
                  dir="ltr"
                  autoFocus
                />
              </div>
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
            <Link to="/login" className="auth-link-bold">
              {t(D.auth.backToLogin)}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
