import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './auth-store';

/** Everything inside needs a signed-in person. A reload first checks that the saved session is still good. */
export function AuthGate() {
  const status = useAuth((s) => s.status);
  const location = useLocation();

  useEffect(() => {
    if (useAuth.getState().status === 'checking') void useAuth.getState().restore();
  }, []);

  if (status === 'checking') {
    return (
      <div className="auth auth--wait" role="status" aria-live="polite">
        Opening your shop...
      </div>
    );
  }
  if (status === 'signed-out') return <Navigate to="/sign-in" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}
