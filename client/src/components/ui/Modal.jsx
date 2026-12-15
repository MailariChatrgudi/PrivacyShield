// components/ui/Modal.jsx
// Accessible modal dialog: centered on desktop/tablet, bottom sheet on mobile, Escape-key close.

import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return;
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ background: 'var(--backdrop-scrim, rgba(7 8 12 / 0.78))', backdropFilter: 'blur(6px)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border p-6 relative max-h-[90dvh] overflow-y-auto"
        style={{
          background: 'var(--surface, var(--color-bg-raised))',
          borderColor: 'var(--color-line)',
          boxShadow: 'var(--shadow-md, none)',
        }}
      >
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2
            id="modal-title"
            className="text-xl font-bold"
            style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl cursor-pointer hover:opacity-80"
            style={{ color: 'var(--color-muted)', background: 'var(--surface-2, transparent)' }}
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
