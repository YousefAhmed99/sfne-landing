import { useEffect, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, Info, Mail } from 'lucide-react';
import { useT, useLangChangeReset } from '../../ctx';
import { D } from '../../data';
import { getStoredAccessToken } from '../../api/client';
import { captainsApi, normalizeApplication } from '../../api/captains';
import { getErrorMessage, responseMentions } from '../../api/errorHandler';
import { validateEmail } from '../../utils/validation';
import { CAPTAIN_STATUS } from '../../constants/captainEnums';
import { CaptainApplyForm } from './CaptainApplyForm';

function isRejectedApplication(application) {
  if (!application) return false;
  return Number(application.status) === CAPTAIN_STATUS.REJECTED || application.statusKey === 'rejected';
}

export function CaptainResubmitPage() {
  const t = useT();
  const { id } = useParams();
  const location = useLocation();
  const [params] = useSearchParams();
  const normalizeEmail = (value) => String(value || '').trim().toLowerCase();
  const emailFromQuery = normalizeEmail(params.get('email') || '');

  const incoming = (() => {
    const fromStatus = location.state?.application;
    if (!fromStatus) return null;
    return fromStatus.statusKey !== undefined ? fromStatus : normalizeApplication(fromStatus);
  })();

  const [application, setApplication] = useState(incoming);
  const [email, setEmail] = useState(emailFromQuery || normalizeEmail(location.state?.application?.email || incoming?.email || ''));
  const [emailError, setEmailError] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [loading, setLoading] = useState(!incoming && Boolean(id));
  const [guardError, setGuardError] = useState('');
  const [prefillNoticeKey, setPrefillNoticeKey] = useState('');

  useLangChangeReset(() => {
    setEmailError('');
    setGuardError('');
  });

  useEffect(() => {
    if (application || !id) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      if (getStoredAccessToken()) {
        try {
          const res = await captainsApi.getMyApplication();
          if (!cancelled && res.isSuccess && res.object) {
            const app = normalizeApplication(res.object);
            if (String(app.id) === String(id)) {
              setApplication(app);
              setLoading(false);
              return;
            }
          }
        } catch {
          // fall through
        }
      }
      if (!cancelled) {
        setLoading(false);
        setPrefillNoticeKey('resubmitPrefillNotice');
      }
    })();
    return () => { cancelled = true; };
  // intentionally run once for initial id lookup
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleEmailLookup = async (event) => {
    event.preventDefault();
    setGuardError('');
    const normalizedEmail = normalizeEmail(email);
    const emailState = validateEmail(normalizedEmail);
    if (emailState) {
      setEmailError(t(emailState === 'invalid' ? D.auth.emailInvalid : D.auth.emailRequired));
      return;
    }
    setEmailError('');
    setEmail(normalizedEmail);
    setLookupLoading(true);

    try {
      if (import.meta.env.DEV) console.debug('[captain-resubmit] lookup email:', normalizedEmail);
      const response = await captainsApi.getApplicationStatus(normalizedEmail);
      const lang = document.documentElement.lang || 'ar';

      if (response.isSuccess && response.object) {
        const found = normalizeApplication(response.object);
        if (!isRejectedApplication(found)) {
          setGuardError(t(Number(found.status) === CAPTAIN_STATUS.APPROVED ? D.captain.alreadyApprovedResubmit : D.captain.pendingResubmit));
          return;
        }
        if (id && found.id && found.id !== id) {
          setGuardError(t(D.captain.applicationNotFound));
          return;
        }
        setApplication({ ...found, email: found.email || normalizedEmail });
        // We don't have full profile fields from status endpoint.
        setPrefillNoticeKey('resubmitPrefillNotice');
        return;
      }

      const notFound = response.status === 404 || response.message === 'Captain.NotFound' || response.message === 'User.UserNotFound' || responseMentions(response, 'not found');
      setGuardError(notFound ? t(D.captain.applicationNotFound) : getErrorMessage(response, lang) || t(D.captain.statusLoadError));
    } catch (error) {
      setGuardError(error.message || t(D.captain.statusLoadError));
    } finally {
      setLookupLoading(false);
    }
  };

  if (!id) {
    return (
      <div className="auth-page"><div className="wrap"><div className="auth-card" style={{ maxWidth: 760 }}>
        <div className="auth-alert error" role="alert"><AlertCircle size={18} /><span>{t(D.captain.missingIdError)}</span></div>
        <p className="auth-footer-text" style={{ marginTop: 16 }}><Link to="/captain/status">{t(D.captain.trackApplication)}</Link></p>
      </div></div></div>
    );
  }

  if (application && application.statusKey && application.statusKey !== 'rejected') {
    const appEmail = application.email || emailFromQuery || email || '';
    return (
      <div className="auth-page"><div className="wrap"><div className="auth-card" style={{ maxWidth: 760 }}>
        <div className="auth-alert error" role="alert"><AlertCircle size={18} /><span>{t(D.captain.notRejectedError)}</span></div>
        <p className="auth-footer-text" style={{ marginTop: 16 }}>
          <Link to={`/captain/status${appEmail ? `?email=${encodeURIComponent(appEmail)}` : ''}`}>{t(D.captain.backToStatus)}</Link>
        </p>
      </div></div></div>
    );
  }

  const initialValues = { ...(application || {}), email: application?.email || emailFromQuery || email || '' };
  const hasPrefillData = Boolean(application?.firstName || application?.phoneNumber || application?.city);
  const effectivePrefillNotice = (prefillNoticeKey ? t(D.captain[prefillNoticeKey]) : '') || (application && !hasPrefillData ? t(D.captain.resubmitPrefillNotice) : '');
  const showForm = Boolean(application) || (effectivePrefillNotice && !loading);

  return (
    <div className="auth-page auth-page-captain wz">
      <div className="captain-register-shell">
        <div className="auth-top-links">
          <Link to="/" className="auth-back-link">
            <ArrowRight size={16} className="flip" />
            <span>{t(D.auth.backToHome)}</span>
          </Link>
          <Link to={(application?.email || emailFromQuery || email) ? `/captain/status?email=${encodeURIComponent(application?.email || emailFromQuery || email)}` : '/captain/status'} className="auth-change-role">
            {t(D.captain.backToStatus)}
          </Link>
        </div>

        {loading && <div className="auth-card"><p className="muted">{t(D.captain.loadingStatus)}</p></div>}

        {guardError && (
          <div className="auth-alert error" role="alert" style={{ marginBottom: 12 }}>
            <AlertCircle size={18} />
            <div className="auth-alert-content">
              <span>{guardError}</span>
              <Link to="/captain/status" className="auth-alert-action">{t(D.captain.backToStatus)} &larr;</Link>
            </div>
          </div>
        )}

        {!loading && !application && !showForm && id && (
          <div className="auth-card auth-card-wide">
            <div className="auth-header">
              <h2>{t(D.captain.resubmitTitle)}</h2>
              <p>{t(D.captain.resubmitSub)}</p>
            </div>
            <form className="captain-search" onSubmit={handleEmailLookup} noValidate>
              <div className="auth-header">
                <h3>{t(D.captain.lookupEmailTitle)}</h3>
                <p>{t(D.captain.lookupEmailHint)}</p>
              </div>
              <div className="form-group">
                <label htmlFor="resub-email">{t(D.captain.email)}</label>
                <div className={`input-wrap${emailError ? ' invalid' : ''}`}>
                  <Mail size={18} className="input-icon" />
                  <input id="resub-email" type="email" dir="ltr" value={email} onChange={(event) => { setEmail(event.target.value); if (emailError) setEmailError(''); }} placeholder={t(D.auth.emailPlaceholder)} autoComplete="email" aria-invalid={Boolean(emailError)} />
                </div>
                {emailError && <small className="field-error" role="alert">{emailError}</small>}
              </div>
              <button type="submit" className="btn accent auth-submit-btn" disabled={lookupLoading}>
                {lookupLoading ? <span className="btn-spinner" /> : <span>{t(D.captain.searchBtn)}</span>}
              </button>
            </form>
          </div>
        )}

        {!loading && showForm && (
          <CaptainApplyForm
            mode="resubmit"
            applicationId={id}
            initialValues={initialValues}
            application={application}
            prefillNotice={effectivePrefillNotice}
          />
        )}
      </div>
    </div>
  );
}
