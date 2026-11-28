import { motion } from 'framer-motion'
import { motionDefaults } from '../../lib/motion'

/** Scaffold: balances, plain send, avatar from address. */
export function WalletHomeScreen() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={motionDefaults}
      className="max-w-xl space-y-3"
    >
      <p className="text-xs uppercase tracking-[0.2em] text-[var(--scout-muted)]">
        Wallet shell
      </p>
      <h1 className="text-3xl font-semibold">Wallet home</h1>
      <p className="text-[var(--scout-muted)]">
        Scaffold only. Balance list, plain send, and address avatar go here.
      </p>
    </motion.section>
  )
}
