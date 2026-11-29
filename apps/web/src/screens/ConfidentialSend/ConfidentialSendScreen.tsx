import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Eye, EyeOff, Info, ShieldCheck } from 'lucide-react'
import { pageMotion } from '../../lib/motion'
import { PageHeading, Status } from '../../components/ui/PageHeading'

const steps = ['Configure', 'Deposit', 'Apply pending', 'Transfer', 'Withdraw']

/** Token-2022 confidential transfer UI. */
export function ConfidentialSendScreen() {
  const [active, setActive] = useState(3)
  const [view, setView] = useState<'you' | 'chain'>('chain')

  return (
    <motion.section {...pageMotion}>
      <p className="sc-demo-pill">PREVIEW · SAMPLE DATA — NEEDS THE TOKEN-2022 TEST MINT</p>
      <PageHeading
        eyebrow="Feature 4 · Confidential send"
        title="Confidential send"
        lede="Token-2022 confidential transfers on a test mint. The amount is encrypted; sender and receiver stay visible."
      />

      <div className="sc-track" role="tablist" aria-label="Confidential transfer steps" style={{ marginBottom: 40 }}>
        {steps.map((label, i) => (
          <button
            key={label}
            role="tab"
            aria-selected={i === active}
            className={i === active ? 'is-active' : i < active ? 'is-done' : ''}
            onClick={() => setActive(i)}
          >
            <span>STEP {String(i + 1).padStart(2, '0')}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {i < active ? <Check size={13} /> : null}
              {label}
            </div>
          </button>
        ))}
      </div>

      <div className="sc-grid-2">
        <form className="sc-card sc-card-body" style={{ display: 'grid', gap: 18 }} onSubmit={(e) => e.preventDefault()}>
          <div className="sc-field">
            <label htmlFor="to">Recipient</label>
            <input id="to" className="sc-input mono" defaultValue="4Gh2…mN8r" />
          </div>
          <div className="sc-field">
            <label htmlFor="amt">Amount (cUSD)</label>
            <input id="amt" className="sc-input" defaultValue="250.00" inputMode="decimal" />
          </div>
          <div className="sc-panel" style={{ display: 'flex', gap: 10, fontSize: 11, lineHeight: 1.6 }}>
            <ShieldCheck size={15} style={{ flexShrink: 0, color: 'var(--purple)' }} />
            Zero-knowledge proofs are generated locally. Only the encrypted amount and the proof go on chain.
          </div>
          <button className="sc-btn sc-btn-hard" type="submit">
            <EyeOff size={14} /> Send privately
          </button>
        </form>

        <div>
          <div className="sc-track" style={{ borderBottom: 'none' }}>
            <button className={view === 'chain' ? 'is-done' : ''} onClick={() => setView('chain')}>
              <span>VIEW</span>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <Eye size={13} /> Public explorer
              </div>
            </button>
            <button className={view === 'you' ? 'is-done' : ''} onClick={() => setView('you')}>
              <span>VIEW</span>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <EyeOff size={13} /> You & recipient
              </div>
            </button>
          </div>
          <div className="sc-card sc-card-body">
            <dl className="sc-diff">
              <div>
                <dt>From</dt>
                <dd>7xKp…9fQe</dd>
              </div>
              <div>
                <dt>To</dt>
                <dd>4Gh2…mN8r</dd>
              </div>
              <div>
                <dt>Amount</dt>
                <dd>{view === 'chain' ? <span className="sc-redaction">0000.00</span> : '250.00 cUSD'}</dd>
              </div>
              <div style={{ borderBottom: 0 }}>
                <dt>Status</dt>
                <dd>
                  <Status tone="accent">{view === 'chain' ? 'encrypted' : 'decrypted locally'}</Status>
                </dd>
              </div>
            </dl>
          </div>
          <p className="sc-note">
            <Info size={14} />
            Confidential transfers hide how much moved, not who sent it or who received it.
          </p>
        </div>
      </div>
    </motion.section>
  )
}
