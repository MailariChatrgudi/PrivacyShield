// pages/public/PublicLayout.jsx
// Shell for all 7 public routes:
//   - Lenis smooth scroll (disabled automatically under prefers-reduced-motion)
//   - Glass nav bar that hides on scroll down and shows on scroll up
//   - Responsive mobile menu (usable at 390px)
//   - Academic disclaimer footer

import { useEffect, useState } from 'react';
import { Outlet, NavLink, Link, useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Menu, Shield, X } from 'lucide-react';
import { APP_NAME } from '../../lib/config.js';
import { useAuth } from '../../context/AuthContext.jsx';

gsap.registerPlugin(ScrollTrigger);

const NAV_LINKS = [
  { to: '/problem', label: 'Problem' },
  { to: '/solution', label: 'Solution' },
  { to: '/how-it-works', label: 'How it works' },
  { to: '/privacy', label: 'Privacy' },
  { to: '/about', label: 'About' },
];

export default function PublicLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Close mobile menu, scroll to top, and ensure robots meta exists
  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo(0, 0);
    if (!document.querySelector('meta[name="robots"]')) {
      const m = document.createElement('meta');
      m.name = 'robots';
      m.content = 'index, follow';
      document.head.appendChild(m);
    }
  }, [pathname]);

  // Lenis smooth scroll (disabled under prefers-reduced-motion)
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;

    const lenis = new Lenis({ duration: 1.05, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);

    let rafId = null;
    function raf(time) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  // Hide nav on scroll down, reveal on scroll up
  useEffect(() => {
    let lastY = window.scrollY;
    function onScroll() {
      const y = window.scrollY;
      if (y > 90 && y > lastY + 6) {
        setHidden(true);
      } else if (y < lastY - 6 || y <= 40) {
        setHidden(false);
      }
      lastY = y;
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const linkClass = ({ isActive }) =>
    `text-sm transition-colors duration-200 whitespace-nowrap ${
      isActive
        ? 'text-[var(--color-signal)]'
        : 'text-[var(--color-muted)] hover:text-[var(--color-text)]'
    }`;

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden" style={{ background: 'var(--color-bg)' }}>
      <header
        className="fixed top-0 left-0 right-0 z-50 border-b transition-transform duration-300"
        style={{
          background: 'rgba(7 8 12 / 0.82)',
          backdropFilter: 'blur(14px)',
          borderColor: 'var(--color-line)',
          transform: hidden && !menuOpen ? 'translateY(-100%)' : 'translateY(0)',
        }}
      >
        <nav
          className="max-w-[1200px] mx-auto px-5 h-16 flex items-center justify-between gap-4"
          aria-label="Primary navigation"
        >
          <Link to="/" className="flex items-center gap-2 font-semibold text-[var(--color-text)] shrink-0">
            <Shield size={20} color="var(--color-signal)" aria-hidden="true" />
            <span style={{ fontFamily: 'var(--font-display)' }}>{APP_NAME}</span>
          </Link>

          <div className="hidden md:flex items-center gap-6">
            {NAV_LINKS.map((item) => (
              <NavLink key={item.to} to={item.to} className={linkClass}>
                {item.label}
              </NavLink>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <Link
              to={user ? '/app' : '/app/register'}
              className="hidden sm:inline-flex px-4 py-2 rounded-full text-sm font-medium transition-opacity hover:opacity-90"
              style={{ background: 'var(--color-signal)', color: '#07080C' }}
            >
              {user ? 'Open Dashboard' : 'Start free scan'}
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              className="md:hidden p-2 rounded-lg border cursor-pointer"
              style={{ borderColor: 'var(--color-line)', color: 'var(--color-text)' }}
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </nav>

        {/* Mobile menu */}
        {menuOpen && (
          <div
            className="md:hidden border-t px-5 py-4 flex flex-col gap-3"
            style={{ background: 'var(--color-bg-raised)', borderColor: 'var(--color-line)' }}
          >
            {NAV_LINKS.map((item) => (
              <NavLink key={item.to} to={item.to} className={linkClass}>
                {item.label}
              </NavLink>
            ))}
            <Link
              to={user ? '/app' : '/app/register'}
              className="mt-2 px-4 py-2.5 rounded-full text-center text-sm font-medium"
              style={{ background: 'var(--color-signal)', color: '#07080C' }}
            >
              {user ? 'Open Dashboard' : 'Start free scan'}
            </Link>
          </div>
        )}
      </header>

      <main className="flex-1 pt-16">
        <Outlet />
      </main>

      <footer
        className="border-t py-12 px-6"
        style={{ borderColor: 'var(--color-line)', background: 'var(--color-bg)' }}
      >
        <div className="max-w-[1200px] mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 font-semibold mb-2">
              <Shield size={17} color="var(--color-signal)" aria-hidden="true" />
              <span style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}>{APP_NAME}</span>
            </div>
            <p
              className="text-xs uppercase"
              style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.08em', color: 'var(--color-muted)' }}
            >
              Academic mini project · Not a commercial service · VTU 5th Semester
            </p>
            <p className="text-xs mt-1.5" style={{ color: 'var(--color-muted)' }}>
              Sends and tracks erasure requests only. Never deletes data held by external companies.
            </p>
          </div>

          <div className="flex flex-wrap gap-5 text-xs" style={{ color: 'var(--color-muted)' }}>
            {NAV_LINKS.map((item) => (
              <Link key={item.to} to={item.to} className="hover:text-[var(--color-text)]">
                {item.label}
              </Link>
            ))}
            <Link to="/app/login" className="hover:text-[var(--color-signal)]">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
