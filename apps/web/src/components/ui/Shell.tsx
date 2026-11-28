import { Link, NavLink, Outlet } from 'react-router-dom'
import { Compass, EyeOff, FileSearch, Info, Lock, ShieldCheck, Wallet, type LucideIcon } from 'lucide-react'
import { ScoutMark } from './Logo'
import { useScrollReset } from './useScrollReset'

const tabs: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/wallet', label: 'Wallet', icon: Wallet },
  { to: '/browser', label: 'Browse', icon: Compass },
  { to: '/report', label: 'Report', icon: FileSearch },
  { to: '/signing', label: 'Guard', icon: ShieldCheck },
  { to: '/confidential', label: 'Private', icon: EyeOff },
]

export function AppBrand() {
  return (
    <Link to="/wallet" className="sc-appbar-brand" aria-label="Scout wallet home">
      <ScoutMark />
      <span>
        scout<span className="sc-logo-slash">/</span>
      </span>
    </Link>
  )
}

/** Main tabbed app: top app bar, scrolling content, bottom tab bar. */
export function Shell() {
  const scrollRef = useScrollReset<HTMLDivElement>()

  return (
    <>
      <header className="sc-appbar">
        <AppBrand />
        <div className="sc-appbar-right">
          <span className="sc-network">
            <span />
            DEVNET
          </span>
          <Link to="/unlock" className="sc-round-btn" aria-label="Lock wallet">
            <Lock size={15} />
          </Link>
        </div>
      </header>

      <div className="sc-scroll" ref={scrollRef}>
        <div className="sc-content">
          <p className="sc-demo-pill">
            <Info size={11} /> SAMPLE DATA · NOT LIVE DEVNET
          </p>
          <Outlet />
          <footer className="sc-footer">
            <span>SCOUT WALLET · SOLANA DEV3PACK</span>
            <span>CAPABILITY, NOT INTENT</span>
          </footer>
        </div>
      </div>

      <nav className="sc-tabbar" aria-label="Main">
        {tabs.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to}>
            <span>
              <Icon size={18} />
            </span>
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  )
}
