// components/ui/Card.jsx
// Surface card matching current theme scope (dark on public site, clean white on app light theme).

export default function Card({ children, className = '' }) {
  return (
    <div
      className={`p-5 sm:p-6 border ${className}`}
      style={{
        background: 'var(--surface, var(--color-bg-raised))',
        borderColor: 'var(--color-line)',
        borderRadius: 'var(--radius-app, 16px)',
        boxShadow: 'var(--card-shadow, none)',
      }}
    >
      {children}
    </div>
  );
}
