// components/layout/AppShell.jsx
// Wraps public pages with the site navigation and footer.
// App and admin pages use their own shells (added in later phases).

import { Outlet, NavLink, Link } from 'react-router-dom';
import { APP_NAME } from '../../lib/config.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Shield } from 'lucide-react';

export default function AppShell() {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--color-bg)' }}>
      <SiteNav />
      <main className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}

// ── Navigation ────────────────────────────────────────────────────────────────
function SiteNav() {
  const { user } = useAuth();
  const linkClass = ({ isActive }) =>
    `text-sm transition-colors duration-200 ${
      isActive
        ? 'text-[var(--color-signal)]'
        : 'text-[var(--color-muted)] hover:text-[var(--color-text)]'
    }`;

  return (
    <header
      className="sticky top-0 z-50 border-b"
      style={{
        background: 'rgba(7 8 12 / 0.85)',
        backdropFilter: 'blur(12px)',
        borderColor: 'var(--color-line)',
      }}
    >
      <nav className="max-w-[1200px] mx-auto px-6 h-16 flex items-center gap-8">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 font-semibold text-[var(--color-text)]">
          <Shield size={20} color="var(--color-signal)" />
          <span style={{ fontFamily: 'var(--font-display)' }}>{APP_NAME}</span>
        </Link>

        {/* Nav links */}
        <div className="flex items-center gap-6 ml-4">
          <NavLink to="/problem" className={linkClass}>Problem</NavLink>
          <NavLink to="/solution" className={linkClass}>Solution</NavLink>
          <NavLink to="/how-it-works" className={linkClass}>How it works</NavLink>
          <NavLink to="/about" className={linkClass}>About</NavLink>
        </div>

        {/* CTA */}
        <div className="ml-auto">
          <Link
            to={user ? '/app' : '/app/login'}
            className="px-4 py-2 rounded-full text-sm font-medium transition-all duration-200"
            style={{
              background: 'var(--color-signal)',
              color: '#07080C',
            }}
          >
            {user ? 'Dashboard' : 'Start free scan'}
          </Link>
        </div>
      </nav>
    </header>
  );
}

// ── Footer ─────────────────────────────────────────────────────────────────
function SiteFooter() {
  return (
    <footer
      className="border-t py-8 text-center"
      style={{ borderColor: 'var(--color-line)', color: 'var(--color-muted)' }}
    >
      <p className="text-xs" style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.08em' }}>
        ACADEMIC MINI PROJECT · NOT A COMMERCIAL SERVICE · VTU 5TH SEMESTER
      </p>
      <p className="mt-2 text-xs">
        © {new Date().getFullYear()} {APP_NAME}. Sends and tracks data-removal requests only.
      </p>
    </footer>
  );
}
