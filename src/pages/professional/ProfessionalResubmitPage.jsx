import { useEffect, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, Info } from 'lucide-react';
import { useT } from '../../ctx';
import { D } from '../../data';
import { getStoredAccessToken } from '../../api/client';
import { professionalsApi, normalizeProfessionalApplication } from '../../api/professionals';
import { ProfessionalApplyForm } from './ProfessionalApplyForm';

export function ProfessionalResubmitPage() {
  const t = useT();
  const { id } = useParams();
  const location = useLocation();
  const [params] = useSearchParams();
  const emailFromQuery = params.get('email') || '';
  const [application, setApplication] = useState(() => {
    const a = location.state?.application;
    return a && a.id ? a : null;
  });
  const [loading, setLoading] = useState(!application && Boolean(id));
  const [loadNotice, setLoadNotice] = useState('');

  useEffect(() => {
    if (application || !id) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      // Best effort: if user is authenticated, load my-application.
      if (getStoredAccessToken()) {
        try {
          const res = await professionalsApi.getMyApplication();
          if (!cancelled && res.isSuccess && res.object) {
            const app = normalizeProfessionalApplication(res.object);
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
      // No public "get application by id" endpoint exists; allow manual re-entry.
      if (!cancelled) {
        setLoading(false);
        setLoadNotice('prefillUnavailable');
      }
    })();
    return () => { cancelled = true; };
  }, [application, id]);

  if (!id) {
    return (
      <div className="auth-page"><div className="wrap"><div className="auth-card" style={{ maxWidth: 760 }}>
        <div className="auth-alert error" role="alert"><AlertCircle size={18} /><span>{t(D.professional.missingIdError)}</span></div>
        <p className="auth-footer-text" style={{ marginTop: 16 }}><Link to="/professional/status">{t(D.professional.trackApplication)}</Link></p>
      </div></div></div>
    );
  }

  // If application is loaded but not rejected, show a clear message.
  if (application && application.statusKey && application.statusKey !== 'rejected') {
    const email = application.email || emailFromQuery || '';
    return (
      <div className="auth-page"><div className="wrap"><div className="auth-card" style={{ maxWidth: 760 }}>
        <div className="auth-alert error" role="alert"><AlertCircle size={18} /><span>{t(D.professional.notRejectedError)}</span></div>
        <p className="auth-footer-text" style={{ marginTop: 16 }}>
          <Link to={`/professional/status?email=${encodeURIComponent(email)}`}>{t(D.professional.backToStatus)}</Link>
        </p>
      </div></div></div>
    );
  }

  const initialValues = { ...(application || {}), email: (application?.email || emailFromQuery || '') };

  return (
    <div className="auth-page auth-page-captain wz">
      <div className="captain-register-shell">
        <div className="auth-top-links">
          <Link to="/" className="auth-back-link">
            <ArrowRight size={16} className="flip" />
            <span>{t(D.auth.backToHome)}</span>
          </Link>
          <Link to={(application?.email || emailFromQuery) ? `/professional/status?email=${encodeURIComponent(application?.email || emailFromQuery)}` : '/professional/status'} className="auth-change-role">
            {t(D.professional.backToStatus)}
          </Link>
        </div>

        {loading && <div className="auth-card"><p className="muted">{t(D.professional.loadingStatus)}</p></div>}

        {!loading && loadNotice === 'prefillUnavailable' && (
          <div className="auth-alert" role="status" style={{ marginBottom: 12, alignItems: 'flex-start' }}>
            <Info size={18} />
            <span>{t(D.professional.resubmitPrefillNotice)}</span>
          </div>
        )}

        {!loading && (
          <ProfessionalApplyForm
            mode="resubmit"
            applicationId={id}
            initialValues={initialValues}
          />
        )}
      </div>
    </div>
  );
}

