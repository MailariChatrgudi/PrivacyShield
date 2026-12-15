// pages/app/Dashboard.jsx
// User dashboard (07C light theme): greeting, 4 stat cards (2x2 on phone),
// Next best action card, segmented removal progress bar, and recent requests.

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

function getNextAction(summary) {
  if (!summary || summary.identifiers === 0) {
    return {
      title: 'Add your first identifier',
      desc: 'Add an email address or demo phone number to scan where it is exposed.',
      to: '/app/identifiers',
      cta: 'Add identifier',
    };
  }
  if (summary.scans === 0) {
    return {
      title: 'Run your first exposure scan',
      desc: 'You have an identifier ready. Launch a scan to check mock directories or breaches.',
      to: '/app/identifiers',
      cta: 'Run scan',
    };
  }
  if (summary.pending > 0) {
    return {
      title: `${summary.pending} request(s) awaiting platform response`,
      desc: 'Track email previews and live partner removal updates on your Requests page.',
      to: '/app/requests',
      cta: 'View requests',
    };
  }
  return {
    title: 'Stay on top of new exposures',
    desc: 'All current removal requests are resolved. Re-scan anytime to verify listings stay clear.',
    to: '/app/identifiers',
    cta: 'Run new scan',
  };
}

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
  const resolvedCount = (summary?.removed || 0) + (summary?.notRemovable || 0);
  const nextAction = getNextAction(summary);

  const subSentence = !summary
    ? 'Overview of your monitored identifiers and removal progress.'
    : summary.pending > 0
      ? `You have ${summary.pending} pending request(s). We're waiting on the platforms.`
      : summary.tracked > 0
        ? `${resolvedCount} of ${total} request(s) resolved so far.`
        : 'Add a phone number or email to scan for public exposures.';

  return (
    <AppLayout>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <p
            className="text-xs uppercase tracking-widest mb-1"
            style={{ fontFamily: 'var(--font-mono)', color: 'var(--primary)' }}
          >
            Dashboard
          </p>
          <h1
            className="font-bold"
            style={{
              fontFamily: 'var(--font-display)',
              color: 'var(--text)',
              fontSize: 'clamp(1.5rem, 4vw, 2.25rem)',
            }}
          >
            Welcome, {user?.name}
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            {subSentence}
          </p>
        </div>
        <Link to="/app/identifiers" className="self-start sm:self-auto">
          <Button>
            <Plus size={16} />
            Run new scan
          </Button>
        </Link>
      </div>

      {/* Loading skeleton */}
      {loading && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" aria-label="Loading dashboard">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-28 rounded-2xl border animate-pulse"
              style={{ background: 'var(--surface)', borderColor: 'var(--line)' }}
            />
          ))}
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <Card>
          <p className="text-sm" style={{ color: 'var(--danger)' }}>{error}</p>
        </Card>
      )}

      {/* Loaded */}
      {!loading && !error && summary && (
        <div className="space-y-6">
          {/* 4 stat cards (2x2 on mobile, 4-col on desktop; no leading zeros) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <Stat
              label="Tracked"
              value={summary.tracked}
              color="var(--primary)"
              iconBg="var(--primary-soft)"
              icon={Activity}
            />
            <Stat
              label="Removed"
              value={summary.removed}
              color="var(--success)"
              iconBg="var(--success-soft)"
              icon={CheckCircle2}
            />
            <Stat
              label="Pending"
              value={summary.pending}
              color="var(--warning)"
              iconBg="var(--warning-soft)"
              icon={Clock}
            />
            <Stat
              label="Not removable"
              value={summary.notRemovable}
              color="var(--neutral)"
              iconBg="var(--neutral-soft)"
              icon={Lock}
            />
          </div>

          {/* Next best action + Removal progress (12-col grid on desktop) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Card className="lg:col-span-5 flex flex-col justify-between gap-4">
              <div>
                <p
                  className="text-xs uppercase tracking-widest mb-1.5"
                  style={{ fontFamily: 'var(--font-mono)', color: 'var(--primary)' }}
                >
                  Next best action
                </p>
                <h2
                  className="text-lg font-semibold mb-1"
                  style={{ fontFamily: 'var(--font-display)', color: 'var(--text)' }}
                >
                  {nextAction.title}
                </h2>
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  {nextAction.desc}
                </p>
              </div>
              <div>
                <Link to={nextAction.to}>
                  <Button>{nextAction.cta}</Button>
                </Link>
              </div>
            </Card>

            <Card className="lg:col-span-7 flex flex-col justify-between">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <p className="text-base font-semibold" style={{ color: 'var(--text)' }}>
                  Removal progress
                </p>
                <p className="text-xs" style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                  {summary.identifiers} identifier(s) · {summary.scans} scan(s) · {summary.exposures} finding(s)
                </p>
              </div>

              {total === 0 ? (
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  No removal requests tracked yet. Run a scan to see your breakdown.
                </p>
              ) : (
                <>
                  <p className="text-sm font-medium mb-2" style={{ color: 'var(--text)' }}>
                    {resolvedCount} of {total} requests resolved
                  </p>
                  <div
                    className="h-3 w-full rounded-full overflow-hidden flex"
                    style={{ background: 'var(--surface-2)' }}
                    role="img"
                    aria-label={`${pctRemoved}% removed, ${pctPending}% pending, ${pctLocked}% not removable`}
                  >
                    {summary.removed > 0 && (
                      <div style={{ width: `${pctRemoved}%`, background: 'var(--success)' }} />
                    )}
                    {summary.pending > 0 && (
                      <div style={{ width: `${pctPending}%`, background: 'var(--warning)' }} />
                    )}
                    {summary.notRemovable > 0 && (
                      <div style={{ width: `${pctLocked}%`, background: 'var(--neutral)' }} />
                    )}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    <span style={{ color: 'var(--success)' }}>Removed: {pctRemoved}%</span>
                    <span style={{ color: 'var(--warning)' }}>Pending: {pctPending}%</span>
                    <span style={{ color: 'var(--neutral)' }}>Not removable: {pctLocked}%</span>
                  </div>
                </>
              )}
            </Card>
          </div>

          {/* Empty state vs Recent requests */}
          {summary.recentRequests.length === 0 ? (
            <Card className="text-center py-10">
              <h2
                className="text-lg font-semibold mb-1"
                style={{ fontFamily: 'var(--font-display)', color: 'var(--text)' }}
              >
                Ready to check your exposure?
              </h2>
              <p className="text-sm mb-5" style={{ color: 'var(--text-muted)' }}>
                Add a phone number or email, scan for exposures, and send erasure requests.
              </p>
              <Link to="/app/identifiers">
                <Button>Add your first identifier</Button>
              </Link>
            </Card>
          ) : (
            <Card>
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="text-base font-semibold" style={{ color: 'var(--text)' }}>
                  Recent removal requests
                </h2>
                <Link
                  to="/app/requests"
                  className="inline-flex items-center gap-1 text-xs font-medium underline min-h-[44px]"
                  style={{ color: 'var(--primary)' }}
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
                      className="p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      style={{ background: 'var(--surface-2)', borderColor: 'var(--line)' }}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="text-xs font-semibold"
                          style={{ fontFamily: 'var(--font-mono)', color: 'var(--primary)' }}
                        >
                          ER-{item.id}
                        </span>
                        <span className="text-sm font-medium" style={{ color: 'var(--text)' }}>
                          {item.source}
                        </span>
                        <span
                          className="text-xs"
                          style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}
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
