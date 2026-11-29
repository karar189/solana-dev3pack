import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ArrowUpRight, FileSearch, Globe, Lock, LockOpen, MonitorX, RotateCw, ScanSearch, X } from 'lucide-react'
import { VersionedTransaction } from '@solana/web3.js'
import { pageMotion } from '../../lib/motion'
import { Status } from '../../components/ui/PageHeading'
import { GuardReview, type ReviewRequest } from '../../components/signing/GuardReview'
import { useSession } from '../../lib/wallet/session'
import { scanSite } from '../../lib/api/client'
import { connection } from '../../lib/solana/connection'

const DEFAULT_URL = import.meta.env.VITE_BAIT_URL ?? 'http://127.0.0.1:5175/'

type BridgeMessage = { scout: 'v1'; id: number; method: string; params?: { transaction?: string } }

type Sheet =
  | { kind: 'connect'; id: number }
  | { kind: 'sign'; id: number; request: ReviewRequest }
  | null

function normalizeUrl(input: string) {
  const s = input.trim()
  if (!s) return null
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`)
    return u.protocol === 'http:' || u.protocol === 'https:' ? u : null
  } catch {
    return null
  }
}

function fromBase64(b64: string) {
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
}

/** dApp browser: scan first, then act as the site's wallet over a postMessage bridge. */
export function BrowserScreen() {
  const { keypair, sites, updateSite, recordGuard } = useSession()
  const user = keypair!.publicKey
  const frameRef = useRef<HTMLIFrameElement>(null)
  const [input, setInput] = useState(DEFAULT_URL)
  const [page, setPage] = useState<URL | null>(null)
  const [scanning, setScanning] = useState(false)
  const [sheet, setSheet] = useState<Sheet>(null)
  const [frameKey, setFrameKey] = useState(0)
  const [urlError, setUrlError] = useState<string | null>(null)

  const origin = page?.origin ?? null
  const sheetOpen = useRef(false)
  useEffect(() => {
    sheetOpen.current = sheet !== null
  }, [sheet])
  const site = origin ? sites[origin] : undefined

  const runScan = useCallback(
    async (u: URL) => {
      setScanning(true)
      updateSite(u.origin, u.href, () => ({ scanError: null }))
      try {
        const report = await scanSite(u.href, user.toBase58())
        updateSite(u.origin, u.href, () => ({ scan: report, scanError: null }))
      } catch (e) {
        updateSite(u.origin, u.href, () => ({ scanError: e instanceof Error ? e.message : 'Scan failed.' }))
      } finally {
        setScanning(false)
      }
    },
    [updateSite, user],
  )

  const open = (e?: React.FormEvent) => {
    e?.preventDefault()
    const u = normalizeUrl(input)
    if (!u) return setUrlError('Enter a web address.')
    setUrlError(null)
    setSheet(null)
    setPage(u)
    setInput(u.href)
    setFrameKey((k) => k + 1)
    void runScan(u)
  }

  const reply = useCallback(
    (id: number, payload: { result?: unknown; error?: string }) => {
      if (!origin) return
      frameRef.current?.contentWindow?.postMessage({ scout: 'v1', id, ...payload }, origin)
    },
    [origin],
  )

  // The bridge. Only the framed page, from the origin we loaded, may talk to us.
  useEffect(() => {
    if (!origin) return
    const onMessage = async (event: MessageEvent) => {
      if (event.source !== frameRef.current?.contentWindow || event.origin !== origin) return
      const msg = event.data as BridgeMessage
      if (!msg || msg.scout !== 'v1' || typeof msg.id !== 'number') return
      if (sheetOpen.current) return reply(msg.id, { error: 'Another request is waiting for you in Scout.' })

      if (msg.method === 'connect') {
        if (sites[origin]?.connected) return reply(msg.id, { result: { publicKey: user.toBase58() } })
        return setSheet({ kind: 'connect', id: msg.id })
      }

      if (msg.method === 'signAndSendTransaction') {
        if (!sites[origin]?.connected) return reply(msg.id, { error: 'Connect first.' })
        try {
          const tx = VersionedTransaction.deserialize(fromBase64(msg.params?.transaction ?? ''))
          if (!tx.message.staticAccountKeys[0]?.equals(user)) {
            return reply(msg.id, { error: 'Fee payer is not this wallet.' })
          }
          // The site picked the blockhash; it stays valid for ~150 blocks.
          const lastValidBlockHeight = (await connection.getBlockHeight()) + 150
          setSheet({
            kind: 'sign',
            id: msg.id,
            request: {
              tx,
              blockhash: tx.message.recentBlockhash,
              lastValidBlockHeight,
              title: `Request from ${new URL(origin).host}`,
              origin: new URL(origin).host,
            },
          })
        } catch {
          reply(msg.id, { error: 'Scout could not read that transaction.' })
        }
        return
      }

      reply(msg.id, { error: `Unsupported method: ${msg.method}` })
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [origin, sites, user, reply])

  const scan = site?.scan
  const host = page?.host

  return (
    <motion.section {...pageMotion}>
      <form className="sc-card" onSubmit={open} style={{ marginBottom: 14 }}>
        <div className="sc-urlbar">
          {page?.protocol === 'https:' ? <Lock size={13} /> : <LockOpen size={13} />}
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label="Address"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            inputMode="url"
          />
          <button type="submit" className="sc-icon-plain" aria-label="Open">
            {page ? <RotateCw size={14} /> : <ArrowUpRight size={14} />}
          </button>
        </div>
        <div className="sc-scanbar">
          {!page ? (
            <span>
              <Globe size={13} /> Open a site. Scout scans it before you connect.
            </span>
          ) : scanning ? (
            <span>
              <ScanSearch size={13} className="sc-pulse" /> Scanning {host}…
            </span>
          ) : site?.scanError ? (
            <span className="sc-neg">{site.scanError}</span>
          ) : scan ? (
            <>
              <Status tone={scan.verdict}>
                {scan.counts.caution} caution · {scan.counts.safe} safe
              </Status>
              <Link to="/report" className="sc-text-link">
                <FileSearch size={12} /> Report
              </Link>
            </>
          ) : null}
          {site?.connected ? <span className="sc-connected">● connected</span> : null}
        </div>
      </form>
      {urlError ? <p className="sc-neg" style={{ fontSize: 12, marginBottom: 10 }}>{urlError}</p> : null}

      {!page ? (
        <div className="sc-panel" style={{ fontSize: 12, lineHeight: 1.7 }}>
          The demo bait site runs at <span className="mono">{DEFAULT_URL}</span> (<span className="mono">npm run dev:bait</span>).
          Its “Claim rewards” button is a hidden drain — open it and try.
        </div>
      ) : scan && scan.framable === false ? (
        <div className="sc-frame sc-frame-blocked">
          <MonitorX size={30} />
          <strong>{host} can’t be shown inside Scout.</strong>
          <p>
            It blocks being embedded in another page (an <span className="mono">X-Frame-Options</span> /{' '}
            <span className="mono">frame-ancestors</span> header), like most live sites. Scout still scanned it
            server-side — the verdict and findings on the right are real.
          </p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Link to="/report" className="sc-btn sc-btn-hard">
              <FileSearch size={14} /> See the report
            </Link>
            <a href={page.href} target="_blank" rel="noreferrer" className="sc-btn sc-btn-outline">
              Open in a new tab <ArrowUpRight size={14} />
            </a>
          </div>
          <p className="sc-frame-note">
            Live connect & sign in this browser work on sites built for Scout’s wallet bridge — try the demo bait
            site at <span className="mono">{DEFAULT_URL}</span>.
          </p>
        </div>
      ) : (
        <div className="sc-frame">
          <iframe
            key={frameKey}
            ref={frameRef}
            src={page.href}
            title={`Site: ${host}`}
            sandbox="allow-scripts allow-same-origin allow-forms"
            referrerPolicy="no-referrer"
          />
        </div>
      )}

      <AnimatePresence>
        {sheet ? (
          <motion.div className="sc-sheet" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div
              className="sc-sheet-panel"
              initial={{ y: 40 }}
              animate={{ y: 0 }}
              exit={{ y: 40 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            >
              <div className="sc-sheet-grip" />
              {sheet.kind === 'connect' && origin ? (
                <div style={{ display: 'grid', gap: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <p className="sc-eyebrow" style={{ margin: 0 }}>
                      Connection request
                    </p>
                    <button
                      className="sc-icon-plain"
                      aria-label="Reject"
                      onClick={() => {
                        reply(sheet.id, { error: 'User rejected the connection.' })
                        setSheet(null)
                      }}
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <h2 style={{ fontSize: 24, fontWeight: 500, letterSpacing: -1 }}>{host} wants to see your address.</h2>
                  {scan ? (
                    <div className={`sc-verdict ${scan.verdict === 'safe' ? 'is-safe' : ''}`}>
                      <span className="sc-verdict-mark">
                        <FileSearch size={16} />
                      </span>
                      <div>
                        <strong style={{ fontSize: 15 }}>{scan.header}</strong>
                        <p>Connecting shares your public address only. Every signature will still be simulated.</p>
                      </div>
                    </div>
                  ) : (
                    <p className="sc-panel" style={{ fontSize: 12 }}>
                      {scanning ? 'The scan is still running.' : 'This site has not been scanned.'} Connecting shares your
                      public address only.
                    </p>
                  )}
                  <div style={{ display: 'flex', gap: 12 }}>
                    <button
                      className="sc-btn sc-btn-outline"
                      style={{ flex: 1 }}
                      onClick={() => {
                        reply(sheet.id, { error: 'User rejected the connection.' })
                        setSheet(null)
                      }}
                    >
                      Reject
                    </button>
                    <button
                      className="sc-btn sc-btn-hard"
                      style={{ flex: 1 }}
                      onClick={() => {
                        updateSite(origin, page!.href, () => ({ connected: true }))
                        reply(sheet.id, { result: { publicKey: user.toBase58() } })
                        setSheet(null)
                      }}
                    >
                      Connect
                    </button>
                  </div>
                </div>
              ) : null}

              {sheet.kind === 'sign' && origin ? (
                <GuardReview
                  key={sheet.id}
                  request={sheet.request}
                  keypair={keypair!}
                  site={scan}
                  onSigned={(signature, outcome) => {
                    recordGuard('signed')
                    updateSite(origin, page!.href, (s) => ({
                      requests: [{ at: Date.now(), title: 'Signature request', ...outcome, outcome: 'signed', signature }, ...s.requests],
                    }))
                    reply(sheet.id, { result: { signature } })
                    setSheet(null)
                  }}
                  onBlocked={(outcome) => {
                    recordGuard('blocked')
                    if (outcome) {
                      updateSite(origin, page!.href, (s) => ({
                        requests: [{ at: Date.now(), title: 'Signature request', ...outcome, outcome: 'blocked' }, ...s.requests],
                      }))
                    }
                    reply(sheet.id, { error: 'Blocked by Scout.' })
                    setSheet(null)
                  }}
                />
              ) : null}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.section>
  )
}
