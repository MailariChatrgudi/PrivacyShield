// components/ui/Button.jsx
// Accessible button following ExposureGuard colour-to-action tokens.

export default function Button({
  children,
  variant = 'primary',
  type = 'button',
  disabled = false,
  className = '',
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-200 cursor-pointer active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed';

  const variantStyles = {
    primary: {
      background: 'var(--primary, var(--color-signal))',
      color: 'var(--btn-primary-fg, #07080C)',
    },
    success: {
      background: 'var(--success, var(--color-ok))',
      color: 'var(--btn-primary-fg, #07080C)',
    },
    danger: {
      background: 'var(--surface, transparent)',
      color: 'var(--danger, var(--color-alert))',
      border: '1px solid var(--danger, var(--color-alert))',
    },
    'danger-solid': {
      background: 'var(--danger, var(--color-alert))',
      color: '#FFFFFF',
    },
    ghost: {
      background: 'var(--surface, transparent)',
      color: 'var(--color-text)',
      border: '1px solid var(--color-line)',
    },
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`${base} ${className}`}
      style={variantStyles[variant] || variantStyles.ghost}
      {...props}
    >
      {children}
    </button>
  );
}
