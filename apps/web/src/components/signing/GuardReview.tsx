import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, FileSearch, OctagonAlert, ShieldCheck, UserRoundCog } from 'lucide-react'
import type { Keypair, VersionedTransaction } from '@solana/web3.js'
import { Status } from '../ui/PageHeading'
import { formatUnits, guardTransaction, type Bucket, type Finding, type GuardResult } from '../../lib/solana/guard'
import { connection, shortAddress } from '../../lib/solana/connection'
import type { ScanReport } from '../../lib/api/client'

const CONFIRM_PHRASE = 'I understand'
const icons = { safe: CheckCircle2, caution: AlertTriangle, danger: OctagonAlert } as const
const order: Record<Bucket, number> = { safe: 0, caution: 1, danger: 2 }
const verdictCopy: Record<Bucket, string> = {
  safe: 'Looks safe to sign.',
  caution: 'Read this before you sign.',
  danger: 'Blocked by default.',
}

export type ReviewRequest = {
  tx: VersionedTransaction
  blockhash: string
  lastValidBlockHeight: number
  title: string
  origin: string
}

export type ReviewOutcome = { verdict: Bucket; headline: string }

/** Findings that only exist because we scanned the site before this request. */
function siteContext(tx: VersionedTransaction, user: string, site: ScanReport): Finding[] {
  const out: Finding[] = []
  const keys = tx.message.staticAccountKeys
  const scanned = new Set(site.addresses.map((a) => a.address))
  const destinations = keys
    .filter((k, i) => tx.message.isAccountWritable(i) && k.toBase58() !== user)
    .map((k) => k.toBase58())
  const hardcoded = destinations.filter((d) => scanned.has(d))
  if (hardcoded.length) {
    out.push({
      bucket: 'caution',
      title: 'Sends to an address hard-coded in the site’s code.',
      detail: `${hardcoded.map((a) => shortAddress(a)).join(', ')} — found by the site scan.`,
    })
  }
  const KNOWN = new Set([
    '11111111111111111111111111111111',
    'ComputeBudget111111111111111111111111111111',
    'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
    'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb',
    'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL',
    'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr',
  ])
  const drift = [...new Set(tx.message.compiledInstructions.map((ix) => keys[ix.programIdIndex].toBase58()))].filter(
    (p) => !KNOWN.has(p) && !scanned.has(p),
  )
  if (drift.length) {
    out.push({
      bucket: 'caution',
      title: 'Calls a program the site scan did not see.',
      detail: `${drift.map((p) => shortAddress(p)).join(', ')} — the site’s code changed or loads it from elsewhere.`,
    })
  }
  return out
}

/**
 * Simulate → explain → sign or block. Mount with a `key` per request.
 * Danger needs the typed phrase; a failing simulation cannot be signed.
 */
