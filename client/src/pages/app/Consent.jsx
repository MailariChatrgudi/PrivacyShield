// pages/app/Consent.jsx
// Full-screen consent gate: explains exactly what ExposureGuard stores and does,
// and blocks scanning until the user checks the box and submits.

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import api from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';

export default function Consent() {
  const { acceptConsent, logout } = useAuth();
  const navigate = useNavigate();

  const [consent, setConsent] = useState(null);
  const [checked, setChecked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/consent/current')
      .then((data) => {
        if (active) setConsent(data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load consent statement.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleAccept(e) {
    e.preventDefault();
    if (!checked || !consent) return;
    setError('');
    setSubmitting(true);
    try {
      await acceptConsent(consent.version);
      navigate('/app');
    } catch (err) {
      setError(err.message || 'Could not record consent.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center px-6 py-12"
      style={{ background: 'var(--color-bg)' }}
    >
      <div className="w-full max-w-2xl">
        <Card>
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2">
              <ShieldCheck size={22} color="var(--color-signal)" />
              <span
                className="text-xs uppercase tracking-widest"
                style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-signal)' }}
              >
                Privacy Consent {consent?.version ? `· v${consent.version}` : ''}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/app/login');
              }}
              className="text-xs underline cursor-pointer"
              style={{ color: 'var(--color-muted)' }}
            >
              Sign out
            </button>
          </div>

          <h1
            className="text-2xl font-bold mb-4"
            style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}
          >
            Consent before scanning
          </h1>

          {loading && (
            <p className="text-sm py-8" style={{ color: 'var(--color-muted)' }}>
              Loading consent statement...
            </p>
          )}

          {error && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-xl text-sm border"
              style={{
                borderColor: 'var(--color-alert)',
                color: 'var(--color-alert)',
                background: 'rgba(255 107 107 / 0.08)',
              }}
            >
              {error}
            </div>
          )}

          {!loading && consent && (
            <>
              <div
                className="p-4 rounded-xl border text-sm whitespace-pre-line mb-6"
                style={{
                  background: 'var(--color-bg)',
                  borderColor: 'var(--color-line)',
                  color: 'var(--color-text)',
                }}
              >
                {consent.statement}
              </div>

              {consent.accepted ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--color-ok)' }}>
                    <CheckCircle2 size={18} />
                    <span>
                      Accepted on {new Date(consent.agreedAt).toLocaleString()}
                    </span>
                  </div>
                  <Link to="/app">
                    <Button>Go to Dashboard</Button>
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleAccept} className="space-y-5">
                  <label
                    htmlFor="consent-agree"
                    className="flex items-start gap-3 cursor-pointer text-sm"
                    style={{ color: 'var(--color-text)' }}
                  >
                    <input
                      id="consent-agree"
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => setChecked(e.target.checked)}
                      className="mt-1 h-4 w-4 accent-[var(--color-signal)] cursor-pointer"
                    />
                    <span>
                      I have read and understood the privacy statement above and authorise
                      ExposureGuard to scan my verified identifiers on my behalf.
                    </span>
                  </label>

                  <Button type="submit" disabled={!checked || submitting}>
                    {submitting ? 'Saving consent...' : 'Accept & Continue'}
                  </Button>
                </form>
              )}
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
