// pages/app/Requests.jsx
// Lists the user's removal requests with status pills, filters, and Ethereal email previews.

import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, ExternalLink, Mail } from 'lucide-react';
import api from '../../lib/api.js';
import AppLayout from '../../components/layout/AppLayout.jsx';
import Card from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';

const STATUS_BADGE = {
  pending: { variant: 'unverified', label: 'Pending' },
  removed: { variant: 'verified', label: 'Removed' },
  not_removable: { variant: 'locked', label: 'Not removable' },
};

const FILTERS = [
  { key: '', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'removed', label: 'Removed' },
  { key: 'not_removable', label: 'Not removable' },
];

export default function Requests() {
  const [status, setStatus] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRequests = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
        setError('');
      }
      const qs = status ? `?status=${encodeURIComponent(status)}` : '';
      try {
        const data = await api.get(`/removal-requests${qs}`);
        setItems(data);
        setError('');
      } catch (err) {
        if (!silent) {
          setError(err.message || 'Could not load removal requests.');
        }
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [status]
  );

  useEffect(() => {
    loadRequests(false);
  }, [loadRequests]);

  // Refresh every 5s while any request is still pending (e.g., partner webhook response)
  const hasPending = items.some((r) => r.status === 'pending');
  useEffect(() => {
    if (!hasPending) return undefined;
    const timer = setInterval(() => {
      loadRequests(true);
    }, 5000);
    return () => clearInterval(timer);
  }, [hasPending, loadRequests]);

  return (
    <AppLayout>
      <p
        className="text-xs uppercase tracking-widest mb-2"
        style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-signal)' }}
      >
        Step 3 · Track Requests
      </p>
      <h1
        className="text-3xl font-bold mb-6"
        style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}
      >
        Removal Requests
      </h1>

      {/* Filter pills */}
      <div className="flex flex-wrap gap-2 mb-6">
        {FILTERS.map((f) => (
          <button
            key={f.key || 'all'}
            type="button"
            onClick={() => setStatus(f.key)}
            className="px-4 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors"
            style={{
              background: status === f.key ? 'var(--color-signal)' : 'var(--color-bg-raised)',
              color: status === f.key ? '#07080C' : 'var(--color-muted)',
              border: '1px solid var(--color-line)',
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading && (
        <div className="space-y-3" aria-label="Loading requests">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-24 rounded-2xl border animate-pulse"
              style={{ background: 'var(--color-bg-raised)', borderColor: 'var(--color-line)' }}
            />
          ))}
        </div>
      )}

      {!loading && error && (
        <Card>
          <p className="text-sm" style={{ color: 'var(--color-alert)' }}>{error}</p>
        </Card>
      )}

      {!loading && !error && items.length === 0 && (
        <Card className="text-center py-10">
          <p className="text-base font-medium mb-1" style={{ color: 'var(--color-text)' }}>
            No removal requests found
          </p>
          <p className="text-sm mb-4" style={{ color: 'var(--color-muted)' }}>
            Scan an identifier and select findings to send erasure requests.
          </p>
          <Link to="/app/identifiers" className="text-sm underline" style={{ color: 'var(--color-signal-2)' }}>
            Go to Identifiers
          </Link>
        </Card>
      )}

      {!loading && !error && items.length > 0 && (
        <div className="space-y-3">
          {items.map((req) => {
            const badge = STATUS_BADGE[req.status] || STATUS_BADGE.pending;
            const isPartner = Boolean(req.isPartnerSource || req.sourceSlug === 'loan-leads');
            return (
              <Card key={req.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span
                      className="text-xs px-2 py-0.5 rounded border"
                      style={{
                        borderColor: 'var(--color-line)',
                        color: 'var(--color-signal-2)',
                        fontFamily: 'var(--font-mono)',
                      }}
                    >
                      ER-{req.id}
                    </span>
                    <span className="text-base font-semibold" style={{ color: 'var(--color-text)' }}>
                      {req.source}
                    </span>
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                    {req.status === 'pending' && isPartner && (
                      <span
                        className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full border"
                        style={{
                          borderColor: 'rgba(92,200,255,0.35)',
                          background: 'rgba(92,200,255,0.10)',
                          color: 'var(--color-signal-2)',
                          fontFamily: 'var(--font-mono)',
                        }}
                      >
                        <Clock size={11} />
                        Awaiting partner response
                      </span>
                    )}
                  </div>

                  <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
                    {req.title} ·{' '}
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text)' }}>
                      {req.maskedSnippet}
                    </span>
                  </p>

                  {req.emailSentAt ? (
                    <p className="text-xs mt-1 flex items-center gap-1.5" style={{ color: 'var(--color-muted)' }}>
                      <Mail size={12} />
                      Request sent {new Date(req.emailSentAt).toLocaleString()}
                    </p>
                  ) : req.status === 'pending' && isPartner ? (
                    <p className="text-xs mt-1" style={{ color: 'var(--color-signal-2)' }}>
                      Partner notification delivered to LoanLeadsHub console (no email required)
                    </p>
                  ) : req.status === 'pending' ? (
                    <p className="text-xs mt-1" style={{ color: 'var(--color-warn)' }}>
                      Email delivery pending (not yet sent)
                    </p>
                  ) : null}

                  {req.adminNote && (
                    <p className="text-xs mt-1" style={{ color: 'var(--color-muted)' }}>
                      Note: {req.adminNote}
                    </p>
                  )}
                </div>

                {req.emailPreviewUrl && (
                  <a
                    href={req.emailPreviewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-medium shrink-0 hover:border-[var(--color-signal-2)]"
                    style={{ borderColor: 'var(--color-line)', color: 'var(--color-signal-2)' }}
                  >
                    Email preview <ExternalLink size={13} />
                  </a>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </AppLayout>
  );
}
