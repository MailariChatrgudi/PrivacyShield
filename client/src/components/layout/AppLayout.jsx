// components/layout/AppLayout.jsx
// Light-theme workspace shell (07C):
// - Desktop (>=1024px): 240px white sidebar + centered max-w-[1200px] content
// - Tablet (768-1023px): collapsed icon sidebar
// - Mobile (<768px): compact sticky top bar + fixed bottom tab bar (>=44px tap targets)

import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Shield, LogOut, LayoutDashboard, Smartphone, Send, Database, Inbox } from 'lucide-react';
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
    `flex items-center md:justify-center lg:justify-start gap-2.5 min-h-[44px] px-3 py-2 rounded-xl text-sm transition-colors ${
      isActive
        ? 'font-semibold bg-[var(--primary-soft)] text-[var(--primary)]'
        : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
    }`;

  const mobileTabClass = ({ isActive }) =>
    `flex-1 min-w-0 flex flex-col items-center justify-center gap-1 min-h-[52px] py-1.5 px-1 text-[10px] sm:text-[11px] font-medium transition-colors ${
      isActive ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'
    }`;

  const isAdmin = user?.role === 'admin';

  return (
    <div
      className="app-light min-h-dvh flex flex-col md:flex-row"
      style={{ background: 'var(--bg)', color: 'var(--text)' }}
    >
      {/* Mobile top bar */}
      <header
        className="md:hidden sticky top-0 z-30 border-b px-4 py-2.5 flex items-center justify-between gap-3"
        style={{ background: 'var(--surface)', borderColor: 'var(--line)' }}
      >
        <Link to="/" className="flex items-center gap-2 font-semibold min-h-[44px]" style={{ color: 'var(--text)' }}>
          <Shield size={20} color="var(--primary)" />
          <span style={{ fontFamily: 'var(--font-display)' }}>{APP_NAME}</span>
        </Link>

        <div className="flex items-center gap-2 min-w-0">
          <span
            className="text-xs font-medium truncate max-w-[130px]"
            style={{ color: 'var(--text-muted)' }}
          >
            {user?.name}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Log out"
            title="Log out"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border transition-colors cursor-pointer hover:text-[var(--danger)]"
            style={{ borderColor: 'var(--line)', color: 'var(--text-muted)', background: 'var(--surface)' }}
          >
            <LogOut size={17} />
          </button>
        </div>
      </header>

      {/* Desktop 240px / Tablet icon-collapsed sidebar */}
      <aside
        className="hidden md:flex md:w-[76px] lg:w-60 shrink-0 border-r py-6 px-3 lg:px-5 flex-col gap-6 sticky top-0 h-dvh"
        style={{
          background: 'var(--surface)',
          borderColor: 'var(--line)',
        }}
      >
        <Link
          to="/"
          title={APP_NAME}
          className="flex items-center md:justify-center lg:justify-start gap-2.5 font-semibold px-1"
          style={{ color: 'var(--text)' }}
        >
          <Shield size={22} color="var(--primary)" className="shrink-0" />
          <span className="md:hidden lg:inline text-lg" style={{ fontFamily: 'var(--font-display)' }}>
            {APP_NAME}
          </span>
        </Link>

        <nav className="flex flex-col gap-1.5" aria-label="App navigation">
          <NavLink to="/app" end className={navLinkClass} title="Dashboard" aria-label="Dashboard">
            <LayoutDashboard size={18} className="shrink-0" />
            <span className="md:hidden lg:inline">Dashboard</span>
          </NavLink>
          <NavLink to="/app/identifiers" className={navLinkClass} title="Identifiers" aria-label="Identifiers">
            <Smartphone size={18} className="shrink-0" />
            <span className="md:hidden lg:inline">Identifiers</span>
          </NavLink>
          <NavLink to="/app/requests" className={navLinkClass} title="Removal Requests" aria-label="Removal Requests">
            <Send size={18} className="shrink-0" />
            <span className="md:hidden lg:inline">Requests</span>
          </NavLink>

          {isAdmin && (
            <div className="mt-4 pt-4 border-t" style={{ borderColor: 'var(--line)' }}>
              <p
                className="md:hidden lg:block px-3 mb-2 text-[11px] uppercase tracking-widest"
                style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}
              >
                Admin
              </p>
              <NavLink to="/admin/sources" className={navLinkClass} title="Sources" aria-label="Admin Sources">
                <Database size={18} className="shrink-0" />
                <span className="md:hidden lg:inline">Sources</span>
              </NavLink>
              <NavLink to="/admin/requests" className={navLinkClass} title="All Requests" aria-label="Admin All Requests">
                <Inbox size={18} className="shrink-0" />
                <span className="md:hidden lg:inline">All Requests</span>
              </NavLink>
            </div>
          )}
        </nav>

        <div
          className="mt-auto pt-4 border-t flex items-center md:justify-center lg:justify-between gap-2"
          style={{ borderColor: 'var(--line)' }}
        >
          <div className="min-w-0 md:hidden lg:block">
            <p className="text-sm font-medium truncate" style={{ color: 'var(--text)' }}>
              {user?.name}
            </p>
            <p className="text-xs truncate capitalize" style={{ color: 'var(--text-muted)' }}>
              {user?.role}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Log out"
            title="Log out"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border transition-colors cursor-pointer hover:text-[var(--danger)]"
            style={{ borderColor: 'var(--line)', color: 'var(--text-muted)', background: 'var(--surface)' }}
          >
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      {/* Centered content container (max 1200px) */}
      <main className="flex-1 min-w-0 pb-24 md:pb-10">
        <div className="max-w-[1200px] mx-auto w-full px-4 py-6 sm:px-6 md:px-8 lg:px-10">
          {children}
        </div>
      </main>

      {/* Mobile fixed bottom tab bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t flex items-stretch pb-[env(safe-area-inset-bottom)]"
        style={{ background: 'var(--surface)', borderColor: 'var(--line)', boxShadow: '0 -2px 10px rgba(15,23,42,0.05)' }}
      >
        <NavLink to="/app" end className={mobileTabClass}>
          <LayoutDashboard size={18} className="shrink-0" />
          <span className="truncate max-w-full">Dashboard</span>
        </NavLink>
        <NavLink to="/app/identifiers" className={mobileTabClass}>
          <Smartphone size={18} className="shrink-0" />
          <span className="truncate max-w-full">Identifiers</span>
        </NavLink>
        <NavLink to="/app/requests" className={mobileTabClass}>
          <Send size={18} className="shrink-0" />
          <span className="truncate max-w-full">Requests</span>
        </NavLink>
        {isAdmin && (
          <>
            <NavLink to="/admin/sources" className={mobileTabClass}>
              <Database size={18} className="shrink-0" />
              <span className="truncate max-w-full">Sources</span>
            </NavLink>
            <NavLink to="/admin/requests" className={mobileTabClass}>
              <Inbox size={18} className="shrink-0" />
              <span className="truncate max-w-full">Admin</span>
            </NavLink>
          </>
        )}
      </nav>
    </div>
  );
}
