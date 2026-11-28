import { motion } from 'framer-motion'
import { motionDefaults } from '../../lib/motion'

/** Scaffold: seed setup + decoy PIN guidance. */
export function OnboardingScreen() {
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
      <h1 className="text-3xl font-semibold">Onboarding</h1>
      <p className="text-[var(--scout-muted)]">
        Scaffold only. Seed phrase, PIN-as-passphrase wallets, and Keystore
        encryption land here.
      </p>
    </motion.section>
  )
}
