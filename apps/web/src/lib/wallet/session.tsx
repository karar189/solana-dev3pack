import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Keypair, VersionedTransaction } from '@solana/web3.js'
import { keypairForPin } from '../keys/derive'
import { hasVault, openMnemonic, sealMnemonic, wipeVault } from '../keys/vault'
import type { Bucket, ScanReport } from '../api/client'

export type VaultStatus = 'loading' | 'no-vault' | 'locked' | 'unlocked'

export type PendingRequest = {
  tx: VersionedTransaction
  blockhash: string
  lastValidBlockHeight: number
  title: string
  origin: string
  /** Where to go once the request is signed or blocked. */
  returnTo: string
}

type Stats = { guarded: number; blocked: number }

/** One signature request a site made, after Scout simulated it. */
export type SiteRequest = {
  at: number
  title: string
  verdict: Bucket
  headline: string
  outcome: 'signed' | 'blocked'
  signature?: string
}

export type SiteRecord = {
  origin: string
  url: string
  scan: ScanReport | null
  scanError: string | null
  connected: boolean
  requests: SiteRequest[]
  updatedAt: number
}

type Session = {
  status: VaultStatus
  keypair: Keypair | null
  pending: PendingRequest | null
  stats: Stats
  createVault: (mnemonic: string) => Promise<void>
  unlock: (pin: string) => Promise<Keypair>
  lock: () => void
  removeWallet: () => Promise<void>
  requestSignature: (req: PendingRequest) => void
  clearPending: () => void
  recordGuard: (outcome: 'signed' | 'blocked') => void
  sites: Record<string, SiteRecord>
  updateSite: (origin: string, url: string, patch: (s: SiteRecord) => Partial<SiteRecord>) => void
}

const Ctx = createContext<Session | null>(null)

const statsKey = (addr: string) => `scout:stats:${addr}`

function readStats(addr: string | undefined): Stats {
  if (!addr) return { guarded: 0, blocked: 0 }
  try {
    return { guarded: 0, blocked: 0, ...JSON.parse(localStorage.getItem(statsKey(addr)) ?? '{}') }
  } catch {
    return { guarded: 0, blocked: 0 }
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<VaultStatus>('loading')
  const [keypair, setKeypair] = useState<Keypair | null>(null)
  const [pending, setPending] = useState<PendingRequest | null>(null)
  const [stats, setStats] = useState<Stats>({ guarded: 0, blocked: 0 })
  const [sites, setSites] = useState<Record<string, SiteRecord>>({})

  const updateSite = useCallback((origin: string, url: string, patch: (s: SiteRecord) => Partial<SiteRecord>) => {
    setSites((all) => {
      const prev: SiteRecord = all[origin] ?? { origin, url, scan: null, scanError: null, connected: false, requests: [], updatedAt: 0 }
      return { ...all, [origin]: { ...prev, url, ...patch(prev), updatedAt: Date.now() } }
    })
  }, [])

  useEffect(() => {
    hasVault()
      .then((v) => setStatus(v ? 'locked' : 'no-vault'))
      .catch(() => setStatus('no-vault'))
  }, [])

  const createVault = useCallback(async (mnemonic: string) => {
    await sealMnemonic(mnemonic)
    setKeypair(null)
    setStatus('locked')
  }, [])

  const unlock = useCallback(async (pin: string) => {
    const mnemonic = await openMnemonic()
    const kp = await keypairForPin(mnemonic, pin)
    setKeypair(kp)
    setSites({})
    setStats(readStats(kp.publicKey.toBase58()))
    setStatus('unlocked')
    return kp
  }, [])

  const lock = useCallback(() => {
    setKeypair(null)
    setPending(null)
    setSites({})
    setStatus((s) => (s === 'no-vault' ? s : 'locked'))
  }, [])

  const removeWallet = useCallback(async () => {
    await wipeVault()
    setKeypair(null)
    setPending(null)
    setStatus('no-vault')
  }, [])

  const recordGuard = useCallback(
    (outcome: 'signed' | 'blocked') => {
      const addr = keypair?.publicKey.toBase58()
      if (!addr) return
      setStats((s) => {
        const next = { guarded: s.guarded + 1, blocked: s.blocked + (outcome === 'blocked' ? 1 : 0) }
        localStorage.setItem(statsKey(addr), JSON.stringify(next))
        return next
      })
    },
    [keypair],
  )

  const value = useMemo<Session>(
    () => ({
      status,
      keypair,
      pending,
      stats,
      createVault,
      unlock,
      lock,
      removeWallet,
      requestSignature: setPending,
      clearPending: () => setPending(null),
      recordGuard,
      sites,
      updateSite,
    }),
    [status, keypair, pending, stats, createVault, unlock, lock, removeWallet, recordGuard, sites, updateSite],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSession() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useSession must be used inside SessionProvider')
  return s
}
