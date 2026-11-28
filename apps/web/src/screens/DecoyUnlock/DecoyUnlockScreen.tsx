import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ArrowRight, Delete, Wallet } from 'lucide-react'
import { pageMotion } from '../../lib/motion'
import { PageHeading } from '../../components/ui/PageHeading'

const PIN_LENGTH = 4
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'

/** Preview only: a deterministic fake address per PIN. The real app derives via BIP39 passphrase. */
function previewAddress(pin: string) {
  let h = 2166136261
  for (const c of pin) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  let out = ''
  for (let i = 0; i < 8; i++) {
    out += B58[h % B58.length]
    h = Math.imul(h ^ (h >>> 13), 2654435761) >>> 0
  }
  return `${out.slice(0, 4)}…${out.slice(4)}`
}

/** Every PIN opens a different wallet. */
export function DecoyUnlockScreen() {
  const [pin, setPin] = useState('')
  const complete = pin.length === PIN_LENGTH

  const press = (d: string) => setPin((p) => (p.length >= PIN_LENGTH ? d : p + d))

  return (
    <motion.section {...pageMotion}>
      <PageHeading
        eyebrow="Feature 3 · Decoy PINs"
        title="Unlock"
        lede="Try any PIN. Each one opens a real wallet, so nobody watching can tell which is yours."
      />

      <div className="sc-grid-2">
        <div className="sc-card sc-card-body">
          <p className="sc-eyebrow" style={{ justifyContent: 'center' }}>
            Enter PIN
          </p>
          <div className="sc-pin-dots" aria-label={`${pin.length} of ${PIN_LENGTH} digits`}>
            {Array.from({ length: PIN_LENGTH }, (_, i) => (
              <span key={i} className={i < pin.length ? 'is-filled' : ''} />
            ))}
          </div>
          <div className="sc-pad">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
              <button key={d} onClick={() => press(d)}>
                {d}
              </button>
            ))}
            <button className="is-ghost" onClick={() => setPin('')} aria-label="Clear">
              <span style={{ fontSize: 11 }} className="mono">
                CLR
              </span>
            </button>
            <button onClick={() => press('0')}>0</button>
            <button className="is-ghost" onClick={() => setPin((p) => p.slice(0, -1))} aria-label="Delete">
              <Delete size={18} />
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {complete ? (
            <motion.div
              key={pin}
              initial={{ opacity: 0, rotate: -3, y: 10 }}
              animate={{ opacity: 1, rotate: -1.5, y: 0 }}
              exit={{ opacity: 0 }}
              className="sc-card"
              style={{ background: 'var(--yellow)' }}
            >
              <div className="sc-card-head">
                <Wallet size={13} /> WALLET OPENED
                <span>PREVIEW</span>
              </div>
              <div className="sc-card-body">
                <p className="mono" style={{ fontSize: 10, color: '#4d4853' }}>
                  ADDRESS FOR THIS PIN
                </p>
                <p
                  style={{
                    fontFamily: 'Space Grotesk Variable',
                    fontSize: 44,
                    letterSpacing: -2.5,
                    fontWeight: 500,
                    marginTop: 6,
                  }}
                >
                  {previewAddress(pin)}
                </p>
                <p style={{ fontSize: 12, marginTop: 10, lineHeight: 1.6 }}>
                  A different PIN gives a different address. There is no “wrong PIN” state.
                </p>
                <Link to="/wallet" className="sc-btn sc-btn-hard" style={{ marginTop: 16, width: '100%' }}>
                  Open wallet <ArrowRight size={14} />
                </Link>
              </div>
            </motion.div>
          ) : (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="sc-panel" style={{ fontSize: 12, lineHeight: 1.7, color: 'var(--muted)' }}>
                The PIN is used as a BIP39 passphrase on top of your seed. Wallets are derived on the
                fly and never listed anywhere on the device.
              </div>
              <Link to="/onboarding" className="sc-text-link" style={{ marginTop: 12 }}>
                New here? Set up a wallet <ArrowRight size={12} />
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.section>
  )
}
