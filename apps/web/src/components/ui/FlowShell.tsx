import { Link, Outlet } from 'react-router-dom'
import { useSession } from '../../lib/wallet/session'
import { ChevronLeft } from 'lucide-react'
import { AppBrand } from './Shell'
import { useScrollReset } from './useScrollReset'

/** Full-screen flows before the wallet is open (onboarding, unlock): no tab bar. */
export function FlowShell() {
  const scrollRef = useScrollReset<HTMLDivElement>()
  const { status } = useSession()
  return (
    <>
      <header className="sc-appbar">
        {status === 'unlocked' ? (
          <Link to="/wallet" className="sc-back">
            <ChevronLeft size={18} /> Wallet
          </Link>
        ) : (
          <Link to="/" className="sc-back">
            <ChevronLeft size={18} /> Site
          </Link>
        )}
        <AppBrand />
      </header>
      <div className="sc-scroll" ref={scrollRef}>
        <div className="sc-content">
          <Outlet />
        </div>
      </div>
    </>
  )
}
