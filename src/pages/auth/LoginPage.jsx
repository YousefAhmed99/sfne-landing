import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useT } from '../../ctx';
import { D } from '../../data';
import { AuthLoginForm } from './AuthLoginForm';

// Kept for older imports (GoogleCallbackPage still imports it from here).
export { GoogleIcon } from './GoogleIcon';

/** One login form for both roles; the role chooser was removed. */
export function LoginPage() {
  const t = useT();

  return (
    <div className="auth-page">
      <div className="wrap">
        <div className="auth-card">
          <Link to="/" className="auth-back-link">
            <ArrowRight size={16} className="flip" />
            <span>{t(D.auth.backToHome)}</span>
          </Link>
          <AuthLoginForm />
        </div>
      </div>
    </div>
  );
}
