import { useState } from 'react';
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
} from 'lucide-react';
import { useAuth, useT } from '../../ctx';
import { D } from '../../data';
import { getErrorMessage } from '../../api/errorHandler';

export function ResetPasswordPage() {
  const t = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const { resetPassword } = useAuth();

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
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(initialMessage ? { text: initialMessage } : null);

  // Password criteria check
  const hasMinLength = newPassword.length >= 8;
  const hasUpper = /[A-Z]/.test(newPassword);
  const hasLower = /[a-z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSpecial = /[^A-Za-z0-9]/.test(newPassword);
  const isPasswordValid = hasMinLength && hasUpper && hasLower && hasNumber && hasSpecial;
  const doPasswordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

  const isFormValid = email && code.trim().length > 0 && isPasswordValid && doPasswordsMatch;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isFormValid) return;

    setIsLoading(true);
    setError(null);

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
            state: {
              email,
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
      }
    } catch (err) {
      setError(err.message || 'Reset password failed. Please try again.');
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
            <h2>{t(D.auth.resetTitle)}</h2>
            <p>{t(D.auth.resetSub)}</p>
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
              <label htmlFor="reset-email">{t(D.auth.email)}</label>
              <div className="input-wrap">
                <Mail size={18} className="input-icon" />
                <input
                  id="reset-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  required
                  dir="ltr"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="reset-code">{t(D.auth.codeLabel)}</label>
              <div className="input-wrap">
                <KeyRound size={18} className="input-icon" />
                <input
                  id="reset-code"
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder={t(D.auth.codePlaceholder)}
                  required
                  dir="ltr"
                  className="code-input-field"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="reset-newpass">{t(D.auth.newPassword)}</label>
              <div className="input-wrap">
                <Lock size={18} className="input-icon" />
                <input
                  id="reset-newpass"
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  dir="ltr"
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
            </div>

            <div className="form-group">
              <label htmlFor="reset-confirmpass">{t(D.auth.confirmPassword)}</label>
              <div className="input-wrap">
                <Lock size={18} className="input-icon" />
                <input
                  id="reset-confirmpass"
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  dir="ltr"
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
            </div>

            {/* Password Criteria */}
            {newPassword.length > 0 && (
              <div className="pw-criteria-box">
                <span className="pw-criteria-title">{t(D.auth.pwRequirements)}</span>
                <div className="pw-criteria-grid">
                  <div className={`pw-check-item ${hasMinLength ? 'valid' : ''}`}>
                    {hasMinLength ? <Check size={14} /> : <X size={14} />}
                    <span>{t(D.auth.pwLength)}</span>
                  </div>
                  <div className={`pw-check-item ${hasUpper ? 'valid' : ''}`}>
                    {hasUpper ? <Check size={14} /> : <X size={14} />}
                    <span>{t(D.auth.pwUpper)}</span>
                  </div>
                  <div className={`pw-check-item ${hasLower ? 'valid' : ''}`}>
                    {hasLower ? <Check size={14} /> : <X size={14} />}
                    <span>{t(D.auth.pwLower)}</span>
                  </div>
                  <div className={`pw-check-item ${hasNumber ? 'valid' : ''}`}>
                    {hasNumber ? <Check size={14} /> : <X size={14} />}
                    <span>{t(D.auth.pwNumber)}</span>
                  </div>
                  <div className={`pw-check-item ${hasSpecial ? 'valid' : ''}`}>
                    {hasSpecial ? <Check size={14} /> : <X size={14} />}
                    <span>{t(D.auth.pwSymbol)}</span>
                  </div>
                  {confirmPassword.length > 0 && (
                    <div className={`pw-check-item ${doPasswordsMatch ? 'valid' : ''}`}>
                      {doPasswordsMatch ? <Check size={14} /> : <X size={14} />}
                      <span>{doPasswordsMatch ? t(D.auth.pwMatch) : t(D.auth.pwNoMatch)}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            <button
              type="submit"
              className="btn accent lg auth-submit-btn"
              disabled={isLoading || !isFormValid}
            >
              {isLoading ? (
                <span className="btn-spinner" />
              ) : (
                <span>{t(D.auth.setNewPassBtn)}</span>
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
