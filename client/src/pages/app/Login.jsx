// pages/app/Login.jsx – placeholder; real form in Phase 2
export default function Login() {
  return <AppPlaceholder title="Login" phase="2" />;
}

function AppPlaceholder({ title, phase }) {
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center text-center px-6"
      style={{ background: 'var(--color-bg)' }}
    >
      <h1 className="text-3xl font-bold mb-4" style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}>
        {title}
      </h1>
      <p style={{ color: 'var(--color-muted)' }}>Built in Phase {phase}.</p>
    </div>
  );
}
