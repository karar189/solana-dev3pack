import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { LAMPORTS_PER_SOL, PublicKey, SystemProgram } from '@solana/web3.js'
import { pageMotion } from '../../lib/motion'
import { PageHeading } from '../../components/ui/PageHeading'
import { useSession } from '../../lib/wallet/session'
import { buildTransaction } from '../../lib/solana/guard'
import { connection, formatSol } from '../../lib/solana/connection'

function parseAddress(s: string) {
  try {
    return new PublicKey(s.trim())
  } catch {
    return null
  }
}

/** Plain SOL send. Builds a real transaction and hands it to the signing guard. */
export function SendScreen() {
  const { keypair, requestSignature } = useSession()
  const navigate = useNavigate()
  const from = keypair!.publicKey
  const [to, setTo] = useState('')
  const [amount, setAmount] = useState('')
  const [balance, setBalance] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    connection.getBalance(from).then(setBalance).catch(() => setBalance(null))
  }, [from])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const recipient = parseAddress(to)
    if (!recipient) return setError('That is not a valid Solana address.')
    if (recipient.equals(from)) return setError('That is this wallet’s own address.')
    const sol = Number(amount)
    if (!Number.isFinite(sol) || sol <= 0) return setError('Enter an amount above zero.')
    const lamports = Math.round(sol * LAMPORTS_PER_SOL)
    setBusy(true)
    try {
      const built = await buildTransaction(from, [SystemProgram.transfer({ fromPubkey: from, toPubkey: recipient, lamports })])
      requestSignature({
        ...built,
        title: `Send ${sol} SOL`,
        origin: 'Scout · Send',
        returnTo: '/wallet',
      })
      navigate('/signing')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not build the transaction.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <motion.section {...pageMotion}>
      <PageHeading
        eyebrow="Send · devnet"
        title="Send SOL"
        lede="Nothing is signed here. Scout simulates the transaction first and shows you exactly what changes."
      />
      <form className="sc-card sc-card-body" style={{ display: 'grid', gap: 18 }} onSubmit={submit}>
        <div className="sc-field">
          <label htmlFor="to">Recipient address</label>
          <input
            id="to"
            className="sc-input mono"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="Base58 address"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
          />
        </div>
        <div className="sc-field">
          <label htmlFor="amt">
            Amount (SOL){balance !== null ? ` · available ${formatSol(balance)}` : ''}
          </label>
          <input
            id="amt"
            className="sc-input"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode="decimal"
            placeholder="0.1"
          />
        </div>
        {error ? <p className="sc-neg" style={{ fontSize: 12 }}>{error}</p> : null}
        <button className="sc-btn sc-btn-hard" type="submit" disabled={busy}>
          <ShieldCheck size={14} /> {busy ? 'Building…' : 'Review with Scout'}
        </button>
      </form>
    </motion.section>
  )
}
