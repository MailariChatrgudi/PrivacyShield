// components/ui/Input.jsx
// Accessible form input with label, >=44px tap height, and field-level error support.

export default function Input({
  id,
  label,
  error,
  type = 'text',
  className = '',
  ...props
}) {
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium"
          style={{ color: 'var(--color-text)' }}
        >
          {label}
        </label>
      )}
      <input
        id={id}
        type={type}
        aria-invalid={Boolean(error)}
        aria-describedby={errorId}
        className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm transition-colors ${className}`}
        style={{
          background: 'var(--surface, var(--color-bg))',
          color: 'var(--color-text)',
          border: `1px solid ${error ? 'var(--color-alert)' : 'var(--color-line)'}`,
        }}
        {...props}
      />
      {error && (
        <p
          id={errorId}
          role="alert"
          className="text-xs"
          style={{ color: 'var(--color-alert)' }}
        >
          {error}
        </p>
      )}
    </div>
  );
}
