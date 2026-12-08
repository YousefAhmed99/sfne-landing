import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Info, Mail } from 'lucide-react';
import { useT, useLangChangeReset } from '../../ctx';
import { D } from '../../data';
import { captainsApi, normalizeApplication } from '../../api/captains';
import { getErrorMessage } from '../../api/errorHandler';
import { validateEmail } from '../../utils/validation';
import { ApplicationStatusCard } from './components';

export function CaptainStatusPage() {
  const t = useT();
  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  }, [t]);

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

  useLangChangeReset(() => {
    setFieldError('');
    setError('');
    setErrorKind('');
  });

  const search = useCallback(async (value) => {
    const translate = tRef.current;
    const normalized = normalizeEmail(value);
    const state = validateEmail(normalized);
    setFieldError('');
    setError('');
    setErrorKind('');
    setResult(null);
    setSuccessMessage('');

    if (state) {
      setPendingSuccess('');
      setFieldError(
        translate(state === 'invalid' ? D.auth.emailInvalid : D.auth.emailRequired)
      );
      return;
    }

    setLoading(true);
    if (import.meta.env.DEV) console.debug('[captain-status] lookup email:', normalized);

    try {
      const response = await captainsApi.getApplicationStatus(normalized);
      if (response.isSuccess && response.object) {
        setResult(normalizeApplication(response.object));
        setPendingSuccess((prev) => {
          if (prev) setSuccessMessage(prev);
          return '';
        });
        return;
      }

      setPendingSuccess('');
      if (
        response.status === 404 ||
        response.message === 'Captain.NotFound' ||
        response.message === 'User.UserNotFound'
      ) {
        setError(translate(D.captain.noApplicationForEmail));
        setErrorKind('not-found');
      } else if (response.status === 400) {
        setError(translate(D.captain.invalidEmailSearch));
        setErrorKind('bad-request');
      } else {
        const lang = document.documentElement.lang || 'ar';
        setError(getErrorMessage(response, lang) || translate(D.captain.statusLoadError));
        setErrorKind('generic');
      }
    } catch (requestError) {
      setPendingSuccess('');
      setError(requestError.message || translate(D.captain.statusLoadError));
      setErrorKind('generic');
    } finally {
      setLoading(false);
    }
  }, []);

  // Email links / redirects can auto-run the search (only when a valid email is present).
  useEffect(() => {
    if (!initialEmail) return;
    setEmail(initialEmail);
    const state = validateEmail(initialEmail);
    if (state) return;
    search(initialEmail);
  }, [initialEmail, search]);

  const handleSubmit = (event) => {
    event.preventDefault();
    search(email);
  };

  return (
    <div className="auth-page">
      <div className="wrap">
        <div className="auth-card">
          <Link to="/" className="auth-back-link">
            <ArrowRight size={16} className="flip" />
            <span>{t(D.auth.backToHome)}</span>
          </Link>

          <div className="auth-header">
            <h2>{t(D.captain.statusTitle)}</h2>
            <p>{t(D.captain.statusSub)}</p>
          </div>

          {successMessage && (
            <div className="auth-alert success" role="status">
              <CheckCircle2 size={18} />
              <span>{t(successMessage)}</span>
            </div>
          )}

          {error && (
            <div className="auth-alert error" role="alert">
              <AlertCircle size={18} />
              <div className="auth-alert-content">
                <span>{error}</span>
                {errorKind === 'not-found' && (
                  <Link to="/captain/apply" className="auth-alert-action">
                    {t(D.captain.applyNow)} &larr;
                  </Link>
                )}
              </div>
            </div>
          )}

          <form className="captain-search" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <div className="label-row">
                <label htmlFor="cap-status-email">{t(D.captain.email)}</label>
                <small className="label-hint">{t(D.captain.emailSearchHint)}</small>
              </div>
              <div className={`input-wrap${fieldError ? ' invalid' : ''}`}>
                <Mail size={18} className="input-icon" />
                <input
                  id="cap-status-email"
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (fieldError) setFieldError('');
                  }}
                  placeholder={t(D.auth.emailPlaceholder)}
                  autoComplete="email"
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={fieldError ? 'cap-status-email-error' : undefined}
                />
              </div>
              {fieldError && (
                <small id="cap-status-email-error" className="field-error" role="alert">
                  {fieldError}
                </small>
              )}
            </div>
            <button type="submit" className="btn accent auth-submit-btn" disabled={loading}>
              {loading ? <span className="btn-spinner" /> : <span>{t(D.captain.searchBtn)}</span>}
            </button>
          </form>

          {loading && (
            <div className="captain-loading" role="status">
              <span className="page-spinner" />
              <span>{t(D.captain.loadingStatus)}</span>
            </div>
          )}

          {!loading && result && <ApplicationStatusCard application={result} email={email} />}

          {!loading && result?.statusKey === 'approved' && (
            <div className="auth-alert success captain-approved" role="status">
              <CheckCircle2 size={18} />
              <div className="auth-alert-content">
                <span>{t(D.captain.approvedLoginMessage)}</span>
                <Link to="/login" className="btn accent sm">
                  {t(D.ui.login)}
                </Link>
              </div>
            </div>
          )}

          {!loading && !result && !error && (
            <div className="auth-helper-text">
              <Info size={16} />
              <span>{t(D.captain.statusIntro)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
