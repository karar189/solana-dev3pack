import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ArrowRight, KeyRound, LockKeyhole, ScrollText } from 'lucide-react'
import { pageMotion } from '../../lib/motion'
import { PageHeading } from '../../components/ui/PageHeading'

const seed = ['orbit', 'canvas', 'lemon', 'drift', 'harbor', 'ivory', 'pilot', 'mango', 'quartz', 'ember', 'saddle', 'tunnel']

/** Seed setup + decoy PIN guidance. */
export function OnboardingScreen() {
  return (
    <motion.section {...pageMotion}>
      <PageHeading
        eyebrow="Feature 3 · Decoy PINs"
        title={
          <>
            One seed. <span style={{ color: 'var(--purple)' }}>Many wallets.</span>
          </>
        }
        lede="Each PIN you choose opens a different, fully valid wallet. There is no wrong-PIN screen for anyone to notice."
        action={
          <Link to="/unlock" className="sc-btn sc-btn-hard">
            Set your first PIN <ArrowRight size={14} />
          </Link>
        }
      />

      <div className="sc-steps">
        <div className="sc-step">
          <div className="sc-step-top">
            <span>01 / SEED</span>
            <ScrollText size={16} />
          </div>
          <div className="sc-panel">
            <div className="sc-seed">
              {seed.map((w, i) => (
                <span key={w}>
                  <i>{i + 1}</i>
                  {w}
                </span>
              ))}
            </div>
          </div>
          <h3>Write down your seed</h3>
          <p>Twelve words, generated on this device. Scout never sees them.</p>
        </div>

        <div className="sc-step">
          <div className="sc-step-top">
            <span>02 / PINS</span>
            <KeyRound size={16} />
          </div>
          <div className="sc-panel" style={{ display: 'grid', gap: 8, fontSize: 11 }}>
            {[
              ['PIN 1', 'Main wallet', '7xKp…9fQe'],
              ['PIN 2', 'Decoy · daily', '3Fz1…Lw0a'],
              ['PIN 3', 'Decoy · empty', 'Bq8t…2xVc'],
            ].map(([pin, label, addr]) => (
              <div key={pin} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span className="mono">{pin}</span>
                <span>{label}</span>
                <span className="mono" style={{ color: 'var(--muted)' }}>
                  {addr}
                </span>
              </div>
            ))}
          </div>
          <h3>Pick PINs for each wallet</h3>
          <p>Each PIN becomes a BIP39 passphrase, so each one derives its own address.</p>
        </div>

        <div className="sc-step">
          <div className="sc-step-top">
            <span>03 / LOCK</span>
            <LockKeyhole size={16} />
          </div>
          <div
            className="sc-panel"
            style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#f0f1d9' }}
          >
            <span className="sc-verdict-mark">
              <LockKeyhole size={16} />
            </span>
            <div>
              <strong style={{ fontFamily: 'Space Grotesk Variable', fontSize: 16 }}>Keystore sealed</strong>
              <span className="sc-row-meta">AES-GCM · hardware-backed</span>
            </div>
          </div>
          <h3>Seal it on device</h3>
          <p>The seed is encrypted with the device keystore. PINs are never stored.</p>
        </div>
      </div>
    </motion.section>
  )
}
