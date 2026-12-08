// pages/public/Privacy.jsx
// Plain-English data-handling table, consent overview, and honest scope limits.

import { useEffect } from 'react';
import SpotlightCard from '../../components/ui/SpotlightCard.jsx';

const DATA_TABLE = [
  {
    item: 'Account password',
    how: 'bcrypt one-way hash (cost 10)',
    why: 'Verify login without ever storing your plaintext password',
  },
  {
    item: 'Phone / Email fingerprint',
    how: 'HMAC-SHA256 with server pepper',
    why: 'Detect duplicate identifiers and look up breach cache without exposing raw values',
  },
  {
    item: 'Reversible identifier copy',
    how: 'AES-256-GCM (random IV + auth tag)',
    why: 'Decrypt briefly in memory only during a scan or when building an erasure email',
  },
  {
    item: 'Display value',
    how: 'Masked string (+91 XXXXX XX001 / a***@domain)',
    why: 'Ensure raw identifiers are never returned in API responses or logs',
  },
  {
    item: 'Consent record',
    how: 'Version + full statement + timestamp',
    why: 'Enforce explicit user agreement on the server before any scan runs',
  },
];

export default function Privacy() {
  useEffect(() => {
    document.title = 'Privacy & Data Handling – ExposureGuard';
  }, []);

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-20">
      <div className="max-w-3xl mb-12">
        <p
          className="text-xs uppercase mb-3"
          style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.1em', color: 'var(--color-signal)' }}
        >
          Privacy &amp; Data Handling
        </p>
        <h1
          className="text-4xl sm:text-6xl font-bold mb-5"
          style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.02em', color: 'var(--color-text)' }}
        >
          What we store, how we lock it, and why.
        </h1>
        <p className="text-base sm:text-lg" style={{ color: 'var(--color-muted)' }}>
          ExposureGuard is an academic mini project designed around data minimisation and explicit user consent principles.
        </p>
      </div>

      {/* Data handling table */}
      <div
        className="rounded-2xl border overflow-x-auto mb-12"
        style={{ background: 'var(--color-bg-raised)', borderColor: 'var(--color-line)' }}
      >
        <table className="w-full text-left text-sm min-w-[600px]">
          <thead className="border-b" style={{ borderColor: 'var(--color-line)' }}>
            <tr>
              <th className="p-4 font-semibold" style={{ color: 'var(--color-text)' }}>Data</th>
              <th className="p-4 font-semibold" style={{ color: 'var(--color-signal)' }}>How it is protected</th>
              <th className="p-4 font-semibold" style={{ color: 'var(--color-text)' }}>Why we store it</th>
            </tr>
          </thead>
          <tbody>
            {DATA_TABLE.map((row) => (
              <tr key={row.item} className="border-b last:border-b-0" style={{ borderColor: 'var(--color-line)' }}>
                <td className="p-4 font-medium" style={{ color: 'var(--color-text)' }}>{row.item}</td>
                <td className="p-4 text-xs" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-signal-2)' }}>{row.how}</td>
                <td className="p-4" style={{ color: 'var(--color-muted)' }}>{row.why}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <SpotlightCard>
          <h2 className="text-lg font-semibold mb-2" style={{ color: 'var(--color-text)' }}>
            Important honest limitations
          </h2>
          <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
            ExposureGuard follows principles of consent and right-to-erasure requests, but is an academic prototype and does not claim formal legal compliance or automated third-party data deletion.
          </p>
        </SpotlightCard>
        <SpotlightCard>
          <h2 className="text-lg font-semibold mb-2" style={{ color: 'var(--color-text)' }}>
            Email auto-verification (MVP note)
          </h2>
          <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
            In this academic MVP, phone numbers require simulated 6-digit OTP verification while email addresses are auto-verified on add so XposedOrNot scans can be tested directly.
          </p>
        </SpotlightCard>
      </div>
    </div>
  );
}
