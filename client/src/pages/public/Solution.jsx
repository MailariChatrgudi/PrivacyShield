// pages/public/Solution.jsx
// Signature visual: 3-stage horizontal timeline (Discover -> Consent -> Request & Track) + demo card.

import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShieldCheck, Send, ArrowRight } from 'lucide-react';
import { Reveal } from '../../components/motion/MotionPrimitives.jsx';
import SpotlightCard from '../../components/ui/SpotlightCard.jsx';
import Stat from '../../components/ui/Stat.jsx';

const STAGES = [
  {
    step: '01',
    icon: Search,
    title: 'Discover',
    desc: 'Verify your phone via OTP and check emails against XposedOrNot + our controlled mock listing websites. Results are always shown masked.',
  },
  {
    step: '02',
    icon: ShieldCheck,
    title: 'Consent',
    desc: 'Nothing runs silently. Explicit, versioned privacy consent is checked on the server before any identifier is stored or scanned.',
  },
  {
    step: '03',
    icon: Send,
    title: 'Request & Track',
    desc: 'Pick the findings you want removed. ExposureGuard sends Ref ER-{id} erasure emails and tracks Pending, Removed, and Not removable.',
  },
];

export default function Solution() {
  useEffect(() => {
    document.title = 'The Solution – ExposureGuard';
  }, []);

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-20">
      <div className="max-w-3xl mb-14">
        <p
          className="text-xs uppercase mb-3"
          style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.1em', color: 'var(--color-signal)' }}
        >
          The Solution
        </p>
        <h1
          className="text-4xl sm:text-6xl font-bold mb-5"
          style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.02em', color: 'var(--color-text)' }}
        >
          One calm workflow from discovery to removal tracking.
        </h1>
        <p className="text-base sm:text-lg" style={{ color: 'var(--color-muted)' }}>
          ExposureGuard brings breach checks, controlled directory scans, consent enforcement,
          and erasure-request tracking into one transparent dashboard.
        </p>
      </div>

      {/* Horizontal 3-stage timeline */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-14">
        {STAGES.map((st, idx) => {
          const Icon = st.icon;
          return (
            <Reveal key={st.step} delay={idx * 0.08}>
              <SpotlightCard className="h-full">
                <div className="flex items-center justify-between mb-5">
                  <span className="text-xs font-bold" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-signal)' }}>
                    STAGE {st.step}
                  </span>
                  <Icon size={20} color="var(--color-signal-2)" aria-hidden="true" />
                </div>
                <h2 className="text-xl font-semibold mb-2" style={{ color: 'var(--color-text)' }}>
                  {st.title}
                </h2>
                <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
                  {st.desc}
                </p>
              </SpotlightCard>
            </Reveal>
          );
        })}
      </div>

      {/* Demo dashboard card */}
      <div
        className="p-6 sm:p-8 rounded-[28px] border mb-10"
        style={{ background: 'var(--color-bg-raised)', borderColor: 'var(--color-line)' }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <p className="text-xs uppercase" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-signal-2)' }}>
            Sample dashboard card · Demo illustration
          </p>
          <Link to="/app/register" className="inline-flex items-center gap-1.5 text-sm underline" style={{ color: 'var(--color-signal)' }}>
            Try it now <ArrowRight size={14} />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Stat label="Tracked" value={6} padTwo />
          <Stat label="Removed" value={3} color="var(--color-ok)" padTwo />
          <Stat label="Pending" value={2} color="var(--color-warn)" padTwo />
          <Stat label="Not removable" value={1} color="var(--color-muted)" padTwo />
        </div>
      </div>
    </div>
  );
}
