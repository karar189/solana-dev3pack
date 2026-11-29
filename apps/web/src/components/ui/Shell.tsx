import { Link, Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Compass, EyeOff, FileSearch, Lock, ShieldCheck, Wallet, type LucideIcon } from 'lucide-react'
import { ScoutMark } from './Logo'
import { useScrollReset } from './useScrollReset'
import { useSession } from '../../lib/wallet/session'
import { shortAddress } from '../../lib/solana/connection'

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
  const { status, keypair, lock } = useSession()
  const navigate = useNavigate()

  if (status === 'loading') return <div className="sc-scroll" />
  if (status === 'no-vault') return <Navigate to="/onboarding" replace />
  if (status === 'locked' || !keypair) return <Navigate to="/unlock" replace />

  return (
    <>
      <header className="sc-appbar">
        <AppBrand />
        <div className="sc-appbar-right">
          <span className="sc-network" title={keypair.publicKey.toBase58()}>
            <span />
            {shortAddress(keypair.publicKey.toBase58())}
          </span>
          <button
            className="sc-round-btn"
            aria-label="Lock wallet"
            onClick={() => {
              lock()
              navigate('/unlock')
            }}
          >
            <Lock size={15} />
          </button>
        </div>
      </header>

      <div className="sc-scroll" ref={scrollRef}>
        <div className="sc-content">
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
