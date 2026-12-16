import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Info, Mail } from 'lucide-react';
import { useT, useLangChangeReset } from '../../ctx';
import { D } from '../../data';
import { gymOwnersApi, normalizeGymOwnerApplication } from '../../api/gymOwners';
import { getErrorMessage } from '../../api/errorHandler';
import { validateEmail } from '../../utils/validation';
import { GymOwnerApplicationStatusCard } from './components';
import { clearGymOwnerPrefill } from './GymOwnerApplyForm';

export function GymOwnerStatusPage() {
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
  const [errorKind, setErrorKind] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pendingSuccess, setPendingSuccess] = useState(location.state?.message || '');
  const [successMessage, setSuccessMessage] = useState('');

  useLangChangeReset(() => { setFieldError(''); setError(''); setErrorKind(''); });

  const search = useCallback(async (value) => {
    const translate = tRef.current;
    const normalized = normalizeEmail(value);
    const state = validateEmail(normalized);
    setFieldError(''); setError(''); setErrorKind(''); setResult(null); setSuccessMessage('');
    if (state) {
      setPendingSuccess('');
      setFieldError(translate(state === 'invalid' ? D.gymOwner.invalidEmail : D.gymOwner.requiredField));
      return;
    }
    setLoading(true);
    if (import.meta.env.DEV) console.debug('[gym-owner-status] lookup email:', normalized);
    try {
      const response = await gymOwnersApi.getApplicationStatusByEmail(normalized);
      if (response.isSuccess && response.object) {
        const app = normalizeGymOwnerApplication(response.object);
        setResult(app);
        if (app.statusKey === 'approved') clearGymOwnerPrefill();
        setPendingSuccess((prev) => { if (prev) setSuccessMessage(prev); return ''; });
        return;
      }
      setPendingSuccess('');
      if (response.status === 404 || response.message === 'User.UserNotFound' || response.message === 'GymOwner.NotSubmitted' || response.message === 'GymOwner.NotFound') {
        setError(translate(D.gymOwner.noApplicationForEmail)); setErrorKind('not-found');
      } else if (response.status === 400) {
        setError(translate(D.gymOwner.invalidEmailSearch)); setErrorKind('bad-request');
      } else {
        const lang = document.documentElement.lang || 'ar';
        setError(getErrorMessage(response, lang) || translate(D.gymOwner.statusLoadError)); setErrorKind('generic');
      }
    } catch (requestError) {
      setPendingSuccess('');
      setError(requestError.message || translate(D.gymOwner.statusLoadError)); setErrorKind('generic');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (!initialEmail) return;
    setEmail(initialEmail);
    const state = validateEmail(initialEmail);
    if (state) return;
    search(initialEmail);
  }, [initialEmail, search]);

  const handleSubmit = (event) => { event.preventDefault(); search(email); };

  return (
    <div className="auth-page">
      <div className="wrap">
        <div className="auth-card">
          <Link to="/" className="auth-back-link"><ArrowRight size={16} className="flip" /><span>{t(D.auth.backToHome)}</span></Link>
          <div className="auth-header"><h2>{t(D.gymOwner.statusTitle)}</h2><p>{t(D.gymOwner.statusSub)}</p></div>

          {successMessage && <div className="auth-alert success" role="status"><CheckCircle2 size={18} /><span>{t(successMessage)}</span></div>}
          {error && (
            <div className="auth-alert error" role="alert">
              <AlertCircle size={18} />
              <div className="auth-alert-content">
                <span>{error}</span>
                {errorKind === 'not-found' && <Link to="/register?role=gymOwner" className="auth-alert-action">{t(D.gymOwner.applyNow)} &larr;</Link>}
              </div>
            </div>
          )}

          <form className="captain-search" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <div className="label-row"><label htmlFor="go-status-email">{t(D.gymOwner.businessEmail)}</label><small className="label-hint">{t(D.gymOwner.emailSearchHint)}</small></div>
              <div className={`input-wrap${fieldError ? ' invalid' : ''}`}>
                <Mail size={18} className="input-icon" />
                <input id="go-status-email" type="email" dir="ltr" value={email} onChange={(e) => { setEmail(e.target.value); if (fieldError) setFieldError(''); }} placeholder={t(D.auth.emailPlaceholder)} autoComplete="email" aria-invalid={Boolean(fieldError)} aria-describedby={fieldError ? 'go-status-email-error' : undefined} />
              </div>
              {fieldError && <small id="go-status-email-error" className="field-error" role="alert">{fieldError}</small>}
            </div>
            <button type="submit" className="btn accent auth-submit-btn" disabled={loading}>{loading ? <span className="btn-spinner" /> : <span>{t(D.gymOwner.searchBtn)}</span>}</button>
          </form>

          {loading && <div className="captain-loading" role="status"><span className="page-spinner" /><span>{t(D.gymOwner.loadingStatus)}</span></div>}
          {!loading && result && <GymOwnerApplicationStatusCard application={result} email={email} />}
          {!loading && result?.statusKey === 'approved' && (
            <div className="auth-alert success captain-approved" role="status">
              <CheckCircle2 size={18} />
              <div className="auth-alert-content"><span>{t(D.gymOwner.approvedMessage)}</span><Link to="/login" className="btn accent sm">{t(D.ui.login)}</Link></div>
            </div>
          )}
          {!loading && !result && !error && <div className="auth-helper-text"><Info size={16} /><span>{t(D.gymOwner.statusIntro)}</span></div>}
        </div>
      </div>
    </div>
  );
}
