import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Delete, Trash2, Wallet } from 'lucide-react'
import type { Keypair } from '@solana/web3.js'
import { pageMotion } from '../../lib/motion'
import { PageHeading } from '../../components/ui/PageHeading'
import { useSession } from '../../lib/wallet/session'
import { connection, formatSol, shortAddress } from '../../lib/solana/connection'

const PIN_LENGTH = 4

/** Every PIN opens a different, real wallet derived from the sealed seed. */
export function DecoyUnlockScreen() {
  const { status, unlock, removeWallet } = useSession()
  const navigate = useNavigate()
  const fresh = Boolean((useLocation().state as { fresh?: boolean } | null)?.fresh)
  const [pin, setPin] = useState('')
  const [opened, setOpened] = useState<Keypair | null>(null)
  const [balance, setBalance] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmRemove, setConfirmRemove] = useState(false)

  const open = async (fullPin: string) => {
    setBusy(true)
    setError(null)
    setBalance(null)
    try {
      const kp = await unlock(fullPin)
      setOpened(kp)
      setBalance(await connection.getBalance(kp.publicKey).catch(() => null))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not open the vault.')
    } finally {
      setBusy(false)
    }
  }

  if (status === 'loading') return null
  if (status === 'no-vault') return <Navigate to="/onboarding" replace />

  const press = (d: string) => {
    if (busy) return
    setOpened(null)
    const next = pin.length >= PIN_LENGTH ? d : pin + d
    setPin(next)
    if (next.length === PIN_LENGTH) void open(next)
  }

  return (
    <motion.section {...pageMotion}>
      <PageHeading
        eyebrow={fresh ? 'Wallet sealed · choose a PIN' : 'Feature 3 · Decoy PINs'}
        title="Unlock"
        lede={
          fresh
            ? 'Pick any 4-digit PIN and remember it — that is your main wallet. Any other PIN opens a separate decoy wallet.'
            : 'Every PIN opens a real wallet, so nobody watching can tell which one is yours.'
        }
      />

      <div className="sc-grid-2">
        <div className="sc-card sc-card-body">
          <p className="sc-eyebrow" style={{ justifyContent: 'center' }}>
            {busy ? 'Deriving wallet…' : 'Enter PIN'}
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
            <button className="is-ghost" onClick={() => (setPin(''), setOpened(null))} aria-label="Clear">
              <span style={{ fontSize: 11 }} className="mono">
                CLR
              </span>
            </button>
            <button onClick={() => press('0')}>0</button>
            <button
              className="is-ghost"
              onClick={() => (setPin((p) => p.slice(0, -1)), setOpened(null))}
              aria-label="Delete"
            >
              <Delete size={18} />
            </button>
          </div>
        </div>

        {error ? <p className="sc-neg" style={{ fontSize: 12 }}>{error}</p> : null}

        <AnimatePresence mode="wait">
          {opened ? (
            <motion.div
              key={opened.publicKey.toBase58()}
              initial={{ opacity: 0, rotate: -3, y: 10 }}
              animate={{ opacity: 1, rotate: -1, y: 0 }}
              exit={{ opacity: 0 }}
              className="sc-card"
              style={{ background: 'var(--yellow)' }}
            >
              <div className="sc-card-head">
                <Wallet size={13} /> WALLET OPENED
                <span>DEVNET</span>
              </div>
              <div className="sc-card-body">
                <p className="mono" style={{ fontSize: 10, color: '#4d4853' }}>
                  ADDRESS FOR THIS PIN
                </p>
                <p style={{ fontFamily: 'Space Grotesk Variable', fontSize: 38, letterSpacing: -2, fontWeight: 500, marginTop: 6 }}>
                  {shortAddress(opened.publicKey.toBase58())}
                </p>
                <p className="mono" style={{ fontSize: 11, marginTop: 4 }}>
                  {balance === null ? 'Loading balance…' : `${formatSol(balance)} SOL`}
                </p>
                <button className="sc-btn sc-btn-hard" style={{ marginTop: 16, width: '100%' }} onClick={() => navigate('/wallet')}>
                  Open wallet <ArrowRight size={14} />
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="sc-panel" style={{ fontSize: 12, lineHeight: 1.7, color: 'var(--muted)' }}>
                The PIN is used as a BIP39 passphrase on top of your sealed seed. Wallets are derived on the fly
                and never listed anywhere on the device.
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <Link to="/onboarding" className="sc-text-link">
            New seed <ArrowRight size={12} />
          </Link>
          {confirmRemove ? (
            <button className="sc-text-link sc-neg" onClick={() => void removeWallet()}>
              <Trash2 size={12} /> Yes, erase it from this device
            </button>
          ) : (
            <button className="sc-text-link" style={{ color: 'var(--muted)' }} onClick={() => setConfirmRemove(true)}>
              <Trash2 size={12} /> Remove wallet
            </button>
          )}
        </div>
      </div>
    </motion.section>
  )
}
