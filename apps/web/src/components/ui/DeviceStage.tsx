import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, BatteryFull, Signal, Wifi } from 'lucide-react'

/**
 * On desktop the app renders inside a centred phone mockup.
 * On a real phone the frame, status bar and side notes disappear and the app fills the screen.
 */
export function DeviceStage({ children }: { children: ReactNode }) {
  return (
    <div className="sc-stage">
      <aside className="sc-stage-side is-left">
        <p className="sc-eyebrow">
          <span className="sc-cross">+</span>Mobile preview
        </p>
        <h2>
          Look first.
          <br />
          <span>Sign second.</span>
        </h2>
        <p>Scout is a Solana wallet that simulates every transaction before you sign it.</p>
        <Link to="/" className="sc-text-link">
          <ArrowLeft size={13} /> Back to site
        </Link>
      </aside>

      <div className="sc-phone">
        <span className="sc-island" aria-hidden="true" />
        <div className="sc-statusbar" aria-hidden="true">
          <span>9:41</span>
          <span>
            <Signal size={15} strokeWidth={2.5} />
            <Wifi size={15} strokeWidth={2.5} />
            <BatteryFull size={20} strokeWidth={2} />
          </span>
        </div>
        {children}
        <span className="sc-home-indicator" aria-hidden="true" />
      </div>

      <aside className="sc-stage-side" aria-hidden="true">
        <ul>
          <li>
            <span>01 SIGNING GUARD</span>
            <span>SIMULATE</span>
          </li>
          <li>
            <span>02 SCOUT SCAN</span>
            <span>REPORT</span>
          </li>
          <li>
            <span>03 DECOY PINS</span>
            <span>UNLOCK</span>
          </li>
          <li>
            <span>04 CONFIDENTIAL</span>
            <span>SEND</span>
          </li>
        </ul>
        <p className="mono" style={{ fontSize: 10 }}>
          SAMPLE DATA · SOLANA DEVNET
        </p>
      </aside>
    </div>
  )
}
