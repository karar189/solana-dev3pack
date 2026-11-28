import { Link, Outlet } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { AppBrand } from './Shell'
import { useScrollReset } from './useScrollReset'

/** Full-screen flows before the wallet is open (onboarding, unlock): no tab bar. */
export function FlowShell() {
  const scrollRef = useScrollReset<HTMLDivElement>()
  return (
    <>
      <header className="sc-appbar">
        <Link to="/wallet" className="sc-back">
          <ChevronLeft size={18} /> Back
        </Link>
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
