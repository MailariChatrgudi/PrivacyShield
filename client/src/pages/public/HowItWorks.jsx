// pages/public/HowItWorks.jsx
// Signature visual: sequence diagram SVG + expanded 4-step walkthrough + FAQ.

import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import SpotlightCard from '../../components/ui/SpotlightCard.jsx';
import FaqAccordion from '../../components/ui/FaqAccordion.jsx';

const FLOW_STEPS = [
  {
    num: '01',
    title: 'Register & accept consent',
    desc: 'Create an account (bcrypt password + JWT). Review and accept our plain-English privacy statement before scanning is unlocked.',
  },
  {
    num: '02',
    title: 'Verify identifier',
    desc: 'Add a phone number and verify ownership using a simulated 6-digit OTP (hashed, 5-minute TTL, max 5 tries), or add an email.',
  },
  {
    num: '03',
    title: 'Run parallel scan',
    desc: 'Phones scan all active mock listing websites in parallel using Axios + Cheerio; emails check XposedOrNot with a 24-hour MySQL cache.',
  },
  {
    num: '04',
    title: 'Authorise & track',
    desc: 'Tick findings and confirm removal. Erasure-request emails (Ref ER-{id}) are sent via Nodemailer (Ethereal in dev) and tracked by status.',
  },
];

const HOW_FAQ = [
  {
    q: 'Why does a phone scan take under 200ms locally?',
    a: 'All mock listing sites are queried concurrently with Promise.allSettled instead of one after another, with a 5-second timeout per site.',
  },
  {
    q: 'What if one website is down during a scan?',
    a: 'Healthy sites still return their findings and the scan is recorded as "partial", naming the source that failed.',
  },
];

export default function HowItWorks() {
  useEffect(() => {
    document.title = 'How It Works – ExposureGuard';
  }, []);

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-20">
      <div className="max-w-3xl mb-14">
        <p
          className="text-xs uppercase mb-3"
          style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.1em', color: 'var(--color-signal)' }}
        >
          End-to-End Flow
        </p>
        <h1
          className="text-4xl sm:text-6xl font-bold mb-5"
          style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.02em', color: 'var(--color-text)' }}
        >
          How ExposureGuard works under the hood.
        </h1>
      </div>

      {/* Sequence diagram SVG */}
      <div
        className="p-6 rounded-[28px] border mb-12 overflow-x-auto"
        style={{ background: 'var(--color-bg-raised)', borderColor: 'var(--color-line)' }}
      >
        <svg viewBox="0 0 860 150" className="w-full min-w-[640px]" role="img" aria-label="Sequence from registration to removal tracking">
          {[
            { x: 20, title: '1. Auth + Consent', sub: 'JWT + DB row' },
            { x: 190, title: '2. Verify OTP', sub: '6-digit hash' },
            { x: 360, title: '3. Parallel Scan', sub: 'Cheerio / XON' },
            { x: 530, title: '4. Authorise', sub: 'Ref ER-{id} mail' },
            { x: 700, title: '5. Track Status', sub: 'Admin updates' },
          ].map((box, i, arr) => (
            <g key={box.title}>
              <rect x={box.x} y="38" width="145" height="72" rx="12" fill="#07080C" stroke="rgba(124,245,200,0.4)" />
              <text x={box.x + 72} y="70" textAnchor="middle" fill="#E9EDF5" fontSize="12" fontWeight="600">{box.title}</text>
              <text x={box.x + 72} y="90" textAnchor="middle" fill="#8B94A7" fontSize="11">{box.sub}</text>
              {i < arr.length - 1 && (
                <line x1={box.x + 145} y1="74" x2={box.x + 170} y2="74" stroke="#5CC8FF" strokeWidth="2" />
              )}
            </g>
          ))}
        </svg>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-14">
        {FLOW_STEPS.map((step) => (
          <SpotlightCard key={step.num}>
            <span className="text-xs font-bold" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-signal)' }}>
              STEP {step.num}
            </span>
            <h2 className="text-xl font-semibold mt-2 mb-2" style={{ color: 'var(--color-text)' }}>
              {step.title}
            </h2>
            <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
              {step.desc}
            </p>
          </SpotlightCard>
        ))}
      </div>

      <div className="max-w-3xl">
        <h2 className="text-2xl font-bold mb-5" style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}>
          Technical FAQ
        </h2>
        <FaqAccordion items={HOW_FAQ} />
        <div className="mt-10">
          <Link
            to="/app/register"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold"
            style={{ background: 'var(--color-signal)', color: '#07080C' }}
          >
            Start your scan <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
}
