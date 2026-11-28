import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ArrowUpRight, EyeOff, Send, ShieldCheck } from 'lucide-react'
import { pageMotion } from '../../lib/motion'
import { sampleTokens, sampleWallet } from '../../lib/sample'
import { PageHeading, Status } from '../../components/ui/PageHeading'

const toneFor = {
  native: 'accent',
  verified: 'safe',
  confidential: 'neutral',
} as const

/** Balances, plain send, avatar from address. */
export function WalletHomeScreen() {
  return (
    <motion.section {...pageMotion}>
      <PageHeading
        eyebrow="Wallet shell"
        title="Wallet home"
        lede="Every balance, every token, and every signature passes through Scout before it leaves this screen."
        action={
          <button className="sc-btn sc-btn-pill">
            <Send size={14} /> Send
          </button>
        }
      />

      <section className="sc-metrics" aria-label="Balances">
        <div className="sc-balance-panel">
          <div className="sc-metric-label">
            <span>TOTAL BALANCE</span>
            <span>{sampleWallet.address}</span>
          </div>
          <div className="sc-big-balance">
            {sampleWallet.sol}
            <span>SOL</span>
          </div>
          <div className="sc-balance-bottom">
            <span>≈ ${sampleWallet.usd} USD</span>
            <Link to="/confidential">
              <EyeOff size={12} /> Send privately
            </Link>
          </div>
          <div className="sc-balance-art" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </div>
        <div className="sc-secondary-metric">
          <div className="sc-metric-label">
            <span>SIGNATURES GUARDED</span>
          </div>
          <div className="sc-secondary-value">
            128 <span>/ 30d</span>
          </div>
          <div className="sc-metric-foot">
            <span className="sc-small-dot" /> 2 blocked before signing
          </div>
        </div>
        <div className="sc-mini-metric">
          <div className="sc-metric-label">
            <span>LAST SCAN</span>
          </div>
          <div className="sc-secondary-value" style={{ fontSize: 30 }}>
            3<span>flags</span>
          </div>
          <div className="sc-metric-foot">
            <Link to="/report" className="sc-text-link">
              Open report <ArrowUpRight size={12} />
            </Link>
          </div>
        </div>
      </section>

      <div className="sc-list-heading">
        <div>
          <h2>
            Tokens <span>({sampleTokens.length})</span>
          </h2>
          <p>Token-2022 confidential balances stay hidden until you decrypt them.</p>
        </div>
        <Link to="/signing" className="sc-text-link">
          <ShieldCheck size={13} /> Guard settings
        </Link>
      </div>

      <div className="sc-table-labels">
        <span>TOKEN</span>
        <span>AMOUNT</span>
        <span>VALUE</span>
        <span>STATUS</span>
      </div>
      {sampleTokens.map((t) => (
        <div className="sc-row" key={t.symbol}>
          <div className="sc-row-title">
            <span className={`sc-icon-box ${t.status === 'native' ? 'is-accent' : ''}`}>
              {t.symbol.slice(0, 2)}
            </span>
            <span>
              <strong>{t.symbol}</strong>
              <span className="sc-row-meta">{t.name}</span>
            </span>
          </div>
          <div className="sc-amount">
            {t.status === 'confidential' ? <span className="sc-redaction">00000</span> : t.amount}
            <small>{t.symbol}</small>
          </div>
          <div className="sc-amount">
            {t.status === 'confidential' ? (
              <small>HIDDEN</small>
            ) : (
              <>
                ${t.usd} <small>USD</small>
              </>
            )}
          </div>
          <Status tone={toneFor[t.status]}>{t.status}</Status>
        </div>
      ))}
    </motion.section>
  )
}
