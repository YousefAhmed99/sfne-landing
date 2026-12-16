import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useT } from '../../ctx';
import { D } from '../../data';
import { CaptainApplyForm } from '../captain/CaptainApplyForm';
import { GymOwnerApplyForm } from '../gymOwner/GymOwnerApplyForm';
import { ProfessionalApplyForm } from '../professional/ProfessionalApplyForm';
import { RoleChooser } from './RoleChooser';
import { TraineeRegisterForm } from './TraineeRegisterForm';

export function RegisterPage() {
  const t = useT();
  const [searchParams] = useSearchParams();
  const requested = searchParams.get('role');
  const role = ['trainee', 'captain', 'professional', 'gymOwner'].includes(requested) ? requested : '';
  const unknownRole = Boolean(requested) && !role;
  const isCaptain = role === 'captain';
  const isProfessional = role === 'professional';
  const isGymOwner = role === 'gymOwner';
  const wide = isCaptain || isProfessional || isGymOwner;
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
    <div className={`auth-page${wide ? ' auth-page-captain wz' : ''}`}>
      <div className={wide ? 'captain-register-shell' : 'wrap'}>
        {role ? (
          role === 'trainee' ? (
            <div className="auth-card auth-card-wide trainee-register-card">
              {topLinks}
              <TraineeRegisterForm />
            </div>
          ) : role === 'professional' ? (
            <>
              {topLinks}
              <ProfessionalApplyForm />
            </>
          ) : role === 'gymOwner' ? (
            <>
              {topLinks}
              <GymOwnerApplyForm />
            </>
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
            {unknownRole && (
              <div className="auth-alert error" role="alert" style={{ marginBottom: 12 }}>
                <span>{t(D.roleChoice.unknownRole)}</span>
              </div>
            )}
            <RoleChooser basePath="/register" mode="register" />
          </div>
        )}
      </div>
    </div>
  );
}
