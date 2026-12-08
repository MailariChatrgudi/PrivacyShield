// components/ui/Button.jsx
// Accessible button following ExposureGuard design tokens.

export default function Button({
  children,
  variant = 'primary',
  type = 'button',
  disabled = false,
  className = '',
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

  const styles =
    variant === 'primary'
      ? {
          background: 'var(--color-signal)',
          color: '#07080C',
        }
      : {
          background: 'transparent',
          color: 'var(--color-text)',
          border: '1px solid var(--color-line)',
        };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`${base} ${className}`}
      style={styles}
      {...props}
    >
      {children}
    </button>
  );
}
