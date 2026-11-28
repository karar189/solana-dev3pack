import { motion } from 'framer-motion'
import { motionDefaults } from '../../lib/motion'

/** Scaffold: dApp browser + injected wallet provider. */
export function BrowserScreen() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={motionDefaults}
      className="max-w-xl space-y-3"
    >
      <p className="text-xs uppercase tracking-[0.2em] text-[var(--scout-muted)]">
        Feature 2 · Scout scan
      </p>
      <h1 className="text-3xl font-semibold">dApp browser</h1>
      <p className="text-[var(--scout-muted)]">
        Scaffold only. WebView / iframe shell, Wallet Standard injection, and
        scout-pass trigger before first signature.
      </p>
    </motion.section>
  )
}
