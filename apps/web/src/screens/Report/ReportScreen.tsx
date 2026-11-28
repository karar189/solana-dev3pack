import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import gsap from 'gsap'
import { motionDefaults } from '../../lib/motion'

/** Scaffold: three-bucket scan report UI. */
export function ReportScreen() {
  const bucketsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!bucketsRef.current) return
    gsap.from(bucketsRef.current.children, {
      opacity: 0,
      y: 16,
      stagger: 0.08,
      duration: 0.45,
      ease: 'power2.out',
    })
  }, [])

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={motionDefaults}
      className="max-w-2xl space-y-6"
    >
      <div className="space-y-3">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--scout-muted)]">
          Feature 2 · Report
        </p>
        <h1 className="text-3xl font-semibold">Scan report</h1>
        <p className="text-[var(--scout-muted)]">
          Scaffold only. Header sentence + safe / caution / danger buckets.
          Classification rules stay in code; LLM only writes copy.
        </p>
      </div>
      <div ref={bucketsRef} className="grid gap-3 sm:grid-cols-3">
        <Bucket label="Safe" tone="var(--scout-safe)" />
        <Bucket label="Caution" tone="var(--scout-caution)" />
        <Bucket label="Danger" tone="var(--scout-danger)" />
      </div>
    </motion.section>
  )
}

function Bucket({ label, tone }: { label: string; tone: string }) {
  return (
    <div
      className="rounded-lg border border-[var(--scout-line)] px-4 py-5"
      style={{ borderTopColor: tone, borderTopWidth: 2 }}
    >
      <div className="text-sm font-medium" style={{ color: tone }}>
        {label}
      </div>
      <p className="mt-2 text-xs text-[var(--scout-muted)]">Items TBD</p>
    </div>
  )
}
