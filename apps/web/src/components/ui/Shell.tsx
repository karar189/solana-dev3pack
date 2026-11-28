import { Outlet, NavLink } from 'react-router-dom'

const links = [
  { to: '/onboarding', label: 'Onboarding' },
  { to: '/wallet', label: 'Wallet' },
  { to: '/browser', label: 'Browser' },
  { to: '/report', label: 'Report' },
  { to: '/signing', label: 'Signing' },
  { to: '/confidential', label: 'Confidential' },
  { to: '/unlock', label: 'Unlock' },
]

export function Shell() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-[var(--scout-line)] px-6 py-4 flex items-center justify-between gap-4">
        <div className="font-semibold tracking-wide">SCOUT</div>
        <nav className="flex flex-wrap gap-3 text-sm text-[var(--scout-muted)]">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                isActive ? 'text-[var(--scout-fg)]' : 'hover:text-[var(--scout-fg)]'
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="flex-1 px-6 py-8">
        <Outlet />
      </main>
    </div>
  )
}
