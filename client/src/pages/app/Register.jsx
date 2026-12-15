// pages/app/Register.jsx
// User registration form with client validation and API field-level error display.

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { APP_NAME } from '../../lib/config.js';
import Card from '../../components/ui/Card.jsx';
import Input from '../../components/ui/Input.jsx';
import Button from '../../components/ui/Button.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function validateClient() {
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Name must be at least 2 characters.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = 'Please enter a valid email address.';
    if (form.password.length < 8) errs.password = 'Password must be at least 8 characters.';
    return errs;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    const clientErrs = validateClient();
    if (Object.keys(clientErrs).length > 0) {
      setFieldErrors(clientErrs);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      await register(form);
      navigate('/app/consent');
    } catch (err) {
      if (Array.isArray(err.details)) {
        const mapped = {};
        for (const d of err.details) mapped[d.field] = d.message;
        setFieldErrors(mapped);
      } else {
        setFormError(err.message || 'Could not create account.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="app-light min-h-dvh flex items-center justify-center px-4 sm:px-6 py-12"
      style={{ background: 'var(--bg)' }}
    >
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2 mb-8">
          <Shield size={22} color="var(--primary)" />
          <span className="text-lg font-semibold" style={{ fontFamily: 'var(--font-display)', color: 'var(--text)' }}>
            {APP_NAME}
          </span>
        </Link>

        <Card>
          <p
            className="text-xs uppercase tracking-widest mb-2"
            style={{ fontFamily: 'var(--font-mono)', color: 'var(--primary)' }}
          >
            Step 1 · Create account
          </p>
          <h1
            className="font-bold mb-6"
            style={{
              fontFamily: 'var(--font-display)',
              color: 'var(--text)',
              fontSize: 'clamp(1.5rem, 4vw, 2rem)',
            }}
          >
            Register
          </h1>

          {formError && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-xl text-sm border"
              style={{
                borderColor: 'var(--danger)',
                color: 'var(--danger)',
                background: 'var(--danger-soft)',
              }}
            >
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              id="reg-name"
              label="Full name"
              type="text"
              autoComplete="name"
              placeholder="Aarav Sharma"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              error={fieldErrors.name}
              required
            />
            <Input
              id="reg-email"
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              error={fieldErrors.email}
              required
            />
            <Input
              id="reg-password"
              label="Password (min 8 characters)"
              type="password"
              autoComplete="new-password"
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              error={fieldErrors.password}
              required
            />

            <Button type="submit" disabled={submitting} className="w-full mt-2">
              {submitting ? 'Creating account...' : 'Create account'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm" style={{ color: 'var(--color-muted)' }}>
            Already have an account?{' '}
            <Link to="/app/login" className="underline" style={{ color: 'var(--color-signal-2)' }}>
              Sign in
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
