import { useEffect, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, Mail } from 'lucide-react';
import { useT, useLangChangeReset } from '../../ctx';
import { D } from '../../data';
import { getStoredAccessToken } from '../../api/client';
import { gymOwnersApi, normalizeGymOwnerApplication } from '../../api/gymOwners';
import { getErrorMessage, responseMentions } from '../../api/errorHandler';
import { validateEmail } from '../../utils/validation';
import { GYM_OWNER_STATUS } from '../../constants/gymOwnerEnums';
import { GymOwnerApplyForm, loadGymOwnerPrefill } from './GymOwnerApplyForm';

function isRejectedApplication(application) {
  if (!application) return false;
  return Number(application.status) === GYM_OWNER_STATUS.REJECTED || application.statusKey === 'rejected';
}

export function GymOwnerResubmitPage() {
  const t = useT();
  const { id } = useParams();
  const location = useLocation();
  const [params] = useSearchParams();
  const normalizeEmail = (value) => String(value || '').trim().toLowerCase();
  const emailFromQuery = normalizeEmail(params.get('email') || '');

  const incoming = (() => {
    const fromStatus = location.state?.application;
    if (!fromStatus) return null;
    return fromStatus.statusKey !== undefined ? fromStatus : normalizeGymOwnerApplication(fromStatus);
  })();

  const [application, setApplication] = useState(incoming);
  const [email, setEmail] = useState(emailFromQuery || normalizeEmail(location.state?.application?.email || incoming?.email || incoming?.businessEmail || ''));
  const [emailError, setEmailError] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [loading, setLoading] = useState(!incoming && Boolean(id));
  const [guardError, setGuardError] = useState('');
  const [prefillNoticeKey, setPrefillNoticeKey] = useState('');
  const [prefillValues, setPrefillValues] = useState(null);

  useLangChangeReset(() => { setEmailError(''); setGuardError(''); });

  useEffect(() => {
    if (application || !id) { setLoading(false); return; }
    let cancelled = false;
    (async () => {
      // Try stored prefill (non-sensitive) saved after apply.
      const stored = loadGymOwnerPrefill();
      if (!cancelled && stored && (!stored.applicationId || String(stored.applicationId) === String(id))) {
        setPrefillValues(stored.values || null);
        if (stored.email && !email) setEmail(normalizeEmail(stored.email));
      }

      // Best-effort: if authenticated and my-application matches this id, use it.
      if (getStoredAccessToken()) {
        try {
          const res = await gymOwnersApi.getMyApplication();
          if (!cancelled && res.isSuccess && res.object) {
            const app = normalizeGymOwnerApplication(res.object);
            if (String(app.id) === String(id)) {
              setApplication(app);
              if (app.businessEmail) setEmail(normalizeEmail(app.businessEmail));
              setLoading(false);
              return;
            }
          }
        } catch { /* fall through */ }
      }
      if (!cancelled) {
        setLoading(false);
        setPrefillNoticeKey('resubmitPrefillNotice');
      }
    })();
    return () => { cancelled = true; };
  // initial lookup only
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleEmailLookup = async (event) => {
    event.preventDefault();
    setGuardError('');
    const normalizedEmail = normalizeEmail(email);
    const emailState = validateEmail(normalizedEmail);
    if (emailState) { setEmailError(t(emailState === 'invalid' ? D.gymOwner.invalidEmail : D.gymOwner.requiredField)); return; }
    setEmailError('');
    setEmail(normalizedEmail);
    setLookupLoading(true);
    try {
      if (import.meta.env.DEV) console.debug('[gym-owner-resubmit] lookup email:', normalizedEmail);
      const response = await gymOwnersApi.getApplicationStatusByEmail(normalizedEmail);
      const lang = document.documentElement.lang || 'ar';
      if (response.isSuccess && response.object) {
        const found = normalizeGymOwnerApplication(response.object);
        if (!isRejectedApplication(found)) {
          setGuardError(t(Number(found.status) === GYM_OWNER_STATUS.APPROVED ? D.gymOwner.approvedMessage : D.gymOwner.pendingMessage));
          return;
        }
        if (id && found.id && found.id !== id) { setGuardError(t(D.gymOwner.noApplicationForEmail)); return; }
        setApplication({ ...found, email: found.email || normalizedEmail, businessEmail: found.businessEmail || normalizedEmail });
        // try stored prefill for field values
        const stored = loadGymOwnerPrefill();
        if (stored?.values) setPrefillValues(stored.values);
        setPrefillNoticeKey('resubmitPrefillNotice');
        return;
      }
      const notFound = response.status === 404 || response.message === 'GymOwner.NotFound' || response.message === 'User.UserNotFound' || response.message === 'GymOwner.NotSubmitted' || responseMentions(response, 'not found');
      setGuardError(notFound ? t(D.gymOwner.noApplicationForEmail) : getErrorMessage(response, lang) || t(D.gymOwner.statusLoadError));
    } catch (error) {
      setGuardError(error.message || t(D.gymOwner.statusLoadError));
    } finally { setLookupLoading(false); }
  };

  if (!id) {
    return (
      <div className="auth-page"><div className="wrap"><div className="auth-card" style={{ maxWidth: 760 }}>
        <div className="auth-alert error" role="alert"><AlertCircle size={18} /><span>{t(D.gymOwner.missingIdError)}</span></div>
        <p className="auth-footer-text" style={{ marginTop: 16 }}><Link to="/gym-owner/status">{t(D.gymOwner.trackApplication)}</Link></p>
      </div></div></div>
    );
  }

  if (application && application.statusKey && application.statusKey !== 'rejected') {
    const appEmail = application.email || application.businessEmail || emailFromQuery || email || '';
    return (
      <div className="auth-page"><div className="wrap"><div className="auth-card" style={{ maxWidth: 760 }}>
        <div className="auth-alert error" role="alert"><AlertCircle size={18} /><span>{t(D.gymOwner.notRejectedError)}</span></div>
        <p className="auth-footer-text" style={{ marginTop: 16 }}>
          <Link to={`/gym-owner/status${appEmail ? `?email=${encodeURIComponent(appEmail)}` : ''}`}>{t(D.gymOwner.backToStatus)}</Link>
        </p>
      </div></div></div>
    );
  }

  const initialValues = { ...(prefillValues || {}), ...(application || {}), email: application?.email || application?.businessEmail || emailFromQuery || email || prefillValues?.businessEmail || '' , businessEmail: application?.businessEmail || application?.email || emailFromQuery || email || prefillValues?.businessEmail || '' };
  const hasPrefillData = Boolean(initialValues.firstOwnerName || initialValues.phoneNumber || initialValues.city || initialValues.gymCommercialName);
  const effectivePrefillNotice = (prefillNoticeKey ? t(D.gymOwner[prefillNoticeKey]) : '') || (application && !hasPrefillData ? t(D.gymOwner.resubmitPrefillNotice) : (!application && hasPrefillData && prefillNoticeKey ? t(D.gymOwner.resubmitPrefillNotice) : ''));
  const showForm = Boolean(application) || hasPrefillData || (prefillNoticeKey && !loading);

  return (
    <div className="auth-page auth-page-captain wz">
      <div className="captain-register-shell">
        <div className="auth-top-links">
          <Link to="/" className="auth-back-link"><ArrowRight size={16} className="flip" /><span>{t(D.auth.backToHome)}</span></Link>
          <Link to={(application?.businessEmail || application?.email || emailFromQuery || email) ? `/gym-owner/status?email=${encodeURIComponent(application?.businessEmail || application?.email || emailFromQuery || email)}` : '/gym-owner/status'} className="auth-change-role">{t(D.gymOwner.backToStatus)}</Link>
        </div>

        {loading && <div className="auth-card"><p className="muted">{t(D.gymOwner.loadingStatus)}</p></div>}
        {guardError && (
          <div className="auth-alert error" role="alert" style={{ marginBottom: 12 }}>
            <AlertCircle size={18} />
            <div className="auth-alert-content">
              <span>{guardError}</span>
              <Link to="/gym-owner/status" className="auth-alert-action">{t(D.gymOwner.backToStatus)} &larr;</Link>
            </div>
          </div>
        )}

        {!loading && !application && !showForm && id && (
          <div className="auth-card auth-card-wide">
            <div className="auth-header"><h2>{t(D.gymOwner.resubmitTitle)}</h2><p>{t(D.gymOwner.resubmitSub)}</p></div>
            <form className="captain-search" onSubmit={handleEmailLookup} noValidate>
              <div className="form-group">
                <label htmlFor="go-resub-email">{t(D.gymOwner.businessEmail)}</label>
                <div className={`input-wrap${emailError ? ' invalid' : ''}`}>
                  <Mail size={18} className="input-icon" />
                  <input id="go-resub-email" type="email" dir="ltr" value={email} onChange={(event) => { setEmail(event.target.value); if (emailError) setEmailError(''); }} placeholder={t(D.auth.emailPlaceholder)} autoComplete="email" aria-invalid={Boolean(emailError)} />
                </div>
                {emailError && <small className="field-error" role="alert">{emailError}</small>}
              </div>
              <button type="submit" className="btn accent auth-submit-btn" disabled={lookupLoading}>{lookupLoading ? <span className="btn-spinner" /> : <span>{t(D.gymOwner.searchBtn)}</span>}</button>
            </form>
          </div>
        )}

        {!loading && (showForm || application) && (
          <div className="auth-card auth-card-wide captain-apply-card">
            <GymOwnerApplyForm mode="resubmit" applicationId={id} initialValues={initialValues} application={application} prefillNotice={effectivePrefillNotice || t(D.gymOwner.resubmitPrefillNotice)} />
          </div>
        )}
      </div>
    </div>
  );
}
