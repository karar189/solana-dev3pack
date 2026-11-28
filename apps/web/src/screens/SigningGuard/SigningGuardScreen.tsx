import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowDownRight, ArrowUpRight, OctagonAlert, UserRoundCog } from 'lucide-react'
import { pageMotion } from '../../lib/motion'
import { PageHeading, Status } from '../../components/ui/PageHeading'

const CONFIRM_PHRASE = 'I understand'

const diffs = [
  { label: 'SOL', icon: ArrowDownRight, value: '−42.18 SOL', tone: 'neg' },
  { label: 'USDC', icon: ArrowDownRight, value: '−1,250.00 USDC', tone: 'neg' },
  { label: 'Token account owner', icon: UserRoundCog, value: 'you → 9Ab3…kQ2', tone: 'neg' },
  { label: 'Rewards promised by site', icon: ArrowUpRight, value: '+0.00 (none in sim)', tone: 'muted' },
]

/** Simulate → explain → approve / block. */
export function SigningGuardScreen() {
  const [typed, setTyped] = useState('')
  const unlocked = typed.trim().toLowerCase() === CONFIRM_PHRASE.toLowerCase()

  return (
    <motion.section {...pageMotion}>
      <PageHeading
        eyebrow="Feature 1 · Signing guard"
        title="Signing guard"
        lede="Every transaction runs on a fork first. You see what actually changes, not what the site says will."
        action={<Status tone="danger">Blocked by default</Status>}
      />

      <div className="sc-grid-2">
        <div className="sc-card">
          <div className="sc-card-head">
            <span className="sc-live-dot" />
            SIMULATED ON FORK · SLOT 312,448,190
            <span>bait_stake::claim</span>
          </div>
          <div className="sc-card-body">
            <p className="sc-eyebrow">Balance & ownership diff</p>
            <dl className="sc-diff">
              {diffs.map(({ label, icon: Icon, value, tone }) => (
                <div key={label}>
                  <dt>
                    <Icon size={14} /> {label}
                  </dt>
                  <dd className={tone === 'neg' ? 'sc-neg' : 'muted'}>{value}</dd>
                </div>
              ))}
            </dl>
            <dl className="sc-diff" style={{ marginTop: 8 }}>
              <div>
                <dt>Scout-pass drift check</dt>
                <dd>
                  <Status tone="caution">changed since scan</Status>
                </dd>
              </div>
              <div style={{ borderBottom: 0 }}>
                <dt>Lighthouse assertions</dt>
                <dd>
                  <Status tone="accent">3 attached</Status>
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div className="sc-verdict is-danger">
            <span className="sc-verdict-mark">
              <OctagonAlert size={18} />
            </span>
            <div>
              <strong>This transaction empties your wallet.</strong>
              <p>
                It moves all SOL and USDC to an address you have never used and hands ownership of
                your token account to it.
              </p>
            </div>
          </div>

          <div className="sc-field">
            <label htmlFor="confirm">Type “{CONFIRM_PHRASE}” to sign anyway</label>
            <input
              id="confirm"
              className="sc-input"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={CONFIRM_PHRASE}
              autoComplete="off"
            />
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <button className="sc-btn sc-btn-secondary sc-btn-hard" style={{ flex: 1 }}>
              Block & close
            </button>
            <button className="sc-btn sc-btn-danger" disabled={!unlocked} style={{ flex: 1 }}>
              Sign anyway
            </button>
          </div>
        </div>
      </div>
    </motion.section>
  )
}
