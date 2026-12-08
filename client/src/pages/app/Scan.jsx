// pages/app/Scan.jsx
// Displays scan results (/app/scans/:id), polls while running, and lets the user
// select findings and authorise erasure-request emails.

import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, AlertTriangle, Loader2, Send } from 'lucide-react';
import api from '../../lib/api.js';
import AppLayout from '../../components/layout/AppLayout.jsx';
import Card from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';

function groupBySource(findings) {
  const groups = {};
  for (const f of findings) {
    if (!groups[f.source]) {
      groups[f.source] = { source: f.source, type: f.type, items: [] };
    }
    groups[f.source].items.push(f);
  }
  return Object.values(groups);
}

const REQUEST_BADGE = {
  pending: { variant: 'unverified', label: 'Request pending' },
  removed: { variant: 'verified', label: 'Removed' },
  not_removable: { variant: 'locked', label: 'Not removable' },
};

export default function Scan() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [scan, setScan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedIds, setSelectedIds] = useState([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    let active = true;
    let timerId = null;

    async function fetchScan() {
      try {
        const data = await api.get(`/scans/${id}`);
        if (!active) return;
        setScan(data);
        setLoading(false);

        if (data.status === 'running') {
          timerId = setTimeout(fetchScan, 1000);
        }
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Could not load scan results.');
        setLoading(false);
      }
    }

    setLoading(true);
    setError('');
    setSelectedIds([]);
    fetchScan();

    return () => {
      active = false;
      if (timerId) clearTimeout(timerId);
    };
  }, [id]);

  function toggleFinding(findingId) {
    setSelectedIds((prev) =>
      prev.includes(findingId) ? prev.filter((x) => x !== findingId) : [...prev, findingId]
    );
  }

  function selectAllRemovable() {
    if (!scan) return;
    const eligible = scan.findings
      .filter((f) => f.removable && !f.requestId)
      .map((f) => f.id);
    setSelectedIds(eligible);
  }

  async function handleAuthorise() {
    if (selectedIds.length === 0) return;
    setSubmitError('');
    setSubmitting(true);
    try {
      await api.post('/removal-requests', { findingIds: selectedIds });
      setConfirmOpen(false);
      navigate('/app/requests');
    } catch (err) {
      setSubmitError(err.message || 'Could not create removal requests.');
    } finally {
      setSubmitting(false);
    }
  }

  const groups = scan ? groupBySource(scan.findings) : [];
  const selectableRemovableCount = scan
    ? scan.findings.filter((f) => f.removable && !f.requestId).length
    : 0;
  const selectedRemovableCount = scan
    ? scan.findings.filter((f) => selectedIds.includes(f.id) && f.removable).length
    : 0;

  return (
    <AppLayout>
      <Link
        to="/app/identifiers"
        className="inline-flex items-center gap-1.5 text-sm mb-6 hover:underline"
        style={{ color: 'var(--color-signal-2)' }}
      >
        <ArrowLeft size={15} /> Back to Identifiers
      </Link>

      {/* Loading skeleton */}
      {loading && (
        <div className="space-y-4" aria-label="Loading scan results">
          <div
            className="h-24 rounded-2xl border animate-pulse"
            style={{ background: 'var(--color-bg-raised)', borderColor: 'var(--color-line)' }}
          />
          <div
            className="h-20 rounded-2xl border animate-pulse"
            style={{ background: 'var(--color-bg-raised)', borderColor: 'var(--color-line)' }}
          />
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <Card>
          <p className="text-sm" style={{ color: 'var(--color-alert)' }}>{error}</p>
        </Card>
      )}

      {/* Loaded scan */}
      {!loading && !error && scan && (
        <div className="pb-24">
          <Card className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p
                className="text-xs uppercase tracking-widest mb-1"
                style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-signal)' }}
              >
                Scan #{scan.id} · {scan.identifierType}
              </p>
              <h1
                className="text-2xl font-bold"
                style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text)' }}
              >
                {scan.maskedIdentifier}
              </h1>
              <p className="text-xs mt-1" style={{ color: 'var(--color-muted)' }}>
                Started {new Date(scan.startedAt).toLocaleString()}
              </p>
            </div>
            <Badge
              variant={
                scan.status === 'running'
                  ? 'unverified'
                  : scan.findings.length > 0
                    ? 'exposed'
                    : 'verified'
              }
            >
              {scan.findings.length} finding(s) · {scan.status}
            </Badge>
          </Card>

          {/* Quick select bar */}
          {selectableRemovableCount > 0 && (
            <div className="flex items-center justify-between gap-4 mb-4">
              <p className="text-xs" style={{ color: 'var(--color-muted)' }}>
                Select findings below to send erasure-request emails.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={selectAllRemovable}
                  className="text-xs underline cursor-pointer"
                  style={{ color: 'var(--color-signal)' }}
                >
                  Select all removable ({selectableRemovableCount})
                </button>
                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="text-xs underline cursor-pointer"
                    style={{ color: 'var(--color-muted)' }}
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Live running progress */}
          {scan.status === 'running' && (
            <Card className="mb-6">
              <div className="flex items-center gap-3 mb-3">
                <Loader2 size={18} className="animate-spin" color="var(--color-signal)" />
                <p className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>
                  Scanning sources in parallel...
                </p>
              </div>
            </Card>
          )}

          {/* Partial scan warning banner */}
          {scan.status === 'partial' && (
            <div
              role="status"
              className="mb-6 p-4 rounded-xl border flex items-start gap-3 text-sm"
              style={{
                borderColor: 'var(--color-warn)',
                background: 'rgba(255 200 87 / 0.08)',
                color: 'var(--color-warn)',
              }}
            >
              <AlertTriangle size={18} className="mt-0.5 shrink-0" />
              <div>
                <p className="font-medium">Partial scan completed</p>
                <p className="text-xs mt-1" style={{ color: 'var(--color-text)' }}>
                  {scan.errorMessage || 'Some sources did not respond in time.'}
                </p>
              </div>
            </div>
          )}

          {/* Failed scan banner */}
          {scan.status === 'failed' && (
            <div
              role="alert"
              className="mb-6 p-4 rounded-xl border flex items-start gap-3 text-sm"
              style={{
                borderColor: 'var(--color-alert)',
                background: 'rgba(255 107 107 / 0.08)',
                color: 'var(--color-alert)',
              }}
            >
              <AlertTriangle size={18} className="mt-0.5 shrink-0" />
              <div>
                <p className="font-medium">Scan failed</p>
                <p className="text-xs mt-1" style={{ color: 'var(--color-text)' }}>
                  {scan.errorMessage || 'Sources did not respond. Please try again.'}
                </p>
              </div>
            </div>
          )}

          {/* Empty state */}
          {scan.status !== 'running' && scan.status !== 'failed' && scan.findings.length === 0 && (
            <Card className="text-center py-12">
              <div className="flex justify-center mb-3">
                <ShieldCheck size={36} color="var(--color-ok)" />
              </div>
              <h2
                className="text-lg font-semibold mb-1"
                style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}
              >
                No exposures found
              </h2>
              <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
                This {scan.identifierType} did not appear in any checked source.
              </p>
            </Card>
          )}

          {/* Findings grouped by source */}
          {groups.length > 0 && (
            <div className="space-y-4">
              {groups.map((group) => (
                <Card key={group.source}>
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-semibold" style={{ color: 'var(--color-text)' }}>
                        {group.source}
                      </h2>
                      <span
                        className="text-[11px] uppercase px-2 py-0.5 rounded border"
                        style={{
                          borderColor: 'var(--color-line)',
                          color: 'var(--color-muted)',
                          fontFamily: 'var(--font-mono)',
                        }}
                      >
                        {group.type}
                      </span>
                    </div>
                    <span className="text-xs" style={{ color: 'var(--color-muted)', fontFamily: 'var(--font-mono)' }}>
                      {group.items.length} hit(s)
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {group.items.map((finding) => {
                      const alreadyRequested = Boolean(finding.requestId);
                      const reqBadge = REQUEST_BADGE[finding.requestStatus] || REQUEST_BADGE.pending;
                      const isChecked = selectedIds.includes(finding.id);

                      return (
                        <label
                          key={finding.id}
                          htmlFor={alreadyRequested ? undefined : `finding-${finding.id}`}
                          className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            alreadyRequested ? '' : 'cursor-pointer'
                          }`}
                          style={{
                            background: 'var(--color-bg)',
                            borderColor: isChecked ? 'var(--color-signal)' : 'var(--color-line)',
                          }}
                        >
                          <div className="flex items-center gap-3">
                            {!alreadyRequested && (
                              <input
                                id={`finding-${finding.id}`}
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleFinding(finding.id)}
                                className="h-4 w-4 accent-[var(--color-signal)] cursor-pointer"
                              />
                            )}
                            <div>
                              <p className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>
                                {finding.title}
                              </p>
                              <p
                                className="text-xs mt-0.5"
                                style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-muted)' }}
                              >
                                {finding.maskedSnippet}
                              </p>
                            </div>
                          </div>

                          <div>
                            {alreadyRequested ? (
                              <Badge variant={reqBadge.variant}>{reqBadge.label}</Badge>
                            ) : finding.removable ? (
                              <Badge variant="removable">Removable</Badge>
                            ) : (
                              <Badge variant="locked">Not removable (no contact)</Badge>
                            )}
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* Sticky authorise bar */}
          {selectedIds.length > 0 && (
            <div
              className="fixed bottom-4 left-4 right-4 md:left-72 z-40 max-w-4xl mx-auto p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xl"
              style={{
                background: 'var(--color-bg-raised)',
                borderColor: 'var(--color-signal)',
              }}
            >
              <p className="text-sm" style={{ color: 'var(--color-text)' }}>
                <strong>{selectedIds.length}</strong> finding(s) selected ({selectedRemovableCount} with removal email)
              </p>
              <Button onClick={() => setConfirmOpen(true)}>
                <Send size={15} />
                Authorise removal ({selectedIds.length})
              </Button>
            </div>
          )}

          {/* Confirm removal modal */}
          <Modal
            open={confirmOpen}
            onClose={() => !submitting && setConfirmOpen(false)}
            title="Confirm removal request"
          >
            <p className="text-sm mb-4" style={{ color: 'var(--color-muted)' }}>
              This will email <strong style={{ color: 'var(--color-text)' }}>{selectedRemovableCount}</strong>{' '}
              organisation(s) on your behalf with a formal erasure request.
              {selectedIds.length > selectedRemovableCount &&
                ` (${selectedIds.length - selectedRemovableCount} selected source without a contact email will be recorded as Not removable.)`}
            </p>
            <p className="text-xs mb-5" style={{ color: 'var(--color-muted)' }}>
              ExposureGuard sends and tracks requests — it cannot delete data held by third-party organisations directly.
            </p>

            {submitError && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl border text-xs"
                style={{
                  borderColor: 'var(--color-alert)',
                  color: 'var(--color-alert)',
                  background: 'rgba(255 107 107 / 0.08)',
                }}
              >
                {submitError}
              </div>
            )}

            <div className="flex justify-end gap-3">
              <Button variant="ghost" disabled={submitting} onClick={() => setConfirmOpen(false)}>
                Cancel
              </Button>
              <Button disabled={submitting} onClick={handleAuthorise}>
                {submitting ? 'Sending requests...' : 'Confirm & Send'}
              </Button>
            </div>
          </Modal>
        </div>
      )}
    </AppLayout>
  );
}
