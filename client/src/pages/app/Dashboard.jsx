// pages/app/Dashboard.jsx
// User dashboard: 4 stat cards (Tracked, Removed, Pending, Not removable),
// split progress bar, recent requests list, and Run new scan CTA.

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, CheckCircle2, Clock, Lock, Plus, ArrowRight } from 'lucide-react';
import api from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import AppLayout from '../../components/layout/AppLayout.jsx';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Stat from '../../components/ui/Stat.jsx';

const STATUS_BADGE = {
  pending: { variant: 'unverified', label: 'Pending' },
  removed: { variant: 'verified', label: 'Removed' },
  not_removable: { variant: 'locked', label: 'Not removable' },
};

export default function Dashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/dashboard/summary')
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load dashboard summary.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const total = summary?.tracked || 0;
  const pctRemoved = total ? Math.round((summary.removed / total) * 100) : 0;
  const pctPending = total ? Math.round((summary.pending / total) * 100) : 0;
  const pctLocked = total ? Math.max(0, 100 - pctRemoved - pctPending) : 0;

  return (
    <AppLayout>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <p
            className="text-xs uppercase tracking-widest mb-1"
            style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-signal)' }}
          >
            Dashboard
          </p>
          <h1
            className="text-2xl sm:text-3xl font-bold"
            style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}
          >
            Welcome, {user?.name}
          </h1>
        </div>
        <Link to="/app/identifiers">
          <Button>
            <Plus size={16} />
            Run new scan
          </Button>
        </Link>
      </div>

      {/* Loading skeleton */}
      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Loading dashboard">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-28 rounded-2xl border animate-pulse"
              style={{ background: 'var(--color-bg-raised)', borderColor: 'var(--color-line)' }}
            />
          ))}
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <Card>
          <p className="text-sm" style={{ color: 'var(--color-alert)' }}>{error}</p>
        </Card>
      )}

      {/* Loaded */}
      {!loading && !error && summary && (
        <div className="space-y-6">
          {/* 4 stat cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Stat label="Tracked" value={summary.tracked} color="var(--color-text)" icon={Activity} padTwo />
            <Stat label="Removed" value={summary.removed} color="var(--color-ok)" icon={CheckCircle2} padTwo />
            <Stat label="Pending" value={summary.pending} color="var(--color-warn)" icon={Clock} padTwo />
            <Stat label="Not removable" value={summary.notRemovable} color="var(--color-muted)" icon={Lock} padTwo />
          </div>

          {/* Secondary counts + split progress bar */}
          <Card>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <p className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>
                Removal progress
              </p>
              <p className="text-xs" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-muted)' }}>
                {summary.identifiers} identifier(s) · {summary.scans} scan(s) · {summary.exposures} finding(s)
              </p>
            </div>

            {total === 0 ? (
              <p className="text-xs" style={{ color: 'var(--color-muted)' }}>
                No removal requests tracked yet. Run a scan to see your breakdown.
              </p>
            ) : (
              <>
                <div
                  className="h-3 w-full rounded-full overflow-hidden flex"
                  style={{ background: 'var(--color-bg)' }}
                  role="img"
                  aria-label={`${pctRemoved}% removed, ${pctPending}% pending, ${pctLocked}% not removable`}
                >
                  {summary.removed > 0 && (
                    <div style={{ width: `${pctRemoved}%`, background: 'var(--color-ok)' }} />
                  )}
                  {summary.pending > 0 && (
                    <div style={{ width: `${pctPending}%`, background: 'var(--color-warn)' }} />
                  )}
                  {summary.notRemovable > 0 && (
                    <div style={{ width: `${pctLocked}%`, background: 'var(--color-muted)' }} />
                  )}
                </div>
                <div className="mt-3 flex flex-wrap gap-4 text-xs" style={{ color: 'var(--color-muted)' }}>
                  <span style={{ color: 'var(--color-ok)' }}>Removed: {pctRemoved}%</span>
                  <span style={{ color: 'var(--color-warn)' }}>Pending: {pctPending}%</span>
                  <span>Not removable: {pctLocked}%</span>
                </div>
              </>
            )}
          </Card>

          {/* Empty state vs Recent requests */}
          {summary.recentRequests.length === 0 ? (
            <Card className="text-center py-10">
              <h2
                className="text-lg font-semibold mb-1"
                style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}
              >
                Ready to check your exposure?
              </h2>
              <p className="text-sm mb-5" style={{ color: 'var(--color-muted)' }}>
                Add a phone number or email, scan for exposures, and send erasure requests.
              </p>
              <Link to="/app/identifiers">
                <Button>Add your first identifier</Button>
              </Link>
            </Card>
          ) : (
            <Card>
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="text-base font-semibold" style={{ color: 'var(--color-text)' }}>
                  Recent removal requests
                </h2>
                <Link
                  to="/app/requests"
                  className="inline-flex items-center gap-1 text-xs underline"
                  style={{ color: 'var(--color-signal-2)' }}
                >
                  View all <ArrowRight size={13} />
                </Link>
              </div>
              <div className="space-y-2.5">
                {summary.recentRequests.map((item) => {
                  const badge = STATUS_BADGE[item.status] || STATUS_BADGE.pending;
                  return (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      style={{ background: 'var(--color-bg)', borderColor: 'var(--color-line)' }}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="text-xs"
                          style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-signal-2)' }}
                        >
                          ER-{item.id}
                        </span>
                        <span className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>
                          {item.source}
                        </span>
                        <span
                          className="text-xs"
                          style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-muted)' }}
                        >
                          {item.maskedSnippet}
                        </span>
                      </div>
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </div>
      )}
    </AppLayout>
  );
}
