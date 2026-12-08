// components/ui/Card.jsx
// Raised dark card with 1px hairline border matching tokens.css.

export default function Card({ children, className = '' }) {
  return (
    <div
      className={`p-6 rounded-2xl border ${className}`}
      style={{
        background: 'var(--color-bg-raised)',
        borderColor: 'var(--color-line)',
      }}
    >
      {children}
    </div>
  );
}
