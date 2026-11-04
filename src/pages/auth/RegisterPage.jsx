import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Check,
  X,
  ArrowRight,
} from 'lucide-react';
import { useAuth, useT, useLangChangeReset } from '../../ctx';
import { D } from '../../data';
import { authApi } from '../../api/auth';
import { getErrorMessage } from '../../api/errorHandler';
import {
  getPasswordChecks,
  isPasswordValid,
  validateEmail,
  validateName,
  validateUsername,
} from '../../utils/validation';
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
  const [errorKind, setErrorKind] = useState(null); // 'unconfirmed' | 'duplicate-email' | null
  const [fieldErrors, setFieldErrors] = useState({});

  useLangChangeReset(() => {
    setError(null);
    setErrorKind(null);
    setFieldErrors({});
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  // Password criteria verification
  const pw = formData.password;
  const checks = getPasswordChecks(pw);
  const passwordValid = isPasswordValid(pw);
  const doPasswordsMatch = pw.length > 0 && pw === formData.confirmPassword;

  const validateForm = () => {
    const errors = {};

    const firstState = validateName(formData.firstName);
    if (firstState) {
      errors.firstName =
        firstState === 'short'
          ? t(D.auth.nameShort)
          : firstState === 'invalid'
            ? t(D.auth.nameInvalid)
            : t(D.auth.nameRequired);
    }

    const lastState = validateName(formData.lastName);
    if (lastState) {
      errors.lastName =
        lastState === 'short'
          ? t(D.auth.nameShort)
          : lastState === 'invalid'
            ? t(D.auth.nameInvalid)
            : t(D.auth.nameRequired);
    }

    const userState = validateUsername(formData.userName);
    if (userState) {
      errors.userName =
        userState === 'short'
          ? t(D.auth.usernameShort)
          : userState === 'invalid'
            ? t(D.auth.usernameInvalid)
            : t(D.auth.usernameRequired);
    }

    const emailState = validateEmail(formData.email);
    if (emailState) {
      errors.email =
        emailState === 'invalid' ? t(D.auth.emailInvalid) : t(D.auth.emailRequired);
    }

    if (!passwordValid) errors.password = t(D.auth.pwRequirementsError);
    if (!doPasswordsMatch) errors.confirmPassword = t(D.auth.passwordsNoMatchInline);

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setErrorKind(null);

    if (!validateForm()) return;

    setIsLoading(true);

    try {
      const res = await register({
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        userName: formData.userName.trim(),
        email: formData.email.trim(),
        password: formData.password,
      });

      if (res.isSuccess) {
        const userId = res.object?.userId || res.object?.id || '';
        const message =
          document.documentElement.lang === 'ar'
            ? 'تم إنشاء حسابك بنجاح! تم إرسال رمز التأكيد إلى بريدك الإلكتروني.'
            : 'Account created! A confirmation code was sent to your email.';

        try {
          sessionStorage.setItem(
            'sfne_pending_confirmation',
            JSON.stringify({ email: formData.email.trim(), userId })
          );
        } catch {
          /* ignore storage errors */
        }

        const params = new URLSearchParams();
        params.set('email', formData.email.trim());
        if (userId) params.set('userId', String(userId));

        navigate(`/confirm-email?${params.toString()}`, {
          state: {
            email: formData.email.trim(),
            userId,
            message,
          },
        });
      } else {
        const lang = document.documentElement.lang || 'ar';
        setError(getErrorMessage(res, lang));
        if (res.message === 'User.EmailRegisteredButNotConfirmed') {
          setErrorKind('unconfirmed');
        } else if (
          res.message === 'User.DuplicateEmail' ||
          (res.errors || []).some((err) => /already registered/i.test(err))
        ) {
          setErrorKind('duplicate-email');
        }
      }
    } catch (err) {
      setError(err.message || t(D.auth.genericError));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignUp = () => {
    const returnUrl = `${window.location.origin}/auth/google-callback`;
    try {
      sessionStorage.setItem('sfne_post_login_redirect', '/');
    } catch {
      /* ignore storage errors */
    }
    window.location.href = authApi.getGoogleLoginUrl(returnUrl);
  };

  const confirmHref = `/confirm-email?email=${encodeURIComponent(formData.email.trim())}`;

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
              <div className="auth-alert-content">
                <span>{error}</span>
                {errorKind === 'unconfirmed' && formData.email && (
                  <Link to={confirmHref} className="auth-alert-action">
                    {t(D.auth.verifyAccountBtn)} &larr;
                  </Link>
                )}
                {errorKind === 'duplicate-email' && formData.email && (
                  <Link
                    to="/login"
                    state={{ email: formData.email.trim() }}
                    className="auth-alert-action"
                  >
                    {t(D.auth.logInNow)} &larr;
                  </Link>
                )}
              </div>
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
                <div className={`input-wrap${fieldErrors.firstName ? ' invalid' : ''}`}>
                  <User size={18} className="input-icon" />
                  <input
                    id="reg-first"
                    name="firstName"
                    type="text"
                    value={formData.firstName}
                    onChange={handleChange}
                    placeholder="محمد"
                    required
                    autoComplete="given-name"
                    aria-invalid={Boolean(fieldErrors.firstName)}
                  />
                </div>
                {fieldErrors.firstName && (
                  <small className="field-error">{fieldErrors.firstName}</small>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="reg-last">{t(D.auth.lastName)}</label>
                <div className={`input-wrap${fieldErrors.lastName ? ' invalid' : ''}`}>
                  <User size={18} className="input-icon" />
                  <input
                    id="reg-last"
                    name="lastName"
                    type="text"
                    value={formData.lastName}
                    onChange={handleChange}
                    placeholder="علي"
                    required
                    autoComplete="family-name"
                    aria-invalid={Boolean(fieldErrors.lastName)}
                  />
                </div>
                {fieldErrors.lastName && (
                  <small className="field-error">{fieldErrors.lastName}</small>
                )}
              </div>
            </div>

            {/* Username & Email Grid */}
            <div className="form-row-2">
              <div className="form-group">
                <div className="label-row">
                  <label htmlFor="reg-username">{t(D.auth.userName)}</label>
                  <small className="label-hint">{t(D.auth.userNameHint)}</small>
                </div>
                <div className={`input-wrap${fieldErrors.userName ? ' invalid' : ''}`}>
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
                    autoComplete="username"
                    aria-invalid={Boolean(fieldErrors.userName)}
                  />
                </div>
                {fieldErrors.userName && (
                  <small className="field-error">{fieldErrors.userName}</small>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="reg-email">{t(D.auth.email)}</label>
                <div className={`input-wrap${fieldErrors.email ? ' invalid' : ''}`}>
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
                    autoComplete="email"
                    aria-invalid={Boolean(fieldErrors.email)}
                  />
                </div>
                {fieldErrors.email && (
                  <small className="field-error">{fieldErrors.email}</small>
                )}
              </div>
            </div>

            {/* Password and Confirm Password */}
            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="reg-pass">{t(D.auth.password)}</label>
                <div className={`input-wrap${fieldErrors.password ? ' invalid' : ''}`}>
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
                    autoComplete="new-password"
                    aria-invalid={Boolean(fieldErrors.password)}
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
                {fieldErrors.password && (
                  <small className="field-error">{fieldErrors.password}</small>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="reg-confirm">{t(D.auth.confirmPassword)}</label>
                <div
                  className={`input-wrap${fieldErrors.confirmPassword ? ' invalid' : ''}`}
                >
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
                    autoComplete="new-password"
                    aria-invalid={Boolean(fieldErrors.confirmPassword)}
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
                {fieldErrors.confirmPassword && (
                  <small className="field-error">{fieldErrors.confirmPassword}</small>
                )}
              </div>
            </div>

            {/* Real-Time Password Criteria Checklist */}
            {pw.length > 0 && (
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
                  {formData.confirmPassword.length > 0 && (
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
              disabled={isLoading}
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
