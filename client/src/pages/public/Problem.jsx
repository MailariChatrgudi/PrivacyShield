// pages/public/Problem.jsx – placeholder
export default function Problem() {
  return <PlaceholderPage title="The Problem" phase="8" />;
}

function PlaceholderPage({ title, phase }) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-6">
      <h1
        className="text-4xl font-bold mb-4"
        style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}
      >
        {title}
      </h1>
      <p style={{ color: 'var(--color-muted)' }}>
        Full content arrives in Phase {phase}.
      </p>
    </div>
  );
}
