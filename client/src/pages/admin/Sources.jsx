// pages/admin/Sources.jsx
// Lean admin source manager: edit contact email and toggle active/inactive.

import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import api from '../../lib/api.js';
import AppLayout from '../../components/layout/AppLayout.jsx';
import Card from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';

export default function AdminSources() {
  const [sources, setSources] = useState([]);
  const [emails, setEmails] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState(null);
  const [notice, setNotice] = useState('');

  async function loadSources() {
    setError('');
    try {
      const data = await api.get('/admin/sources');
      setSources(data);
      const map = {};
      for (const s of data) map[s.id] = s.contactEmail || '';
      setEmails(map);
    } catch (err) {
      setError(err.message || 'Could not load sources.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSources();
  }, []);

  async function handleSaveEmail(source) {
    setNotice('');
    setError('');
    setSavingId(source.id);
    try {
      const raw = (emails[source.id] || '').trim();
      const updated = await api.put(`/admin/sources/${source.id}`, {
        contactEmail: raw || null,
      });
      setSources((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setNotice(`Updated contact email for ${updated.name}.`);
    } catch (err) {
      setError(err.details?.[0]?.message || err.message || 'Could not update source.');
    } finally {
      setSavingId(null);
    }
  }

  async function handleToggleActive(source) {
    setNotice('');
    setError('');
    try {
      const updated = await api.patch(`/admin/sources/${source.id}/active`, {
        isActive: !source.isActive,
      });
      setSources((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setNotice(`${updated.name} is now ${updated.isActive ? 'active' : 'inactive'}.`);
    } catch (err) {
      setError(err.message || 'Could not update source status.');
    }
  }

  return (
    <AppLayout>
      <p
        className="text-xs uppercase tracking-widest mb-2"
        style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-signal)' }}
      >
        Admin · Sources
      </p>
      <h1
        className="text-3xl font-bold mb-6"
        style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}
      >
        Manage Sources
      </h1>

      {notice && (
        <div
          className="mb-4 p-3 rounded-xl border text-sm"
          style={{
            borderColor: 'var(--color-signal)',
            background: 'rgba(124 245 200 / 0.08)',
            color: 'var(--color-signal)',
          }}
        >
          {notice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 p-3 rounded-xl border text-sm"
          style={{
            borderColor: 'var(--color-alert)',
            background: 'rgba(255 107 107 / 0.08)',
            color: 'var(--color-alert)',
          }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-20 rounded-2xl border animate-pulse"
              style={{ background: 'var(--color-bg-raised)', borderColor: 'var(--color-line)' }}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {sources.map((src) => (
            <Card key={src.id} className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-semibold" style={{ color: 'var(--color-text)' }}>
                    {src.name}
                  </span>
                  <span
                    className="text-[11px] uppercase px-2 py-0.5 rounded border"
                    style={{
                      borderColor: 'var(--color-line)',
                      color: 'var(--color-muted)',
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    {src.type}
                  </span>
                  <Badge variant={src.isActive ? 'verified' : 'locked'}>
                    {src.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <p className="text-xs" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-muted)' }}>
                  slug: {src.slug}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <input
                  type="email"
                  aria-label={`Contact email for ${src.name}`}
                  placeholder="No contact email"
                  value={emails[src.id] ?? ''}
                  onChange={(e) => setEmails((prev) => ({ ...prev, [src.id]: e.target.value }))}
                  className="px-3 py-2 rounded-xl border text-sm min-w-[240px]"
                  style={{
                    background: 'var(--color-bg)',
                    borderColor: 'var(--color-line)',
                    color: 'var(--color-text)',
                  }}
                />
                <Button
                  disabled={savingId === src.id}
                  onClick={() => handleSaveEmail(src)}
                >
                  <Save size={14} />
                  {savingId === src.id ? 'Saving...' : 'Save email'}
                </Button>
                <Button variant="ghost" onClick={() => handleToggleActive(src)}>
                  {src.isActive ? 'Deactivate' : 'Activate'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
