import { motion } from 'framer-motion'
import { motionDefaults } from '../../lib/motion'

/** Scaffold: every PIN opens a different wallet. */
export function DecoyUnlockScreen() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={motionDefaults}
      className="max-w-xl space-y-3"
    >
      <p className="text-xs uppercase tracking-[0.2em] text-[var(--scout-muted)]">
        Feature 3 · Decoy PINs
      </p>
      <h1 className="text-3xl font-semibold">Unlock</h1>
      <p className="text-[var(--scout-muted)]">
        Scaffold only. No wrong-PIN screen — each PIN derives a valid wallet via
        BIP39 passphrase.
      </p>
    </motion.section>
  )
}
