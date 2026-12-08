// components/ui/Stat.jsx
// Animated counter stat card respecting prefers-reduced-motion.

import { useEffect, useState } from 'react';
import Card from './Card.jsx';

export default function Stat({
  label,
  value = 0,
  color = 'var(--color-text)',
  icon: Icon,
  padTwo = false,
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const target = Number(value) || 0;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reduced || target === 0) {
      setDisplay(target);
      return;
    }

    let rafId = null;
    const duration = 500;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * target));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    }

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [value]);

  const formatted = padTwo ? String(display).padStart(2, '0') : String(display);

  return (
    <Card>
      <div className="flex items-center justify-between gap-2 mb-3">
        <span
          className="text-xs uppercase tracking-widest"
          style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-muted)' }}
        >
          {label}
        </span>
        {Icon && <Icon size={16} color={color} aria-hidden="true" />}
      </div>
      <p
        className="text-3xl sm:text-4xl font-bold"
        style={{ fontFamily: 'var(--font-display)', color }}
      >
        {formatted}
      </p>
    </Card>
  );
}
