import { NavLink } from 'react-router-dom'

const LINKS = [
  ['/', 'Check'],
  ['/scan', 'Scan'],
  ['/breaches', 'Breaches'],
  ['/requests', 'My requests'],
  ['/about', 'About'],
]

export default function Navbar() {
  return (
    <header className="bg-slate-900 text-white">
      <nav className="mx-auto flex max-w-4xl flex-wrap items-center gap-2 px-4 py-3">
        <span className="mr-auto text-lg font-bold">PrivacyShield</span>
        {LINKS.map(([to, label]) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `rounded px-3 py-1 text-sm ${isActive ? 'bg-emerald-600' : 'hover:bg-slate-700'}`
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>
    </header>
  )
}
