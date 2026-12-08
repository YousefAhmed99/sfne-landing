import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useT } from '../../ctx';
import { D } from '../../data';
import { ProfessionalApplyForm } from './ProfessionalApplyForm';

export function ProfessionalApplyPage() {
  const t = useT();
  return (
    <div className="auth-page auth-page-captain wz">
      <div className="captain-register-shell">
        <div className="auth-top-links">
          <Link to="/" className="auth-back-link">
            <ArrowRight size={16} className="flip" />
            <span>{t(D.auth.backToHome)}</span>
          </Link>
          <Link to="/professional/status" className="auth-change-role">
            {t(D.professional.trackApplication)}
          </Link>
        </div>
        <ProfessionalApplyForm />
      </div>
    </div>
  );
}
