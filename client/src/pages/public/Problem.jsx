// pages/public/Problem.jsx
// Signature visual: scroll/interactive "17 websites spread" SVG diagram.

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Reveal } from '../../components/motion/MotionPrimitives.jsx';
import SpotlightCard from '../../components/ui/SpotlightCard.jsx';

const NODES_17 = Array.from({ length: 17 }, (_, i) => {
  const angle = (i / 17) * Math.PI * 2 - Math.PI / 2;
  const radius = i % 2 === 0 ? 155 : 120;
  return {
    id: i + 1,
    x: Math.round(210 + Math.cos(angle) * radius),
    y: Math.round(190 + Math.sin(angle) * radius),
  };
});

export default function Problem() {
  const [visibleCount, setVisibleCount] = useState(17);

  useEffect(() => {
    document.title = 'The Problem – ExposureGuard';
  }, []);

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-20">
      <div className="max-w-3xl mb-14">
        <p
          className="text-xs uppercase mb-3"
          style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.1em', color: 'var(--color-alert)' }}
        >
          The Problem · Illustration
        </p>
        <h1
          className="text-4xl sm:text-6xl font-bold mb-5"
          style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.02em', color: 'var(--color-text)' }}
        >
          One number. Seventeen places you never checked.
        </h1>
        <p className="text-base sm:text-lg" style={{ color: 'var(--color-muted)' }}>
          Once a phone number or email appears in public directories, lead portals, or data breaches,
          it spreads across dozens of sites — and there is no single place to see where it lives or request removal.
        </p>
      </div>

      {/* Signature visual: 17-node spread illustration */}
      <div
        className="p-6 sm:p-8 rounded-[28px] border mb-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
        style={{ background: 'var(--color-bg-raised)', borderColor: 'var(--color-line)' }}
      >
        <div className="lg:col-span-7 flex justify-center">
          <svg viewBox="0 0 420 380" className="w-full max-w-[420px]" role="img" aria-label="Illustration of one phone number spreading to 17 websites">
            {NODES_17.slice(0, visibleCount).map((n) => (
              <g key={n.id}>
                <line
                  x1="210"
                  y1="190"
                  x2={n.x}
                  y2={n.y}
                  stroke="#FF6B6B"
                  strokeOpacity="0.35"
                  strokeWidth="1.5"
                />
                <circle cx={n.x} cy={n.y} r="13" fill="#0D1017" stroke="#FF6B6B" strokeWidth="1.5" />
                <text x={n.x} y={n.y + 4} textAnchor="middle" fill="#E9EDF5" fontSize="10" fontFamily="monospace">
                  {String(n.id).padStart(2, '0')}
                </text>
              </g>
            ))}

            <circle cx="210" cy="190" r="30" fill="#07080C" stroke="#7CF5C8" strokeWidth="2" />
            <text x="210" y="194" textAnchor="middle" fill="#7CF5C8" fontSize="10" fontFamily="monospace">
              PHONE
            </text>
          </svg>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <p className="text-xs uppercase" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-muted)' }}>
            Interactive spread simulator (illustration)
          </p>
          <p className="text-2xl font-bold" style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}>
            {visibleCount} connected website(s)
          </p>
          <input
            type="range"
            min="1"
            max="17"
            value={visibleCount}
            onChange={(e) => setVisibleCount(Number(e.target.value))}
            aria-label="Number of connected sites in illustration"
            className="w-full accent-[var(--color-alert)] cursor-pointer"
          />
          <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
            Slide to see how a single shared contact moves from 1 listing to 17 separate organisations — each requiring its own erasure request.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
        {[
          {
            title: 'Public directories & lead forms',
            desc: 'Directories, classifieds, and loan/job portals often leave contact numbers indexed publicly.',
          },
          {
            title: 'Data breaches',
            desc: 'When third-party services suffer breaches, user email addresses circulate in breach compilations.',
          },
          {
            title: 'No single removal window',
            desc: 'Contacting 10+ organisations one by one and tracking replies manually is slow and frustrating.',
          },
        ].map((card, i) => (
          <Reveal key={card.title} delay={i * 0.06}>
            <SpotlightCard className="h-full">
              <h2 className="text-lg font-semibold mb-2" style={{ color: 'var(--color-text)' }}>
                {card.title}
              </h2>
              <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
                {card.desc}
              </p>
            </SpotlightCard>
          </Reveal>
        ))}
      </div>

      <Link
        to="/solution"
        className="inline-flex items-center gap-2 text-sm font-medium underline"
        style={{ color: 'var(--color-signal)' }}
      >
        See how ExposureGuard addresses this <ArrowRight size={15} />
      </Link>
    </div>
  );
}