export function GuardReview({
  request,
  keypair,
  site,
  onSigned,
  onBlocked,
}: {
  request: ReviewRequest
  keypair: Keypair
  site?: ScanReport | null
  onSigned: (signature: string, outcome: ReviewOutcome) => void
  onBlocked: (outcome: ReviewOutcome | null) => void
}) {
  const user = keypair.publicKey
  const [result, setResult] = useState<GuardResult | null>(null)
  const [simError, setSimError] = useState<string | null>(null)
  const [typed, setTyped] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    guardTransaction(request.tx, user)
      .then((r) => !cancelled && setResult(r))
      .catch((e) => !cancelled && setSimError(e instanceof Error ? e.message : 'Simulation failed.'))
    return () => {
      cancelled = true
    }
  }, [request, user])

  const context = useMemo(
    () => (site ? siteContext(request.tx, user.toBase58(), site) : []),
    [site, request, user],
  )
  const findings = result ? [...context, ...result.findings] : []
  const verdict: Bucket | null = result
    ? findings.reduce<Bucket>((v, f) => (order[f.bucket] > order[v] ? f.bucket : v), result.verdict)
    : null
  const headline = result
    ? (findings.find((f) => f.bucket === verdict && result.findings.includes(f))?.title ??
      findings.find((f) => f.bucket === verdict)?.title ??
      result.headline)
    : ''
  const outcome = verdict ? { verdict, headline } : null
  const simulating = !result && !simError
  const needsPhrase = verdict === 'danger'
  const canSign =
    !!result && !result.simError && !sending && (!needsPhrase || typed.trim().toLowerCase() === CONFIRM_PHRASE.toLowerCase())
  const VerdictIcon = verdict ? icons[verdict] : ShieldCheck

  const sign = async () => {
    if (!outcome) return
    setSending(true)
    setSendError(null)
    try {
      request.tx.sign([keypair])
      const sig = await connection.sendTransaction(request.tx, { maxRetries: 3 })
      await connection.confirmTransaction(
        { signature: sig, blockhash: request.blockhash, lastValidBlockHeight: request.lastValidBlockHeight },
        'confirmed',
      )
      onSigned(sig, outcome)
    } catch (e) {
      setSendError(e instanceof Error ? e.message : 'Sending failed.')
      setSending(false)
    }
  }

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <p className="sc-eyebrow" style={{ margin: 0 }}>
          {request.origin}
        </p>
        {verdict ? <Status tone={verdict}>{verdictCopy[verdict]}</Status> : <Status>simulating</Status>}
      </div>

      <div className={`sc-verdict ${verdict === 'danger' ? 'is-danger' : verdict === 'safe' ? 'is-safe' : ''}`}>
        <span className="sc-verdict-mark">
          <VerdictIcon size={18} />
        </span>
        <div>
          <strong>{simulating ? 'Simulating on devnet…' : result ? headline : 'Could not simulate.'}</strong>
          <p>
            {simulating
              ? `“${request.title}” is running against current chain state.`
              : result
                ? `“${request.title}” · slot ${result.slot.toLocaleString()} · fee ${formatUnits(BigInt(result.feeLamports), 9)} SOL`
                : simError}
          </p>
        </div>
      </div>

      {site ? (
        <div className="sc-panel" style={{ display: 'flex', gap: 10, fontSize: 11, lineHeight: 1.6 }}>
          <FileSearch size={15} style={{ flexShrink: 0, color: 'var(--purple)' }} />
          <span>
            <strong>Site scan:</strong> {site.header}
          </span>
        </div>
      ) : null}

      {result ? (
        <div className="sc-card">
          <div className="sc-card-head">
            <span className="sc-live-dot" />
            BALANCE & OWNERSHIP DIFF
            <span>{result.programs.join(' · ')}</span>
          </div>
          <div className="sc-card-body">
            <dl className="sc-diff">
              {result.diffs.length === 0 && result.ownerChanges.length === 0 ? (
                <div>
                  <dt>No balance changes</dt>
                  <dd>—</dd>
                </div>
              ) : null}
              {result.diffs.map((d) => {
                const delta = d.after - d.before
                return (
                  <div key={d.label}>
                    <dt>{d.label}</dt>
                    <dd className={delta < 0n ? 'sc-neg' : delta > 0n ? 'sc-pos' : ''}>
                      {delta > 0n ? '+' : ''}
                      {formatUnits(delta, d.decimals)}
                    </dd>
                  </div>
                )
              })}
              {result.ownerChanges.map((o) => (
                <div key={o.account}>
                  <dt>
                    <UserRoundCog size={14} /> Owner of {shortAddress(o.account)}
                  </dt>
                  <dd className="sc-neg">→ {shortAddress(o.to)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      ) : null}

      {findings.length ? (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }} className="sc-bucket">
          {findings.map((f, i) => {
            const Icon = icons[f.bucket]
            return (
              <li key={i}>
                <Icon size={14} style={{ color: `var(--scout-${f.bucket})` }} />
                <span>
                  {f.title}
                  <small>{f.detail}</small>
                </span>
              </li>
            )
          })}
        </ul>
      ) : null}

      {needsPhrase ? (
        <div className="sc-field">
          <label htmlFor="confirm">Type “{CONFIRM_PHRASE}” to sign anyway</label>
          <input
            id="confirm"
            className="sc-input"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={CONFIRM_PHRASE}
            autoComplete="off"
          />
        </div>
      ) : null}

      {sendError ? <p className="sc-neg" style={{ fontSize: 12 }}>{sendError}</p> : null}

      <div style={{ display: 'flex', gap: 12 }}>
        <button
          className="sc-btn sc-btn-secondary sc-btn-hard"
          style={{ flex: 1 }}
          onClick={() => onBlocked(outcome)}
          disabled={sending}
        >
          Block
        </button>
        <button
          className={`sc-btn ${verdict === 'danger' ? 'sc-btn-danger' : ''}`}
          disabled={!canSign}
          style={{ flex: 1 }}
          onClick={() => void sign()}
        >
          {sending ? 'Sending…' : verdict === 'danger' ? 'Sign anyway' : 'Sign'}
        </button>
      </div>
    </div>
  )
}
