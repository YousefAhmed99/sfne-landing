import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Info, Mail } from 'lucide-react';
import { useT, useLangChangeReset } from '../../ctx';
import { D } from '../../data';
import { professionalsApi, normalizeProfessionalApplication } from '../../api/professionals';
import { getErrorMessage } from '../../api/errorHandler';
import { validateEmail } from '../../utils/validation';
import { ProfessionalApplicationStatusCard } from './components';

export function ProfessionalStatusPage() {
  const t = useT();
  const tRef = useRef(t);
  useEffect(() => { tRef.current = t; }, [t]);

  const location = useLocation();
  const [params] = useSearchParams();
  const normalizeEmail = (value) => String(value || '').trim().toLowerCase();
  const queryEmail = normalizeEmail(params.get('email') || '');
  const stateEmail = normalizeEmail(location.state?.email || '');
  const initialEmail = queryEmail || stateEmail;

  const [email, setEmail] = useState(initialEmail);
  const [fieldError, setFieldError] = useState('');
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [pendingSuccess, setPendingSuccess] = useState(location.state?.message || '');
  const [successMessage, setSuccessMessage] = useState('');

  useLangChangeReset(() => { setError(''); setFieldError(''); setNotFound(false); });

  const fetchStatus = useCallback(async (emailValue) => {
    const normalizedEmail = normalizeEmail(emailValue);
    const emailState = validateEmail(normalizedEmail);
    setFieldError('');
    setError('');
    setNotFound(false);
    setResult(null);
    setSuccessMessage('');

    if (emailState) {
      setPendingSuccess('');
      setFieldError(emailState === 'required' ? D.professional.requiredField : D.auth.emailInvalid);
      return;
    }

    setLoading(true);
    if (import.meta.env.DEV) console.debug('[professional-status] lookup email:', normalizedEmail);
    try {
      const res = await professionalsApi.getStatusByEmail(normalizedEmail);
      if (res.isSuccess && res.object) {
        setResult(normalizeProfessionalApplication(res.object));
        setPendingSuccess((prev) => {
          if (prev) setSuccessMessage(prev);
          return '';
        });
        return;
      }
      setPendingSuccess('');
      if (res.status === 404) {
        setNotFound(true);
        return;
      }
      if (res.status === 400) {
        setError(tRef.current(D.professional.invalidEmailSearch));
        return;
      }
      setError(getErrorMessage(res, document.documentElement.lang || 'ar') || tRef.current(D.professional.statusLoadError));
    } catch {
      setPendingSuccess('');
      setError(tRef.current(D.professional.statusLoadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialEmail) return;
    setEmail(initialEmail);
    const state = validateEmail(initialEmail);
    if (state) return;
    fetchStatus(initialEmail);
  }, [initialEmail, fetchStatus]);

  const onSubmit = (e) => {
    e.preventDefault();
    fetchStatus(email);
  };

  return (
    <div className="auth-page">
      <div className="wrap">
        <div className="auth-card auth-card-wide" style={{ maxWidth: 760 }}>
          <Link to="/" className="auth-back-link">
            <ArrowRight size={16} className="flip" />
            <span>{t(D.auth.backToHome)}</span>
          </Link>

          <div className="auth-header">
            <h2>{t(D.professional.statusTitle)}</h2>
            <p>{t(D.professional.statusSub)}</p>
          </div>

          {successMessage && (
            <div className="auth-alert success" role="status" style={{ marginBottom: 16 }}>
              <CheckCircle2 size={18} />
              <span>{t(successMessage)}</span>
            </div>
          )}

          <form className="captain-status-form" onSubmit={onSubmit} noValidate>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <div className="label-row">
                <label htmlFor="pro-status-email">{t(D.professional.email)}</label>
                <small className="label-hint">{t(D.professional.emailSearchHint)}</small>
              </div>
              <div className={`input-wrap${fieldError ? ' invalid' : ''}`}>
                <span className="input-icon"><Mail size={18} /></span>
                <input
                  id="pro-status-email"
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setFieldError(''); setError(''); setNotFound(false); }}
                  placeholder="name@example.com"
                  autoComplete="email"
                  dir="ltr"
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={fieldError ? 'pro-status-email-error' : undefined}
                />
              </div>
              {fieldError && <small id="pro-status-email-error" className="field-error" role="alert">{t(fieldError)}</small>}
            </div>
            <button type="submit" className="btn primary" disabled={loading}>
              {loading ? <span className="spinner" /> : null}
              <span>{t(D.professional.searchBtn)}</span>
            </button>
          </form>

          {error && (
            <div className="auth-alert error" role="alert" style={{ marginTop: 16 }}>
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {notFound && (
            <div className="captain-empty" role="status" style={{ marginTop: 16 }}>
              <Info size={18} />
              <span>{t(D.professional.noApplicationForEmail)}</span>
              <Link to="/professional/apply" className="btn ghost sm">{t(D.professional.applyNow)}</Link>
            </div>
          )}

          {loading && !result && (
            <p className="muted" style={{ marginTop: 16 }}>{t(D.professional.loadingStatus)}</p>
          )}

          {result && (
            <div style={{ marginTop: 18 }}>
              <ProfessionalApplicationStatusCard application={result} email={email} />
            </div>
          )}

          <p className="auth-footer-text" style={{ marginTop: 20 }}>
            <Link to="/professional/apply">{t(D.professional.applyNow)}</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

