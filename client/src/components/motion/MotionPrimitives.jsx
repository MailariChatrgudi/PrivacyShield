// components/motion/MotionPrimitives.jsx
// Motion helpers using `motion/react` (Framer Motion v11+) with strict
// prefers-reduced-motion support. Animates transform & opacity only.

import { motion, useReducedMotion } from 'motion/react';

const BRAND_EASE = [0.2, 0.8, 0.2, 1];

/** Fade + rise reveal when scrolled into viewport. */
export function Reveal({ children, delay = 0, className = '' }) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.55, delay, ease: BRAND_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Word-by-word headline reveal with 40ms stagger (static under reduced motion). */
export function SplitText({ text, className = '', as: Tag = 'h2', immediate = false, ...rest }) {
  const reduced = useReducedMotion();
  const words = String(text || '').split(' ');

  if (reduced) {
    return <Tag className={className} {...rest}>{text}</Tag>;
  }

  return (
    <Tag className={className} {...rest}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`}>
          <span className="inline-block overflow-hidden align-bottom">
            <motion.span
              className="inline-block"
              initial={immediate ? { opacity: 1, y: '35%' } : { opacity: 0, y: '100%' }}
              animate={immediate ? { opacity: 1, y: '0%' } : undefined}
              whileInView={immediate ? undefined : { opacity: 1, y: '0%' }}
              viewport={immediate ? undefined : { once: true, amount: 0.1 }}
              transition={{ duration: 0.45, delay: idx * 0.04, ease: BRAND_EASE }}
            >
              {word}
            </motion.span>
          </span>
          {idx < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </Tag>
  );
}

/** Smooth continuous marquee strip (static flex wrap under reduced motion). */
export function Marquee({ items = [], label = 'Illustrative examples' }) {
  const reduced = useReducedMotion();

  if (reduced) {
    return (
      <div className="flex flex-wrap justify-center gap-3 px-6 py-4" aria-label={label}>
        {items.map((item) => (
          <span
            key={item}
            className="text-xs uppercase px-3 py-1.5 rounded-full border"
            style={{
              fontFamily: 'var(--font-mono)',
              borderColor: 'var(--color-line)',
              color: 'var(--color-muted)',
            }}
          >
            {item}
          </span>
        ))}
      </div>
    );
  }

  const doubled = [...items, ...items];
  return (
    <div className="overflow-hidden py-4 select-none" aria-label={label}>
      <div className="flex w-max gap-4 animate-eg-marquee">
        {doubled.map((item, i) => (
          <span
            key={`${item}-${i}`}
            className="text-xs uppercase px-4 py-2 rounded-full border whitespace-nowrap"
            style={{
              fontFamily: 'var(--font-mono)',
              letterSpacing: '0.08em',
              borderColor: 'var(--color-line)',
              background: 'var(--color-bg-raised)',
              color: 'var(--color-muted)',
            }}
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
