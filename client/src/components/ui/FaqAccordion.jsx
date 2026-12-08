// components/ui/FaqAccordion.jsx
// Accessible keyboard-navigable FAQ accordion.

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export default function FaqAccordion({ items = [] }) {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const open = openIndex === idx;
        return (
          <div
            key={item.q}
            className="rounded-2xl border overflow-hidden"
            style={{ background: 'var(--color-bg-raised)', borderColor: 'var(--color-line)' }}
          >
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpenIndex(open ? -1 : idx)}
              className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
            >
              <span className="font-medium text-base" style={{ color: 'var(--color-text)' }}>
                {item.q}
              </span>
              <ChevronDown
                size={18}
                aria-hidden="true"
                className="shrink-0 transition-transform duration-300"
                style={{
                  color: 'var(--color-muted)',
                  transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
                }}
              />
            </button>
            {open && (
              <div className="px-6 pb-5 text-sm leading-relaxed" style={{ color: 'var(--color-muted)' }}>
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
