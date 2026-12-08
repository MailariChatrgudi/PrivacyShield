// components/ui/SpotlightCard.jsx
// Glass-border card with subtle cursor spotlight hover glow (desktop only, transform/opacity friendly).

import { useState } from 'react';

export default function SpotlightCard({ children, className = '', accent = 'rgba(124, 245, 200, 0.12)' }) {
  const [pos, setPos] = useState({ x: 50, y: 50, active: false });

  function handleMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    setPos({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      active: true,
    });
  }

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={() => setPos((p) => ({ ...p, active: false }))}
      className={`relative overflow-hidden p-6 rounded-2xl border transition-colors duration-300 ${className}`}
      style={{
        background: 'var(--color-bg-raised)',
        borderColor: pos.active ? 'rgba(255 255 255 / 0.18)' : 'var(--color-line)',
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: pos.active ? 1 : 0,
          background: `radial-gradient(280px circle at ${pos.x}% ${pos.y}%, ${accent}, transparent 70%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
