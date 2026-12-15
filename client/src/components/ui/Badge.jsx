// components/ui/Badge.jsx
// Accessible status pill: always pairs icon + text label (never colour alone).

import { CheckCircle2, Clock, AlertTriangle, Lock, Mail } from 'lucide-react';

const VARIANTS = {
  verified: { color: 'var(--success, var(--color-ok))', bg: 'var(--success-soft, rgba(124 245 200 / 0.12))', Icon: CheckCircle2 },
  unverified: { color: 'var(--warning, var(--color-warn))', bg: 'var(--warning-soft, rgba(255 200 87 / 0.12))', Icon: Clock },
  exposed: { color: 'var(--danger, var(--color-alert))', bg: 'var(--danger-soft, rgba(255 107 107 / 0.12))', Icon: AlertTriangle },
  removable: { color: 'var(--primary, var(--color-signal-2))', bg: 'var(--primary-soft, rgba(92 200 255 / 0.12))', Icon: Mail },
  locked: { color: 'var(--neutral, var(--color-muted))', bg: 'var(--neutral-soft, rgba(139 148 167 / 0.14))', Icon: Lock },
};

export default function Badge({ variant = 'locked', children }) {
  const { color, bg, Icon } = VARIANTS[variant] || VARIANTS.locked;

  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
      style={{ color, background: bg }}
    >
      <Icon size={13} aria-hidden="true" />
      <span>{children}</span>
    </span>
  );
}
