// components/ui/MagneticButton.jsx
// Subtle cursor-following CTA button (disabled automatically under prefers-reduced-motion).

import { useRef, useState } from 'react';

export default function MagneticButton({ children, className = '', style = {}, onClick, ...props }) {
  const ref = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  function onMove(e) {
    if (reduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 10;
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 8;
    setOffset({ x: dx, y: dy });
  }

  function onLeave() {
    setOffset({ x: 0, y: 0 });
  }

  return (
    <span
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className="inline-block"
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        transition: 'transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1)',
      }}
      {...props}
      onClick={onClick}
    >
      <span className={className} style={style}>
        {children}
      </span>
    </span>
  );
}
