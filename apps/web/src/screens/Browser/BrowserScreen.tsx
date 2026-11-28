import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Lock, RotateCw, ScanSearch } from 'lucide-react'
import { pageMotion } from '../../lib/motion'
import { PageHeading, Status } from '../../components/ui/PageHeading'

const checks = [
  { label: 'Program owners resolved', tone: 'safe' as const, value: '2 / 2' },
  { label: 'Fuzzer pass', tone: 'caution' as const, value: '1 flag' },
  { label: 'Site crawl', tone: 'accent' as const, value: 'running' },
]

/** dApp browser + injected wallet provider. */
export function BrowserScreen() {
  return (
    <motion.section {...pageMotion}>
      <PageHeading
        eyebrow="Feature 2 · Scout scan"
        title="dApp browser"
        lede="Scout injects the wallet, then runs a scout pass on the site before your first signature."
      />

      <div className="sc-grid-2">
        <div className="sc-card">
          <div className="sc-urlbar">
            <Lock size={13} />
            <input defaultValue="https://bait-site.local/claim" aria-label="Address" />
            <RotateCw size={13} />
          </div>
          <div className="sc-site">
            <span className="sc-site-orbit" style={{ width: 420, height: 420 }} />
            <span className="sc-site-orbit" style={{ width: 280, height: 280 }} />
            <div className="sc-stamp">
              <ScanSearch size={16} />
              SCOUT
              <br />
              PASS
            </div>
            <div className="sc-scan-chip">
              <ScanSearch size={15} />
              Scanning before connect
              <span className="sc-dots">•••</span>
            </div>
          </div>
          <div className="sc-card-head" style={{ borderTop: '1.5px solid var(--ink)', borderBottom: 0 }}>
            <span className="sc-live-dot" />
            WALLET STANDARD · INJECTED
            <span>NO SIGNATURES YET</span>
          </div>
        </div>

        <div>
          <p className="sc-eyebrow">
            <span className="sc-cross">+</span>Scout pass
          </p>
          <h2 style={{ fontSize: 27, fontWeight: 500, letterSpacing: -1.2 }}>
            Before you connect, we look first.
          </h2>
          <dl className="sc-diff" style={{ marginTop: 20 }}>
            {checks.map((c) => (
              <div key={c.label}>
                <dt>{c.label}</dt>
                <dd>
                  <Status tone={c.tone}>{c.value}</Status>
                </dd>
              </div>
            ))}
          </dl>
          <div style={{ marginTop: 26, display: 'flex', gap: 18, alignItems: 'center' }}>
            <Link to="/report" className="sc-btn sc-btn-secondary sc-btn-hard">
              View report <ArrowUpRight size={14} />
            </Link>
            <Link to="/signing" className="sc-text-link">
              Signing guard <ArrowUpRight size={12} />
            </Link>
          </div>
        </div>
      </div>
    </motion.section>
  )
}
