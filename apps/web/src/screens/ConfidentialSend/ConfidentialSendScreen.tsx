import { motion } from 'framer-motion'
import { motionDefaults } from '../../lib/motion'

/** Scaffold: Token-2022 confidential transfer UI. */
export function ConfidentialSendScreen() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={motionDefaults}
      className="max-w-xl space-y-3"
    >
      <p className="text-xs uppercase tracking-[0.2em] text-[var(--scout-muted)]">
        Feature 4 · Confidential send
      </p>
      <h1 className="text-3xl font-semibold">Confidential send</h1>
      <p className="text-[var(--scout-muted)]">
        Scaffold only. Configure, deposit, apply pending, transfer, withdraw.
        Amount hidden; sender and receiver visible.
      </p>
    </motion.section>
  )
}
