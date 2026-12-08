import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Mail } from 'lucide-react';
import { useT } from '../../ctx';
import { D } from '../../data';

export function ProfessionalReceivedPage() {
  const t = useT();
  const location = useLocation();
  const [params] = useSearchParams();
  const email = location.state?.email || params.get('email') || '';
  const applicationId = location.state?.applicationId || params.get('id') || '';

  return (
    <div className="auth-page">
      <div className="wrap">
        <div className="auth-card auth-card-wide" style={{ maxWidth: 760 }}>
          <div className="auth-header">
            <div className="success-icon">
              <CheckCircle2 size={44} />
            </div>
            <h2>{t(D.professional.receivedTitle)}</h2>
            <p>{t(D.professional.receivedSub)}</p>
          </div>

          <div className="auth-alert success" role="status" style={{ marginBottom: 16 }}>
            <CheckCircle2 size={18} />
            <span>{t(D.professional.applySuccess)}</span>
          </div>

          <div className="captain-status-card">
            {applicationId && (
              <div className="captain-details" style={{ marginTop: 0 }}>
                <div className="captain-detail">
                  <span>{t(D.professional.applicationIdLabel)}</span>
                  <b dir="ltr">{applicationId}</b>
                </div>
              </div>
            )}
            {email && (
              <div className="captain-details" style={{ marginTop: applicationId ? 10 : 0 }}>
                <div className="captain-detail">
                  <span>{t(D.professional.email)}</span>
                  <b dir="ltr">{email}</b>
                </div>
              </div>
            )}
            <div className="auth-helper-text" style={{ marginTop: 12 }}>
              <Mail size={16} />
              <span>{t(D.professional.receivedNote)}</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
            <Link className="btn primary" to={`/professional/status?email=${encodeURIComponent(email)}`}>
              {t(D.professional.viewStatus)}
            </Link>
            <Link className="btn ghost" to="/">
              {t(D.ui.home)}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
