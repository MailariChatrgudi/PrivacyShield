// pages/public/About.jsx
// Project overview, team placeholders, architecture summary, stack, and future scope.

import { useEffect } from 'react';
import SpotlightCard from '../../components/ui/SpotlightCard.jsx';

export default function About() {
  useEffect(() => {
    document.title = 'About – ExposureGuard';
  }, []);

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-20">
      <div className="max-w-3xl mb-12">
        <p
          className="text-xs uppercase mb-3"
          style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.1em', color: 'var(--color-signal)' }}
        >
          VTU 5th Semester Mini Project
        </p>
        <h1
          className="text-4xl sm:text-6xl font-bold mb-5"
          style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.02em', color: 'var(--color-text)' }}
        >
          About ExposureGuard
        </h1>
        <p className="text-base sm:text-lg" style={{ color: 'var(--color-muted)' }}>
          Built as a transparent, security-first academic prototype demonstrating how Indians can discover personal data exposure and track erasure requests.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10">
        <SpotlightCard>
          <h2 className="text-lg font-semibold mb-3" style={{ color: 'var(--color-text)' }}>
            Team &amp; Academic Details
          </h2>
          <ul className="space-y-2 text-sm" style={{ color: 'var(--color-muted)' }}>
            <li><strong style={{ color: 'var(--color-text)' }}>Team:</strong> [TEAM NAMES]</li>
            <li><strong style={{ color: 'var(--color-text)' }}>USNs:</strong> [USNs]</li>
            <li><strong style={{ color: 'var(--color-text)' }}>Project Guide:</strong> [GUIDE]</li>
            <li><strong style={{ color: 'var(--color-text)' }}>Institution:</strong> [COLLEGE] · [YEAR]</li>
          </ul>
        </SpotlightCard>

        <SpotlightCard>
          <h2 className="text-lg font-semibold mb-3" style={{ color: 'var(--color-text)' }}>
            Technology Stack
          </h2>
          <ul className="space-y-2 text-sm" style={{ color: 'var(--color-muted)' }}>
            <li><strong style={{ color: 'var(--color-text)' }}>Frontend:</strong> React 18, Vite, Tailwind CSS v4, Motion, GSAP, Lenis, Three.js / R3F</li>
            <li><strong style={{ color: 'var(--color-text)' }}>Backend:</strong> Node.js, Express, JWT, bcrypt, Axios, Cheerio, Nodemailer (Ethereal)</li>
            <li><strong style={{ color: 'var(--color-text)' }}>Database:</strong> MySQL (raw parameterised SQL via mysql2, 3NF schema)</li>
            <li><strong style={{ color: 'var(--color-text)' }}>External / Mock:</strong> XposedOrNot API + dedicated mock-sources service (:5001)</li>
          </ul>
        </SpotlightCard>
      </div>

      <SpotlightCard>
        <h2 className="text-lg font-semibold mb-2" style={{ color: 'var(--color-text)' }}>
          Future Scope
        </h2>
        <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
          Real SMS OTP gateway integration, scheduled periodic re-scans with alerts, additional vetted data-broker sources after legal review, and full email ownership verification.
        </p>
      </SpotlightCard>
    </div>
  );
}
