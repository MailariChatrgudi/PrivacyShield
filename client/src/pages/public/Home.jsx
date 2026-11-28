// pages/public/Home.jsx – placeholder, full version in Phase 8
import { Link } from 'react-router-dom';
import { APP_NAME } from '../../lib/config.js';

export default function Home() {
  return (
    <section className="min-h-[80vh] flex flex-col items-center justify-center text-center px-6">
      <p
        className="text-xs mb-6 tracking-widest uppercase"
        style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-signal)' }}
      >
        Data Removal · Concept · India
      </p>
      <h1
        className="mb-6 font-bold"
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'clamp(2.6rem, 7vw, 6.5rem)',
          letterSpacing: '-0.02em',
          lineHeight: 1.1,
          color: 'var(--color-text)',
        }}
      >
        Your number<br />belongs to you.
      </h1>
      <p className="max-w-xl mb-10" style={{ color: 'var(--color-muted)' }}>
        Find where your phone number and email are exposed.
        Ask for removal. Track every request.
      </p>
      <div className="flex gap-4 flex-wrap justify-center">
        <Link
          to="/app/register"
          className="px-6 py-3 rounded-full font-medium transition-all duration-200"
          style={{ background: 'var(--color-signal)', color: '#07080C' }}
        >
          Start scan
        </Link>
        <Link
          to="/how-it-works"
          className="px-6 py-3 rounded-full font-medium border transition-all duration-200"
          style={{ borderColor: 'var(--color-line)', color: 'var(--color-text)' }}
        >
          See how it works
        </Link>
      </div>
      <p className="mt-16 text-xs" style={{ color: 'var(--color-muted)', fontFamily: 'var(--font-mono)' }}>
        PHASE 0 · UI SHELL · FULL LANDING PAGE IN PHASE 8
      </p>
    </section>
  );
}
