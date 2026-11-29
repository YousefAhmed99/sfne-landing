import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useT } from '../../ctx';
import { D } from '../../data';
import { CaptainApplyForm } from '../captain/CaptainApplyForm';
import { RoleChooser } from './RoleChooser';
import { TraineeRegisterForm } from './TraineeRegisterForm';

export function RegisterPage() {
  const t = useT();
  const [searchParams] = useSearchParams();
  const requested = searchParams.get('role');
  const role = requested === 'trainee' || requested === 'captain' ? requested : '';
  const isCaptain = role === 'captain';
  const topLinks = (
    <div className="auth-top-links">
      <Link to="/" className="auth-back-link">
        <ArrowRight size={16} className="flip" />
        <span>{t(D.auth.backToHome)}</span>
      </Link>
      <Link to="/register" className="auth-change-role">
        {t(D.roleChoice.changeRole)}
      </Link>
    </div>
  );

  return (
    <div className={`auth-page${isCaptain ? ' auth-page-captain wz' : ''}`}>
      <div className={isCaptain ? 'captain-register-shell' : 'wrap'}>
        {role ? (
          role === 'trainee' ? (
            <div className="auth-card auth-card-wide trainee-register-card">
              {topLinks}
              <TraineeRegisterForm />
            </div>
          ) : (
            <>
              {topLinks}
              <CaptainApplyForm />
            </>
          )
        ) : (
          <div className="auth-card auth-card-wide">
            <Link to="/" className="auth-back-link">
              <ArrowRight size={16} className="flip" />
              <span>{t(D.auth.backToHome)}</span>
            </Link>
            <RoleChooser basePath="/register" mode="register" />
          </div>
        )}
      </div>
    </div>
  );
}
