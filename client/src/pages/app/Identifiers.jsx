// pages/app/Identifiers.jsx
// Manage monitored phone numbers and emails: add, verify via simulated OTP,
// delete, and launch email breach scans.

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Smartphone, Mail, Trash2, Search, ShieldCheck, Plus } from 'lucide-react';
import api from '../../lib/api.js';
import AppLayout from '../../components/layout/AppLayout.jsx';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Badge from '../../components/ui/Badge.jsx';
import OtpModal from '../../components/ui/OtpModal.jsx';

export default function Identifiers() {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [type, setType] = useState('email');
  const [value, setValue] = useState('');
  const [formError, setFormError] = useState('');
  const [adding, setAdding] = useState(false);

  const [scanningId, setScanningId] = useState(null);
  const [scanError, setScanError] = useState('');
  const [otpTarget, setOtpTarget] = useState(null);

  async function loadIdentifiers() {
    setLoadError('');
    try {
      const data = await api.get('/identifiers');
      setItems(data);
    } catch (err) {
      setLoadError(err.message || 'Failed to load identifiers.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadIdentifiers();
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    setFormError('');

    const trimmed = value.trim();
    if (!trimmed) {
      setFormError(`Enter a ${type === 'phone' ? '10-digit Indian phone number' : 'valid email address'}.`);
      return;
    }

    setAdding(true);
    try {
      const created = await api.post('/identifiers', { type, value: trimmed });
      setItems((prev) => [created, ...prev]);
      setValue('');
      if (created.type === 'phone' && !created.isVerified) {
        setOtpTarget(created);
      }
    } catch (err) {
      if (Array.isArray(err.details) && err.details[0]?.message) {
        setFormError(err.details[0].message);
      } else {
        setFormError(err.message || 'Could not add identifier.');
      }
    } finally {
      setAdding(false);
    }
  }

  async function handleDelete(id) {
    try {
      await api.delete(`/identifiers/${id}`);
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setScanError(err.message || 'Could not delete identifier.');
    }
  }

  async function handleScan(item) {
    setScanError('');
    setScanningId(item.id);
    try {
      const scan = await api.post('/scans', { identifierId: item.id });
      navigate(`/app/scans/${scan.id}`);
    } catch (err) {
      setScanError(err.message || 'Scan failed.');
    } finally {
      setScanningId(null);
    }
  }

  return (
    <AppLayout>
      <p
        className="text-xs uppercase tracking-widest mb-2"
        style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-signal)' }}
      >
        Step 2 · Monitor &amp; Verify
      </p>
      <h1
        className="text-3xl font-bold mb-6"
        style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}
      >
        Monitored Identifiers
      </h1>

      {/* Add identifier form */}
      <Card className="mb-8">
        <div className="flex flex-wrap gap-2 mb-5">
          <button
            type="button"
            onClick={() => {
              setType('email');
              setFormError('');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium cursor-pointer transition-colors"
            style={{
              background: type === 'email' ? 'var(--color-signal)' : 'var(--color-bg)',
              color: type === 'email' ? '#07080C' : 'var(--color-muted)',
              border: '1px solid var(--color-line)',
            }}
          >
            <Mail size={15} /> Email address
          </button>
          <button
            type="button"
            onClick={() => {
              setType('phone');
              setFormError('');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium cursor-pointer transition-colors"
            style={{
              background: type === 'phone' ? 'var(--color-signal)' : 'var(--color-bg)',
              color: type === 'phone' ? '#07080C' : 'var(--color-muted)',
              border: '1px solid var(--color-line)',
            }}
          >
            <Smartphone size={15} /> Phone number
          </button>
        </div>

        <form onSubmit={handleAdd} className="flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="flex-1">
            <Input
              id="identifier-value"
              label={type === 'phone' ? 'Indian mobile number (10 digits)' : 'Email address'}
              type={type === 'phone' ? 'tel' : 'email'}
              placeholder={type === 'phone' ? '9000000001' : 'test@example.com'}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              error={formError}
            />
          </div>
          <Button type="submit" disabled={adding}>
            <Plus size={16} />
            {adding ? 'Adding...' : `Add ${type}`}
          </Button>
        </form>

        <p className="mt-3 text-xs" style={{ color: 'var(--color-muted)' }}>
          Stored encrypted (AES-256-GCM) and hashed (HMAC-SHA256). Only masked values are shown below.
          {type === 'email' && ' Note (MVP): Email identifiers are auto-verified for demo breach checks.'}
        </p>
      </Card>

      {scanError && (
        <div
          role="alert"
          className="mb-6 p-4 rounded-xl border text-sm"
          style={{
            borderColor: 'var(--color-alert)',
            background: 'rgba(255 107 107 / 0.08)',
            color: 'var(--color-alert)',
          }}
        >
          {scanError}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="space-y-3" aria-label="Loading identifiers">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-20 rounded-2xl border animate-pulse"
              style={{ background: 'var(--color-bg-raised)', borderColor: 'var(--color-line)' }}
            />
          ))}
        </div>
      )}

      {/* Error state */}
      {!loading && loadError && (
        <Card>
          <p className="text-sm" style={{ color: 'var(--color-alert)' }}>{loadError}</p>
        </Card>
      )}

      {/* Empty state */}
      {!loading && !loadError && items.length === 0 && (
        <Card className="text-center py-10">
          <p className="text-base font-medium mb-1" style={{ color: 'var(--color-text)' }}>
            No identifiers added yet
          </p>
          <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
            Add an email address or fictional demo phone number above to begin.
          </p>
        </Card>
      )}

      {/* Masked identifiers list */}
      {!loading && !loadError && items.length > 0 && (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div
                  className="p-2.5 rounded-xl border"
                  style={{ background: 'var(--color-bg)', borderColor: 'var(--color-line)' }}
                >
                  {item.type === 'phone' ? (
                    <Smartphone size={18} color="var(--color-signal-2)" />
                  ) : (
                    <Mail size={18} color="var(--color-signal)" />
                  )}
                </div>
                <div>
                  <p
                    className="font-medium text-base"
                    style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text)' }}
                  >
                    {item.maskedValue}
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <Badge variant={item.isVerified ? 'verified' : 'unverified'}>
                      {item.isVerified ? 'Verified' : 'Needs OTP'}
                    </Badge>
                    <span className="text-xs uppercase" style={{ color: 'var(--color-muted)', fontFamily: 'var(--font-mono)' }}>
                      {item.type}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {!item.isVerified && item.type === 'phone' && (
                  <Button variant="ghost" onClick={() => setOtpTarget(item)}>
                    <ShieldCheck size={15} /> Verify OTP
                  </Button>
                )}

                {item.isVerified && (
                  <Button
                    disabled={scanningId === item.id}
                    onClick={() => handleScan(item)}
                  >
                    <Search size={15} />
                    {scanningId === item.id
                      ? 'Scanning...'
                      : item.type === 'phone'
                        ? 'Scan phone'
                        : 'Scan email'}
                  </Button>
                )}

                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  aria-label={`Delete ${item.maskedValue}`}
                  className="p-2.5 rounded-full border cursor-pointer hover:text-[var(--color-alert)]"
                  style={{ borderColor: 'var(--color-line)', color: 'var(--color-muted)' }}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <OtpModal
        open={Boolean(otpTarget)}
        identifier={otpTarget}
        onClose={() => setOtpTarget(null)}
        onVerified={loadIdentifiers}
      />
    </AppLayout>
  );
}
