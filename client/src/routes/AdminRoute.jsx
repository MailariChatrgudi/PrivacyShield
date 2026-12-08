// routes/AdminRoute.jsx
// Protects /admin/* pages: requires login AND role === 'admin'.
// Regular users see a clear 403 Forbidden screen instead of silent redirect.

import { Link, Navigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';

export default function AdminRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: 'var(--color-bg)', color: 'var(--color-muted)' }}
      >
        <p className="text-sm" style={{ fontFamily: 'var(--font-mono)' }}>
          VERIFYING PERMISSIONS...
        </p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/app/login" replace />;
  }

  if (user.role !== 'admin') {
    return (
      <div
        className="min-h-screen flex items-center justify-center px-6"
        style={{ background: 'var(--color-bg)' }}
      >
        <Card className="max-w-md w-full text-center">
          <div className="flex justify-center mb-4">
            <ShieldAlert size={40} color="var(--color-alert)" />
          </div>
          <p
            className="text-xs uppercase tracking-widest mb-2"
            style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-alert)' }}
          >
            403 · FORBIDDEN
          </p>
          <h1
            className="text-2xl font-bold mb-2"
            style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}
          >
            Admin access required
          </h1>
          <p className="text-sm mb-6" style={{ color: 'var(--color-muted)' }}>
            Your account does not have administrator permissions to view this page.
          </p>
          <Link to="/app">
            <Button variant="ghost">Back to Dashboard</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return children;
}
