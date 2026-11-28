import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import gsap from 'gsap'
import { AlertTriangle, CheckCircle2, Info, OctagonAlert } from 'lucide-react'
import { pageMotion } from '../../lib/motion'
import { PageHeading, Status } from '../../components/ui/PageHeading'

type Tone = 'safe' | 'caution' | 'danger'

const buckets: { tone: Tone; label: string; icon: typeof CheckCircle2; items: { text: string; source: string }[] }[] = [
  {
    tone: 'safe',
    label: 'Safe',
    icon: CheckCircle2,
    items: [
      { text: 'Uses the SPL Token program for transfers.', source: 'program · TokenkegQ…' },
      { text: 'Domain registered for more than one year.', source: 'crawl · whois' },
    ],
  },
  {
    tone: 'caution',
    label: 'Caution',
    icon: AlertTriangle,
    items: [
      { text: 'Program is upgradeable by a single key.', source: 'program · upgrade authority' },
      { text: 'Asks to connect before showing any content.', source: 'crawl · first paint' },
    ],
  },
  {
    tone: 'danger',
    label: 'Danger',
    icon: OctagonAlert,
    items: [
      { text: 'Can move every token in your account in one instruction.', source: 'fuzzer · bait_stake::claim' },
    ],
  },
]

/** Three-bucket scan report UI. */
export function ReportScreen() {
  const bucketsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!bucketsRef.current) return
    const tween = gsap.from(bucketsRef.current.children, {
      opacity: 0,
      y: 16,
      stagger: 0.08,
      duration: 0.45,
      ease: 'power2.out',
    })
    return () => {
      tween.revert()
    }
  }, [])

  return (
    <motion.section {...pageMotion}>
      <PageHeading
        eyebrow="Feature 2 · Report"
        title="Scan report"
        lede="Classification rules live in code. The language model only writes the sentences you read."
        action={<Status tone="danger">1 danger · 2 caution</Status>}
      />

      <div className="sc-card" style={{ marginBottom: 44 }}>
        <div className="sc-card-head">
          <span className="sc-live-dot" />
          BAIT-SITE.LOCAL · SCANNED 12s AGO
          <span>REPORT #A41F</span>
        </div>
        <div className="sc-card-body" style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
          <span className="sc-verdict-mark">
            <OctagonAlert size={18} />
          </span>
          <p
            style={{
              fontFamily: 'Space Grotesk Variable, sans-serif',
              fontSize: 'clamp(20px, 2vw, 27px)',
              letterSpacing: -1,
              lineHeight: 1.25,
            }}
          >
            This site's program <span style={{ color: 'var(--purple)' }}>can</span> drain every token in your
            wallet with a single signature.
          </p>
        </div>
      </div>

      <div ref={bucketsRef} className="sc-buckets">
        {buckets.map(({ tone, label, icon: Icon, items }) => (
          <div className="sc-bucket" key={tone}>
            <div className="sc-bucket-top">
              <span>{label.toUpperCase()}</span>
              <Status tone={tone}>{items.length} found</Status>
            </div>
            <h3 style={{ color: `var(--scout-${tone})` }}>
              <Icon size={18} /> {label}
            </h3>
            <ul>
              {items.map((item) => (
                <li key={item.text}>
                  <Icon size={14} style={{ color: `var(--scout-${tone})` }} />
                  <span>
                    {item.text}
                    <small>{item.source}</small>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <p className="sc-note">
        <Info size={14} />
        Scout reports what a program can do, never whether its authors are malicious. Every danger
        finding is backed by a simulated transaction.
      </p>
    </motion.section>
  )
}
