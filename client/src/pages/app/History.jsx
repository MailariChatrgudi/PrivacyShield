// pages/app/History.jsx – placeholder wrapped in AppLayout (full in Phase 7)
import AppLayout from '../../components/layout/AppLayout.jsx';
import Card from '../../components/ui/Card.jsx';

export default function History() {
  return (
    <AppLayout>
      <h1 className="text-3xl font-bold mb-4" style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}>
        Scan History
      </h1>
      <Card>
        <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
          Scan and removal history arrive in Phase 7.
        </p>
      </Card>
    </AppLayout>
  );
}
