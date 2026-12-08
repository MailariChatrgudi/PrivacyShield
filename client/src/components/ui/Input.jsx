// components/ui/Input.jsx
// Accessible form input with label and field-level error support.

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
        className={`w-full px-4 py-2.5 rounded-xl text-sm outline-none transition-colors ${className}`}
        style={{
          background: 'var(--color-bg)',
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
