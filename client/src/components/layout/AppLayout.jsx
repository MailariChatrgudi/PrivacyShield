// components/layout/AppLayout.jsx
// Authenticated workspace layout (sidebar/nav + top bar with user badge and logout).

import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Shield, LogOut, LayoutDashboard, Smartphone, Send, Database } from 'lucide-react';
import { APP_NAME } from '../../lib/config.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/app/login');
  }

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-colors ${
      isActive
        ? 'text-[#07080C] font-medium bg-[var(--color-signal)]'
        : 'text-[var(--color-muted)] hover:text-[var(--color-text)]'
    }`;

  return (
    <div className="min-h-screen flex flex-col md:flex-row" style={{ background: 'var(--color-bg)' }}>
      {/* Sidebar */}
      <aside
        className="w-full md:w-64 border-b md:border-b-0 md:border-r p-5 flex flex-col gap-6"
        style={{
          background: 'var(--color-bg-raised)',
          borderColor: 'var(--color-line)',
        }}
      >
        <Link to="/" className="flex items-center gap-2 font-semibold text-[var(--color-text)]">
          <Shield size={20} color="var(--color-signal)" />
          <span style={{ fontFamily: 'var(--font-display)' }}>{APP_NAME}</span>
        </Link>

        <nav className="flex flex-col gap-1.5" aria-label="App navigation">
          <NavLink to="/app" end className={navLinkClass}>
            <LayoutDashboard size={16} />
            Dashboard
          </NavLink>
          <NavLink to="/app/identifiers" className={navLinkClass}>
            <Smartphone size={16} />
            Identifiers
          </NavLink>
          <NavLink to="/app/requests" className={navLinkClass}>
            <Send size={16} />
            Removal Requests
          </NavLink>

          {user?.role === 'admin' && (
            <div className="mt-4 pt-4 border-t" style={{ borderColor: 'var(--color-line)' }}>
              <p
                className="px-3 mb-2 text-[11px] uppercase tracking-widest"
                style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-muted)' }}
              >
                Admin
              </p>
              <NavLink to="/admin/sources" className={navLinkClass}>
                <Database size={16} />
                Sources
              </NavLink>
              <NavLink to="/admin/requests" className={navLinkClass}>
                <Send size={16} />
                All Requests
              </NavLink>
            </div>
          )}
        </nav>

        <div className="mt-auto pt-4 border-t flex items-center justify-between gap-2" style={{ borderColor: 'var(--color-line)' }}>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate" style={{ color: 'var(--color-text)' }}>
              {user?.name}
            </p>
            <p className="text-xs truncate" style={{ color: 'var(--color-muted)' }}>
              {user?.role}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Log out"
            title="Log out"
            className="p-2 rounded-lg border transition-colors cursor-pointer hover:text-[var(--color-alert)]"
            style={{ borderColor: 'var(--color-line)', color: 'var(--color-muted)' }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 p-6 md:p-10 max-w-5xl">{children}</main>
    </div>
  );
}
