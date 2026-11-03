import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Lock,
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
import { authApi } from '../../api/auth';
import { getErrorMessage } from '../../api/errorHandler';
import { GoogleIcon } from './LoginPage';

export function RegisterPage() {
  const t = useT();
  const navigate = useNavigate();
  const { register } = useAuth();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    userName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Field updates
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Password criteria verification
  const pw = formData.password;
  const hasMinLength = pw.length >= 8;
  const hasUpper = /[A-Z]/.test(pw);
  const hasLower = /[a-z]/.test(pw);
  const hasNumber = /[0-9]/.test(pw);
  const hasSpecial = /[^A-Za-z0-9]/.test(pw);
  const isPasswordValid = hasMinLength && hasUpper && hasLower && hasNumber && hasSpecial;
  const doPasswordsMatch = pw.length > 0 && pw === formData.confirmPassword;
  const isUsernameValid = formData.userName.trim().length >= 3;

  const isFormValid =
    formData.firstName.trim().length >= 2 &&
    formData.lastName.trim().length >= 2 &&
    isUsernameValid &&
    formData.email.trim().includes('@') &&
    isPasswordValid &&
    doPasswordsMatch;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isFormValid) {
      setError(
        document.documentElement.lang === 'ar'
          ? 'يرجى استيفاء جميع الحقول ومتطلبات كلمة المرور.'
          : 'Please fulfill all fields and password requirements.'
      );
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await register({
        firstName: formData.firstName,
        lastName: formData.lastName,
        userName: formData.userName,
        email: formData.email,
        password: formData.password,
      });

      if (res.isSuccess) {
        // Redirect to email confirmation page
        navigate('/confirm-email', {
          state: {
            email: formData.email,
            message:
              document.documentElement.lang === 'ar'
                ? 'تم إنشاء حسابك بنجاح! تم إرسال رمز التأكيد إلى بريدك الإلكتروني.'
                : 'Account created! Confirmation code sent to your email.',
          },
        });
      } else {
        const lang = document.documentElement.lang || 'ar';
        setError(getErrorMessage(res, lang));
      }
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignUp = () => {
    const returnUrl = `${window.location.origin}/auth/google-callback`;
    window.location.href = authApi.getGoogleLoginUrl(returnUrl);
  };

  return (
    <div className="auth-page">
      <div className="wrap">
        <div className="auth-card auth-card-wide">
          <Link to="/" className="auth-back-link">
            <ArrowRight size={16} className="flip" />
            <span>{t(D.auth.backToHome)}</span>
          </Link>

          <div className="auth-header">
            <h2>{t(D.auth.registerTitle)}</h2>
            <p>{t(D.auth.registerSub)}</p>
          </div>

          {error && (
            <div className="auth-alert error" role="alert">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {/* Google Sign Up */}
          <button
            type="button"
            className="btn-google"
            onClick={handleGoogleSignUp}
            disabled={isLoading}
          >
            <GoogleIcon />
            <span>{t(D.auth.googleBtn)}</span>
          </button>

          <div className="auth-divider">
            <span>{t(D.auth.orDivider)}</span>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {/* First and Last Name Grid */}
            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="reg-first">{t(D.auth.firstName)}</label>
                <div className="input-wrap">
                  <User size={18} className="input-icon" />
                  <input
                    id="reg-first"
                    name="firstName"
                    type="text"
                    value={formData.firstName}
                    onChange={handleChange}
                    placeholder="محمد"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="reg-last">{t(D.auth.lastName)}</label>
                <div className="input-wrap">
                  <User size={18} className="input-icon" />
                  <input
                    id="reg-last"
                    name="lastName"
                    type="text"
                    value={formData.lastName}
                    onChange={handleChange}
                    placeholder="علي"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Username & Email Grid */}
            <div className="form-row-2">
              <div className="form-group">
                <div className="label-row">
                  <label htmlFor="reg-username">{t(D.auth.userName)}</label>
                  <small className="label-hint">{t(D.auth.userNameHint)}</small>
                </div>
                <div className="input-wrap">
                  <User size={18} className="input-icon" />
                  <input
                    id="reg-username"
                    name="userName"
                    type="text"
                    value={formData.userName}
                    onChange={handleChange}
                    placeholder="mohamed_ali"
                    required
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="reg-email">{t(D.auth.email)}</label>
                <div className="input-wrap">
                  <Mail size={18} className="input-icon" />
                  <input
                    id="reg-email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="name@example.com"
                    required
                    dir="ltr"
                  />
                </div>
              </div>
            </div>

            {/* Password and Confirm Password */}
            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="reg-pass">{t(D.auth.password)}</label>
                <div className="input-wrap">
                  <Lock size={18} className="input-icon" />
                  <input
                    id="reg-pass"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={handleChange}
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
                <label htmlFor="reg-confirm">{t(D.auth.confirmPassword)}</label>
                <div className="input-wrap">
                  <Lock size={18} className="input-icon" />
                  <input
                    id="reg-confirm"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="••••••••"
                    required
                    dir="ltr"
                  />
                  <button
                    type="button"
                    className="input-btn"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  >
                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            </div>

            {/* Real-Time Password Criteria Checklist */}
            {pw.length > 0 && (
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
                  {formData.confirmPassword.length > 0 && (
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
                <span>{t(D.auth.registerBtn)}</span>
              )}
            </button>
          </form>

          <div className="auth-footer-prompt">
            <span>{t(D.auth.hasAccount)}</span>
            <Link to="/login" className="auth-link-bold">
              {t(D.auth.logInNow)}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
