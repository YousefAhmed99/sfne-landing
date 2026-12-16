import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../ctx';
import { D } from '../data';

function AuthLoading() {
  return (
    <div className="auth-page">
      <div className="wrap center">
        <span className="page-spinner" />
      </div>
    </div>
  );
}

export function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading, sessionExpired } = useAuth();
  const location = useLocation();
  if (isLoading) return <AuthLoading />;
  if (!isAuthenticated) {
    const lang = typeof document !== 'undefined' ? (document.documentElement.lang || 'ar') : 'ar';
    const pair = sessionExpired ? D.auth.sessionExpiredMsg : D.auth.loginRequiredMsg;
    return <Navigate to="/login" replace state={{ from: location, error: pair[lang === 'ar' ? 0 : 1] }} />;
  }
  return children;
}
