import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, MotionConfig, useReducedMotion } from 'framer-motion'
import {
  ArrowDown,
  ArrowDownLeft,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Check,
  Eye,
  EyeOff,
  FileSearch,
  KeyRound,
  LockKeyhole,
  Menu,
  OctagonAlert,
  Plus,
  RotateCcw,
  ScanSearch,
  ShieldCheck,
  X,
} from 'lucide-react'
import { ScoutMark } from '../../components/ui/Logo'
import './landing.css'

function Brand() {
  return (
    <Link to="/" className="lp-brand" aria-label="Scout home">
      <ScoutMark />
      <span>
        scout<span className="lp-slash">/</span>wallet<span className="lp-dot">®</span>
      </span>
    </Link>
  )
}

/** Hero demo: a malicious "claim" tx gets simulated and blocked. */
function GuardComposition() {
  const [step, setStep] = useState(0)
  const reduceMotion = useReducedMotion()
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const play = () => {
    timers.current.forEach(clearTimeout)
    setStep(1)
    timers.current = [setTimeout(() => setStep(2), 1000), setTimeout(() => setStep(3), 2300)]
  }

  const chipText = ['Waiting for a signature', 'Signature requested', 'Simulating on fork…', 'Blocked before signing']

  return (
    <div className="lp-composition">
      <div className="lp-caption mono">
        <span className="lp-live-dot" /> FROM “CLAIM REWARD” TO BLOCKED <span>↙</span>
      </div>
      <div className="lp-field">
        <svg className="lp-grid" width="100%" height="100%" aria-hidden="true">
          <defs>
            <pattern id="lp-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="1" fill="currentColor" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#lp-dot-grid)" />
        </svg>
        <div className="lp-orbit" />
        <div className="lp-orbit lp-orbit-two" />

        <motion.div
          className="lp-ticket"
          animate={{ rotate: step > 0 ? -1 : 2, y: step > 0 ? -4 : 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        >
          <div className="lp-ticket-top mono">
            <span>
              <LockKeyhole size={13} /> bait-site.local
            </span>
            <span>TX #1</span>
          </div>
          <div className="lp-ticket-body">
            <div className="lp-ticket-icon">
              <KeyRound size={22} />
            </div>
            <div>
              <strong>Claim your airdrop.</strong>
              <span>bait_stake::claim · 1 instruction</span>
            </div>
          </div>
          <div className="lp-ticket-bottom">
            <span className={`lp-badge ${step > 0 ? 'is-on' : ''}`}>
              {step > 0 ? 'Signature requested' : 'Connect wallet'}
            </span>
            <span className="mono">+500 FREE</span>
          </div>
        </motion.div>

        <div className="lp-connection">
          <span />
          <span />
          <span />
          <ArrowDown size={21} />
        </div>

        <motion.div
          className={`lp-chip ${step === 2 ? 'is-processing' : ''}`}
          animate={step === 2 && !reduceMotion ? { x: [0, 4, -3, 0] } : { x: 0 }}
          transition={{ repeat: step === 2 ? Infinity : 0, duration: 0.65 }}
        >
          <ShieldCheck size={18} />
          <span>{chipText[step]}</span>
          {step === 3 ? <Check size={16} /> : <span className="lp-chip-dots">···</span>}
        </motion.div>

        <motion.div
          className={`lp-verdict-ticket ${step === 3 ? 'is-done' : ''}`}
          animate={step === 3 ? { scale: [1, 1.035, 1], rotate: 0, y: -4 } : { scale: 1, rotate: -3, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.45 }}
        >
          <div className="lp-verdict-heading mono">
            <OctagonAlert size={14} /> SIMULATED BALANCE CHANGE <span>↗</span>
          </div>
          <div className="lp-amount">
            {step === 3 ? '−42.18' : '—'}
            <span>
              {' '}
              <small>SOL</small>
            </span>
          </div>
          <div className="lp-verdict-bottom">
            <span>{step === 3 ? 'Drains every token. Blocked.' : 'Nothing signed yet.'}</span>
            <span className="mono">SAMPLE</span>
          </div>
        </motion.div>

        <div className="lp-stamp">
          <ScanSearch size={17} />
          <span>
            LOOK FIRST.
            <br />
            SIGN SECOND.
          </span>
        </div>
        <svg className="lp-hand-arrow" viewBox="0 0 75 80" fill="none" aria-hidden="true">
          <path
            d="M65 7C13 6 59 47 16 68M14 53L13 72L31 65"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="lp-controls">
        <button onClick={play} disabled={step === 1 || step === 2} className="lp-play">
          {step === 3 ? <RotateCcw size={14} /> : <ShieldCheck size={14} />}
          {step === 3 ? 'Run it again' : step > 0 ? 'Simulating…' : 'Try a bad signature'}
          <ArrowRight size={15} />
        </button>
        <span className="mono" aria-live="polite">
          {step === 3 ? '03 / BLOCKED' : step === 2 ? '02 / SIMULATED' : step === 1 ? '01 / REQUESTED' : 'NO REAL FUNDS'}
        </span>
      </div>
    </div>
  )
}

const features = [
  {
    number: '01',
    label: 'SIGNING GUARD',
    icon: ShieldCheck,
    title: 'Every transaction runs on a fork first.',
    copy: 'Scout simulates before you sign and shows the real balance and ownership changes. If it empties your wallet, it is blocked until you type that you understand.',
    note: 'PROVEN BY SIMULATION',
    to: '/signing',
  },
  {
    number: '02',
    label: 'SCOUT SCAN',
    icon: FileSearch,
    title: 'A three-bucket report before you connect.',
    copy: 'A fuzzer and a site crawl sort what a dApp can do into safe, caution and danger. Rules live in code; the language model only writes the sentences.',
    note: 'CAPABILITY, NOT INTENT',
    to: '/report',
  },
  {
    number: '03',
    label: 'DECOY PINS',
    icon: KeyRound,
    title: 'Every PIN opens a real wallet.',
    copy: 'Each PIN is a BIP39 passphrase on the same seed, so each one derives its own address. There is no wrong-PIN screen for anyone to notice.',
    note: 'NO WRONG-PIN STATE',
    to: '/unlock',
  },
  {
    number: '04',
    label: 'CONFIDENTIAL SEND',
    icon: EyeOff,
    title: 'Hide the amount, not the rules.',
    copy: 'Token-2022 confidential transfers encrypt how much moved. Sender and receiver stay visible on chain, and Scout says so plainly.',
    note: 'AMOUNT HIDDEN · PARTIES PUBLIC',
    to: '/confidential',
  },
]

const faqs = [
  [
    'Does this demo move real money?',
    'No. Balances, scans and transactions are sample data. The bait program and bait site exist so the guard has something dangerous to catch on devnet.',
  ],
  [
    'Does Scout say a site is a scam?',
    'No. Scout reports capability, never intent: “this program can move every token in your account,” not “this team is malicious.” Every danger finding is backed by a simulated transaction.',
  ],
  [
    'What does the AI actually do?',
    'It helps find things worth checking and explains results in plain language. It never decides the bucket — classification rules are deterministic code, and simulation is the proof.',
  ],
  [
    'How private is confidential send?',
    'Only the amount is encrypted. The sender, the receiver and the fact that a transfer happened are all public on chain.',
  ],
]

export function LandingScreen() {
  const [menu, setMenu] = useState(false)
  const [view, setView] = useState<'public' | 'you'>('public')
  const fadeUp = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }

  return (
    <MotionConfig reducedMotion="user">
      <div className="lp">
        <a className="lp-skip" href="#main">
          Skip to content
        </a>
        <header className="lp-header">
          <Brand />
          <nav className={menu ? 'lp-nav is-open' : 'lp-nav'} aria-label="Main navigation">
            <a href="#how-it-works" onClick={() => setMenu(false)}>
              How it works
            </a>
            <a href="#privacy" onClick={() => setMenu(false)}>
              Confidential send
            </a>
            <a href="#questions" onClick={() => setMenu(false)}>
              The details <ArrowUpRight size={13} />
            </a>
          </nav>
          <div className="lp-nav-actions">
            <span className="lp-network mono">
              <span /> BUILT FOR SOLANA
            </span>
            <Link to="/wallet" className="lp-btn lp-btn-outline lp-launch">
              Launch app <ArrowUpRight size={15} />
            </Link>
            <button
              className="lp-mobile-menu"
              aria-label={menu ? 'Close navigation' : 'Open navigation'}
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </header>

        <main id="main">
          <section className="lp-hero lp-width">
            <motion.div initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.09 } } }}>
              <motion.p variants={fadeUp} className="lp-eyebrow mono">
                <span className="lp-cross">+</span> A WALLET THAT LOOKS FIRST.
              </motion.p>
              <motion.h1 variants={fadeUp}>
                Simulate it.
                <br />
                Explain it.
                <br />
                <span className="lp-underlined">
                  Then sign it.
                  <svg viewBox="0 0 510 16" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M3 11Q211-1 506 6M39 14Q240 5 470 13" />
                  </svg>
                </span>
              </motion.h1>
              <motion.p variants={fadeUp} className="lp-description">
                The site says “claim your reward.”
                <br />
                Scout shows you what the transaction really does.
              </motion.p>
              <motion.p variants={fadeUp} className="lp-explainer">
                Every signature is simulated on a fork, every dApp is scanned before you connect, and
                dangerous transactions are blocked by default.
              </motion.p>
              <motion.div variants={fadeUp} className="lp-actions">
                <Link to="/wallet" className="lp-btn lp-btn-hard">
                  Launch app <ArrowUpRight size={19} />
                </Link>
                <a className="lp-text-link" href="#how-it-works">
                  See how it works <ArrowDownRight size={18} />
                </a>
              </motion.div>
              <motion.div variants={{ hidden: { opacity: 0 }, show: { opacity: 1 } }} className="lp-footnote mono">
                <span className="lp-avatars">
                  <i>◎</i>
                  <i>⌁</i>
                  <i>#</i>
                </span>
                <span>REAL SIMULATION. PLAIN WORDS. YOUR CALL.</span>
              </motion.div>
            </motion.div>

            <motion.div
              className="lp-visual"
              initial={{ opacity: 0, y: 30, rotate: 1 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ duration: 0.75, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="lp-visual-note">
                one bad signature,
                <br />
                caught before it counts.
              </span>
              <GuardComposition />
              <div className="lp-visual-meta mono">
                <span>01 — THE SIMULATE → BLOCK LOOP</span>
                <span>INTERACTIVE PROTOTYPE</span>
              </div>
            </motion.div>
          </section>

          <div className="lp-signal" aria-label="Product signals">
            <div className="lp-signal-track">
              <span className="lp-signal-item">
                <ShieldCheck size={15} strokeWidth={2.25} />
                <span>SIMULATE → EXPLAIN → SIGN</span>
              </span>
              <span className="lp-signal-sep" aria-hidden="true" />
              <span className="lp-signal-item">
                <FileSearch size={15} strokeWidth={2.25} />
                <span>SCOUT SCAN</span>
              </span>
              <span className="lp-signal-sep" aria-hidden="true" />
              <span className="lp-signal-item">
                <KeyRound size={15} strokeWidth={2.25} />
                <span>DECOY PINS</span>
              </span>
              <span className="lp-signal-sep" aria-hidden="true" />
              <span className="lp-signal-item">
                <EyeOff size={15} strokeWidth={2.25} />
                <span>CONFIDENTIAL SEND</span>
              </span>
              <span className="lp-signal-sep" aria-hidden="true" />
              <span className="lp-signal-item">
                <span className="lp-signal-diamond" aria-hidden="true" />
                <span>ON SOLANA</span>
              </span>
            </div>
          </div>

          <section className="lp-features lp-width" id="how-it-works">
            <div className="lp-section-heading">
              <p className="lp-eyebrow mono">FOUR THINGS SCOUT DOES BEFORE YOU SIGN.</p>
              <h2>
                AI finds and explains.
                <br />
                <span>Simulation proves.</span>
              </h2>
              <p>Every claim in the app is backed by something you can re-run.</p>
            </div>
            <div className="lp-feature-list">
              {features.map(({ number, label, icon: Icon, title, copy, note, to }, i) => (
                <motion.article
                  key={number}
                  className="lp-feature"
                  initial={{ opacity: 0, x: 46 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.45 }}
                  transition={{ duration: 0.55, delay: i * 0.05 }}
                >
                  <div className="lp-feature-number mono">{number}</div>
                  <div className="lp-feature-icon">
                    <Icon size={27} />
                  </div>
                  <div>
                    <p className="mono">{label}</p>
                    <h3>{title}</h3>
                    <p>{copy}</p>
                    <div className="lp-feature-foot">
                      <span className="lp-note mono">{note}</span>
                      <Link to={to} className="lp-text-link">
                        Open screen <ArrowUpRight size={14} />
                      </Link>
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          </section>

          <section className="lp-privacy" id="privacy">
            <div className="lp-privacy-inner lp-width">
              <div className="lp-privacy-copy">
                <p className="lp-eyebrow mono">
                  <LockKeyhole size={14} /> CONFIDENTIAL, HONESTLY
                </p>
                <h2>
                  Hide the amount.
                  <br />
                  <span>
                    Not the
                    <br />
                    fine print.
                  </span>
                </h2>
                <p>
                  Token-2022 confidential transfers encrypt how much you sent. Zero-knowledge proofs are
                  generated on your device; only the ciphertext and the proof go on chain.
                </p>
                <Link to="/confidential" className="lp-text-link">
                  Try confidential send <ArrowUpRight size={17} />
                </Link>
                <div className="lp-caveat">
                  <ShieldCheck size={20} />
                  <span>Sender, receiver and timing stay public. Scout never claims otherwise.</span>
                </div>
              </div>
              <div className="lp-visibility">
                <div className="lp-visibility-top mono">
                  SAME TRANSFER. DIFFERENT VIEWER.
                  <ArrowDownLeft size={21} />
                </div>
                <div className="lp-switch" role="group" aria-label="Transfer visibility preview">
                  <button className={view === 'public' ? 'is-active' : ''} aria-pressed={view === 'public'} onClick={() => setView('public')}>
                    <Eye size={15} /> Public explorer
                  </button>
                  <button className={view === 'you' ? 'is-active' : ''} aria-pressed={view === 'you'} onClick={() => setView('you')}>
                    <LockKeyhole size={15} /> You & recipient
                  </button>
                </div>
                <div className="lp-receipt">
                  <div className="lp-receipt-heading">
                    <span className="lp-receipt-mark">
                      <EyeOff size={26} />
                    </span>
                    <div>
                      <h3>Transfer sent.</h3>
                      <span className="mono">cUSD / DEMO–0042</span>
                    </div>
                    <ArrowUpRight size={22} />
                  </div>
                  <dl>
                    <div>
                      <dt>Status</dt>
                      <dd>
                        <span className="lp-status-dot" /> Confirmed <small>(sample)</small>
                      </dd>
                    </div>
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
                      <dd>{view === 'public' ? <span className="lp-redaction">ENCRYPTED</span> : '250.00 cUSD'}</dd>
                    </div>
                  </dl>
                  <div className="lp-receipt-bottom mono">
                    <LockKeyhole size={13} />
                    {view === 'public' ? 'AMOUNT IS CIPHERTEXT ON CHAIN.' : 'DECRYPTED LOCALLY WITH YOUR KEY.'}
                  </div>
                </div>
                <p className="lp-visibility-note">
                  Concept preview on a test mint. Confidential transfers hide the amount, not the parties.
                </p>
              </div>
            </div>
          </section>

          <section className="lp-faq lp-width" id="questions">
            <div>
              <p className="lp-eyebrow mono">A FEW THINGS TO KNOW</p>
              <h2>
                The fine print.
                <br />
                <span>In plain English.</span>
              </h2>
            </div>
            <div className="lp-faq-list">
              {faqs.map(([q, a]) => (
                <details key={q}>
                  <summary>
                    {q}
                    <Plus size={19} />
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </section>

          <section className="lp-cta lp-width">
            <div className="lp-cta-mark">
              <ScanSearch size={34} />
            </div>
            <p className="mono">EVERY SIGNATURE DESERVES A SECOND LOOK.</p>
            <h2>
              Look first.
              <br />
              <span>Sign second.</span>
              <ArrowUpRight className="lp-cta-arrow" />
            </h2>
            <Link to="/wallet" className="lp-btn lp-btn-hard">
              Take it for a spin <ArrowUpRight size={17} />
            </Link>
            <span className="lp-cta-note mono">PREVIEW UI · SAMPLE DATA · DEVNET</span>
          </section>
        </main>

        <footer className="lp-footer lp-width">
          <Brand />
          <p>Made for people who read before they sign.</p>
          <a href="#main" className="mono">
            BACK TO TOP <ArrowUpRight size={14} />
          </a>
          <span className="lp-footer-bottom mono">
            © 2026 SCOUT / WALLET <span>SOLANA DEV3PACK · INTERACTIVE DEMO</span>
          </span>
        </footer>
      </div>
    </MotionConfig>
  )
}
