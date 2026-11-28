/** Motion helpers shared across screens. */
export const motionDefaults = {
  duration: 0.4,
  ease: [0.22, 1, 0.36, 1] as const,
}

export const pageMotion = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: motionDefaults,
}
