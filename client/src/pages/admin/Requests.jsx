// pages/admin/Requests.jsx
// Admin view of all removal requests with status update actions.

import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import api from '../../lib/api.js';
import AppLayout from '../../components/layout/AppLayout.jsx';
import Card from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';

const STATUS_BADGE = {
  pending: { variant: 'unverified', label: 'Pending' },
  removed: { variant: 'verified', label: 'Removed' },
  not_removable: { variant: 'locked', label: 'Not removable' },
};

export default function AdminRequests() {
  const [items, setItems] = useState([]);
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  async function loadRequests() {
    setError('');
    try {
      const data = await api.get('/admin/removal-requests');
      setItems(data);
      const map = {};
      for (const r of data) map[r.id] = r.adminNote || '';
      setNotes(map);
    } catch (err) {
      setError(err.message || 'Could not load removal requests.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRequests();
  }, []);

  async function handleStatus(reqId, nextStatus) {
    setError('');
    setBusyId(reqId);
    try {
      const updated = await api.patch(`/admin/removal-requests/${reqId}/status`, {
        status: nextStatus,
        note: notes[reqId] || '',
      });
      setItems((prev) =>
        prev.map((item) =>
          item.id === reqId
            ? {
                ...item,
                status: updated.status,
                adminNote: updated.adminNote,
                resolvedAt: updated.resolvedAt,
              }
            : item
        )
      );
    } catch (err) {
      setError(err.message || 'Could not update status.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AppLayout>
      <p
        className="text-xs uppercase tracking-widest mb-2"
        style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-signal)' }}
      >
        Admin · Requests
      </p>
      <h1
        className="text-3xl font-bold mb-6"
        style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}
      >
        All Removal Requests
      </h1>

      {error && (
        <div
          role="alert"
          className="mb-4 p-3 rounded-xl border text-sm"
          style={{
            borderColor: 'var(--danger)',
            background: 'var(--danger-soft)',
            color: 'var(--danger)',
          }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-24 rounded-2xl border animate-pulse"
              style={{ background: 'var(--color-bg-raised)', borderColor: 'var(--color-line)' }}
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="text-center py-10">
          <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
            No removal requests submitted yet.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((req) => {
            const badge = STATUS_BADGE[req.status] || STATUS_BADGE.pending;
            return (
              <Card key={req.id} className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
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
                    <span className="font-semibold" style={{ color: 'var(--color-text)' }}>
                      {req.userName}
                    </span>
                    <span className="text-sm" style={{ color: 'var(--color-muted)' }}>
                      → {req.source} ({req.maskedSnippet})
                    </span>
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                  </div>

                  {req.emailPreviewUrl && (
                    <a
                      href={req.emailPreviewUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs underline"
                      style={{ color: 'var(--color-signal-2)' }}
                    >
                      Preview email <ExternalLink size={12} />
                    </a>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                  <input
                    type="text"
                    aria-label={`Admin note for ER-${req.id}`}
                    placeholder="Admin note (required for Not removable)"
                    value={notes[req.id] ?? ''}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [req.id]: e.target.value }))}
                    className="flex-1 min-h-[44px] px-3 py-2 rounded-xl border text-sm"
                    style={{
                      background: 'var(--surface)',
                      borderColor: 'var(--line)',
                      color: 'var(--text)',
                    }}
                  />
                  <Button
                    variant="success"
                    disabled={busyId === req.id}
                    onClick={() => handleStatus(req.id, 'removed')}
                  >
                    Mark Removed
                  </Button>
                  <Button
                    variant="danger"
                    disabled={busyId === req.id}
                    onClick={() => handleStatus(req.id, 'not_removable')}
                  >
                    Mark Not Removable
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </AppLayout>
  );
}
