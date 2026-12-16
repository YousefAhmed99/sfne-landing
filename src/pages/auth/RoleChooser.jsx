import { Link } from 'react-router-dom';
import { Building2, Dumbbell, Stethoscope, UserCheck } from 'lucide-react';
import { useT } from '../../ctx';
import { D } from '../../data';

/** Shared role picker for /register and /login. */
export function RoleChooser({ basePath, mode }) {
  const t = useT();
  const isRegister = mode === 'register';

  const roles = [
    {
      key: 'trainee',
      label: D.roleChoice.trainee,
      description: isRegister
        ? D.roleChoice.traineeRegisterDesc
        : D.roleChoice.traineeLoginDesc,
      Icon: Dumbbell,
    },
    {
      key: 'captain',
      label: D.roleChoice.captain,
      description: isRegister
        ? D.roleChoice.captainRegisterDesc
        : D.roleChoice.captainLoginDesc,
      Icon: UserCheck,
    },
    {
      key: 'professional',
      label: D.roleChoice.professional,
      description: isRegister
        ? D.roleChoice.professionalRegisterDesc
        : D.roleChoice.professionalLoginDesc,
      Icon: Stethoscope,
    },
    {
      key: 'gymOwner',
      label: D.roleChoice.gymOwner,
      description: isRegister
        ? D.roleChoice.gymOwnerRegisterDesc
        : D.roleChoice.gymOwnerLoginDesc,
      Icon: Building2,
    },
  ];

  return (
    <>
      <div className="auth-header">
        <h2>{t(isRegister ? D.roleChoice.registerTitle : D.roleChoice.loginTitle)}</h2>
        <p>{t(isRegister ? D.roleChoice.registerSub : D.roleChoice.loginSub)}</p>
      </div>

      <div className="role-chooser" role="group" aria-label={t(isRegister ? D.roleChoice.registerTitle : D.roleChoice.loginTitle)}>
        {roles.map(({ key, label, description, Icon }) => (
          <Link
            key={key}
            to={`${basePath}?role=${key}`}
            className="role-card"
            aria-label={`${t(label)} — ${t(description)}`}
          >
            <span className="role-icon"><Icon size={26} /></span>
            <b>{t(label)}</b>
            <small>{t(description)}</small>
          </Link>
        ))}
      </div>
    </>
  );
}
