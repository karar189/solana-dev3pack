import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Check, Copy, Droplets, RefreshCw, Send, ShieldCheck } from 'lucide-react'
import { PublicKey, type ConfirmedSignatureInfo } from '@solana/web3.js'
import { pageMotion } from '../../lib/motion'
import { PageHeading, Status } from '../../components/ui/PageHeading'
import { useSession } from '../../lib/wallet/session'
import { connection, explorerAddress, explorerTx, formatSol, shortAddress } from '../../lib/solana/connection'

const TOKEN_PROGRAMS = [
  new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'),
  new PublicKey('TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'),
]

type TokenRow = { account: string; mint: string; amount: string; program: 'SPL' | 'Token-2022' }

function timeAgo(sec: number | null | undefined) {
  if (!sec) return '—'
  const d = Math.max(0, Date.now() / 1000 - sec)
  if (d < 60) return `${Math.floor(d)}s ago`
  if (d < 3600) return `${Math.floor(d / 60)}m ago`
  if (d < 86400) return `${Math.floor(d / 3600)}h ago`
  return `${Math.floor(d / 86400)}d ago`
}

/** Live devnet balances, airdrop, recent activity. */
export function WalletHomeScreen() {
  const { keypair, stats } = useSession()
  const pk = keypair!.publicKey
  const address = pk.toBase58()

  const [lamports, setLamports] = useState<number | null>(null)
  const [tokens, setTokens] = useState<TokenRow[]>([])
  const [activity, setActivity] = useState<ConfirmedSignatureInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [faucetOpened, setFaucetOpened] = useState(false)
  const [copied, setCopied] = useState(false)

  const load = useCallback(async () => {
    try {
      const [bal, sigs, ...tokenResults] = await Promise.all([
        connection.getBalance(pk),
        connection.getSignaturesForAddress(pk, { limit: 6 }),
        ...TOKEN_PROGRAMS.map((programId) => connection.getParsedTokenAccountsByOwner(pk, { programId })),
      ])
      setLamports(bal)
      setActivity(sigs)
      setError(null)
      setTokens(
        tokenResults.flatMap((r, i) =>
          r.value.map((a) => {
            const info = a.account.data.parsed.info
            return {
              account: a.pubkey.toBase58(),
              mint: info.mint as string,
              amount: (info.tokenAmount?.uiAmountString as string) ?? '0',
              program: i === 0 ? ('SPL' as const) : ('Token-2022' as const),
            }
          }),
        ),
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not reach devnet.')
    } finally {
      setLoading(false)
    }
  }, [pk])

  useEffect(() => {
    void load()
  }, [load])

  const refresh = () => {
    setLoading(true)
    setError(null)
    void load()
  }

  /** The devnet RPC faucet is closed; the web faucet needs a captcha, so hand off to it. */
  const getDevnetSol = async () => {
    await navigator.clipboard.writeText(address).catch(() => {})
    setFaucetOpened(true)
    window.open('https://faucet.solana.com', '_blank', 'noopener')
  }

  const copy = async () => {
    await navigator.clipboard.writeText(address)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <motion.section {...pageMotion}>
      <PageHeading
        eyebrow="Wallet · devnet"
        title="Wallet home"
        action={
          <div style={{ display: 'flex', gap: 10 }}>
            <Link to="/send" className="sc-btn sc-btn-pill">
              <Send size={14} /> Send
            </Link>
            <button className="sc-btn sc-btn-pill sc-btn-outline" onClick={refresh} aria-label="Refresh">
              <RefreshCw size={14} className={loading ? 'sc-spin' : ''} />
            </button>
          </div>
        }
      />

      <section className="sc-metrics" aria-label="Balances">
        <div className="sc-balance-panel">
          <div className="sc-metric-label">
            <span>SOL BALANCE</span>
            <button className="sc-copy" onClick={() => void copy()} aria-label="Copy address">
              {shortAddress(address)} {copied ? <Check size={11} /> : <Copy size={11} />}
            </button>
          </div>
          <div className="sc-big-balance">
            {lamports === null ? '—' : formatSol(lamports)}
            <span>SOL</span>
          </div>
          <div className="sc-balance-bottom">
            <a href={explorerAddress(address)} target="_blank" rel="noreferrer">
              Explorer <ArrowUpRight size={11} />
            </a>
            <button onClick={() => void getDevnetSol()}>
              <Droplets size={12} /> Get devnet SOL
            </button>
          </div>
          <div className="sc-balance-art" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </div>
        <div className="sc-secondary-metric">
          <div className="sc-metric-label">
            <span>GUARDED</span>
          </div>
          <div className="sc-secondary-value">{stats.guarded}</div>
          <div className="sc-metric-foot">
            <span className="sc-small-dot" /> {stats.blocked} blocked
          </div>
        </div>
        <div className="sc-mini-metric">
          <div className="sc-metric-label">
            <span>TOKENS</span>
          </div>
          <div className="sc-secondary-value">{tokens.length}</div>
          <div className="sc-metric-foot">SPL + Token-2022</div>
        </div>
      </section>

      {faucetOpened ? (
        <p className="sc-note" style={{ paddingTop: 0 }}>
          Address copied. Paste it into faucet.solana.com (devnet), then tap refresh here.
        </p>
      ) : null}
      {error ? <p className="sc-note sc-neg" style={{ paddingTop: 0 }}>{error}</p> : null}

      <div className="sc-list-heading">
        <div>
          <h2>
            Tokens <span>({tokens.length})</span>
          </h2>
        </div>
      </div>
      {tokens.length === 0 ? (
        <p className="sc-panel" style={{ fontSize: 12, color: 'var(--muted)' }}>
          {loading ? 'Loading…' : 'No token accounts on this wallet yet.'}
        </p>
      ) : (
        tokens.map((t) => (
          <div className="sc-row" key={t.account}>
            <div className="sc-row-title">
              <span className="sc-icon-box">{t.mint.slice(0, 2)}</span>
              <span>
                <strong>{shortAddress(t.mint)}</strong>
                <span className="sc-row-meta">{t.program}</span>
              </span>
            </div>
            <div className="sc-amount">{t.amount}</div>
            <div />
            <Status tone={t.program === 'Token-2022' ? 'accent' : 'neutral'}>{t.program}</Status>
          </div>
        ))
      )}

      <div className="sc-list-heading">
        <div>
          <h2>Activity</h2>
        </div>
        <Link to="/signing" className="sc-text-link">
          <ShieldCheck size={13} /> Guard
        </Link>
      </div>
      {activity.length === 0 ? (
        <p className="sc-panel" style={{ fontSize: 12, color: 'var(--muted)' }}>
          {loading ? 'Loading…' : 'No transactions yet. Airdrop some devnet SOL to get started.'}
        </p>
      ) : (
        activity.map((s) => (
          <a className="sc-row" key={s.signature} href={explorerTx(s.signature)} target="_blank" rel="noreferrer">
            <div className="sc-row-title">
              <span className={`sc-icon-box ${s.err ? '' : 'is-accent'}`}>tx</span>
              <span>
                <strong className="mono" style={{ fontSize: 11 }}>
                  {shortAddress(s.signature, 6)}
                </strong>
                <span className="sc-row-meta">{timeAgo(s.blockTime)}</span>
              </span>
            </div>
            <div />
            <div />
            <Status tone={s.err ? 'danger' : 'safe'}>{s.err ? 'failed' : 'confirmed'}</Status>
          </a>
        ))
      )}
    </motion.section>
  )
}
