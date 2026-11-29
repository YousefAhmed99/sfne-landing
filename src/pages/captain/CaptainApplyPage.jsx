import { Navigate } from 'react-router-dom';

/** Legacy URL: the captain application now lives inside /register role choice. */
export function CaptainApplyPage() {
  return <Navigate to="/register?role=captain" replace />;
}
