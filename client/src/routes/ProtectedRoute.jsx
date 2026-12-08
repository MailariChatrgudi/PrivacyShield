// routes/ProtectedRoute.jsx
// Redirects unauthenticated visitors to /app/login.
// When requireConsent is true, redirects users without current consent to /app/consent.

import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children, requireConsent = false }) {
  const { user, loading, hasConsent } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: 'var(--color-bg)', color: 'var(--color-muted)' }}
      >
        <p className="text-sm" style={{ fontFamily: 'var(--font-mono)' }}>
          LOADING SESSION...
        </p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/app/login" state={{ from: location.pathname }} replace />;
  }

  if (requireConsent && !hasConsent && user.role !== 'admin') {
    return <Navigate to="/app/consent" replace />;
  }

  return children;
}
