import { useState } from 'react'
import { motion } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowUpRight, CheckCircle2, Skull } from 'lucide-react'
import { Keypair, SystemProgram } from '@solana/web3.js'
import { pageMotion } from '../../lib/motion'
import { PageHeading } from '../../components/ui/PageHeading'
import { GuardReview } from '../../components/signing/GuardReview'
import { useSession } from '../../lib/wallet/session'
import { buildTransaction } from '../../lib/solana/guard'
import { connection, explorerTx, shortAddress } from '../../lib/solana/connection'

/** Wallet-initiated requests (Send, drain demo). Site requests are reviewed in the browser. */
export function SigningGuardScreen() {
  const { keypair, pending, requestSignature, clearPending, recordGuard } = useSession()
  const navigate = useNavigate()
  const [signature, setSignature] = useState<string | null>(null)
  const [demoBusy, setDemoBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const user = keypair!.publicKey

  /** Builds a real transaction that would move ~all SOL to a throwaway address. */
  const simulateDrain = async () => {
    setDemoBusy(true)
    setError(null)
    setSignature(null)
    try {
      const balance = await connection.getBalance(user)
      if (balance < 50_000_000) {
        setError('This wallet needs at least 0.05 devnet SOL first — get some from the faucet on Wallet home.')
        return
      }
      const thief = Keypair.generate().publicKey
      const built = await buildTransaction(user, [
        SystemProgram.transfer({ fromPubkey: user, toPubkey: thief, lamports: balance - 1_000_000 }), // leaves 0.001 SOL for the fee
      ])
      requestSignature({ ...built, title: 'Claim your airdrop', origin: 'Demo · drain transaction', returnTo: '/signing' })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not build the demo transaction.')
    } finally {
      setDemoBusy(false)
    }
  }

  if (pending) {
    return (
      <motion.section {...pageMotion}>
        <PageHeading eyebrow="Signature request" title={pending.title} />
        <GuardReview
          key={pending.blockhash + pending.title}
          request={pending}
          keypair={keypair!}
          onSigned={(sig) => {
            recordGuard('signed')
            setSignature(sig)
            clearPending()
          }}
          onBlocked={() => {
            recordGuard('blocked')
            const back = pending.returnTo
            clearPending()
            navigate(back)
          }}
        />
      </motion.section>
    )
  }

  return (
    <motion.section {...pageMotion}>
      <PageHeading
        eyebrow="Feature 1 · Signing guard"
        title="Signing guard"
        lede="Every transaction is simulated on devnet before you sign. You see what actually changes, not what the site says will."
      />
      {signature ? (
        <div className="sc-verdict is-safe" style={{ marginBottom: 22 }}>
          <span className="sc-verdict-mark">
            <CheckCircle2 size={18} />
          </span>
          <div>
            <strong>Signed and confirmed.</strong>
            <p>
              <a className="sc-text-link" href={explorerTx(signature)} target="_blank" rel="noreferrer">
                {shortAddress(signature, 8)} <ArrowUpRight size={12} />
              </a>
            </p>
          </div>
        </div>
      ) : null}
      <div className="sc-panel" style={{ fontSize: 12, lineHeight: 1.7 }}>
        No signature request right now. Start one from <Link className="sc-text-link" to="/send">Send</Link>, open a
        site in <Link className="sc-text-link" to="/browser">Browse</Link>, or see what Scout does with a malicious
        transaction:
      </div>
      <button
        className="sc-btn sc-btn-secondary sc-btn-hard"
        style={{ width: '100%', marginTop: 16 }}
        onClick={() => void simulateDrain()}
        disabled={demoBusy}
      >
        <Skull size={15} /> {demoBusy ? 'Building…' : 'Simulate a drain transaction'}
      </button>
      {error ? <p className="sc-note sc-neg">{error}</p> : null}
    </motion.section>
  )
}
