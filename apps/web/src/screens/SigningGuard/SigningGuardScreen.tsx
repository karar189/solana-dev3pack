import { motion } from 'framer-motion'
import { motionDefaults } from '../../lib/motion'

/** Scaffold: simulate → explain → approve / block. */
export function SigningGuardScreen() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={motionDefaults}
      className="max-w-xl space-y-3"
    >
      <p className="text-xs uppercase tracking-[0.2em] text-[var(--scout-muted)]">
        Feature 1 · Signing guard
      </p>
      <h1 className="text-3xl font-semibold">Signing guard</h1>
      <p className="text-[var(--scout-muted)]">
        Scaffold only. Balance/ownership diffs, scout-pass drift check,
        Lighthouse assertions, typed confirm for danger.
      </p>
    </motion.section>
  )
}
