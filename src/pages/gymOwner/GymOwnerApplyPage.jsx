import { Navigate } from 'react-router-dom';

/** Legacy/shortcut URL: gym owner application lives inside /register role choice. */
export function GymOwnerApplyPage() {
  return <Navigate to="/register?role=gymOwner" replace />;
}
