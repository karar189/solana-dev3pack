import {
  ComputeBudgetProgram,
  PublicKey,
  SystemProgram,
  TransactionMessage,
  VersionedTransaction,
  type AccountInfo,
  type TransactionInstruction,
} from '@solana/web3.js'
import { connection } from './connection'

export type Bucket = 'safe' | 'caution' | 'danger'

export type Finding = { bucket: Bucket; title: string; detail: string }

export type BalanceDiff = {
  label: string
  mint: string | null // null = SOL
  before: bigint
  after: bigint
  decimals: number
}

export type OwnerChange = { account: string; from: string; to: string; kind: 'token' | 'program' }

export type GuardResult = {
  verdict: Bucket
  headline: string
  findings: Finding[]
  diffs: BalanceDiff[]
  ownerChanges: OwnerChange[]
  feeLamports: number
  simError: string | null
  logs: string[]
  programs: string[]
  slot: number
}

const TOKEN = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'
const TOKEN_2022 = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'
const KNOWN_PROGRAMS: Record<string, string> = {
  [SystemProgram.programId.toBase58()]: 'System',
  [ComputeBudgetProgram.programId.toBase58()]: 'Compute budget',
  [TOKEN]: 'SPL Token',
  [TOKEN_2022]: 'Token-2022',
  ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL: 'Associated token',
  MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr: 'Memo',
}

type TokenState = { mint: string; owner: string; amount: bigint }

function parseToken(info: { owner: string; data: Uint8Array } | null): TokenState | null {
  if (!info || (info.owner !== TOKEN && info.owner !== TOKEN_2022) || info.data.length < 165) return null
  const d = info.data
  const view = new DataView(d.buffer, d.byteOffset, d.byteLength)
  return {
    mint: new PublicKey(d.slice(0, 32)).toBase58(),
    owner: new PublicKey(d.slice(32, 64)).toBase58(),
    amount: view.getBigUint64(64, true),
  }
}

type Snap = { lamports: bigint; owner: string; data: Uint8Array } | null

function fromRpc(a: AccountInfo<Uint8Array> | null): Snap {
  return a ? { lamports: BigInt(a.lamports), owner: a.owner.toBase58(), data: new Uint8Array(a.data) } : null
}

function b64(s: string) {
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
}

export async function buildTransaction(payer: PublicKey, instructions: TransactionInstruction[]) {
  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash()
  const message = new TransactionMessage({ payerKey: payer, recentBlockhash: blockhash, instructions }).compileToV0Message()
  return { tx: new VersionedTransaction(message), blockhash, lastValidBlockHeight }
}

/**
 * Simulate on devnet and compare account state before/after.
 * Classification is deterministic code — nothing here is guessed.
 */
export async function guardTransaction(tx: VersionedTransaction, user: PublicKey): Promise<GuardResult> {
  const msg = tx.message
  const keys = msg.staticAccountKeys
  const writable = keys.filter((_, i) => msg.isAccountWritable(i))
  const programs = [...new Set(msg.compiledInstructions.map((ix) => keys[ix.programIdIndex].toBase58()))]

  const [preInfos, sim, fee] = await Promise.all([
    connection.getMultipleAccountsInfo(writable),
    connection.simulateTransaction(tx, {
      sigVerify: false,
      replaceRecentBlockhash: true,
      accounts: { encoding: 'base64', addresses: writable.map((k) => k.toBase58()) },
    }),
    connection.getFeeForMessage(msg),
  ])

  const pre = preInfos.map(fromRpc)
  const post: Snap[] = (sim.value.accounts ?? []).map((a) =>
    a ? { lamports: BigInt(a.lamports), owner: a.owner, data: b64(a.data[0]) } : null,
  )
  const simError = sim.value.err ? JSON.stringify(sim.value.err) : null
  const me = user.toBase58()

  const diffs: BalanceDiff[] = []
  const ownerChanges: OwnerChange[] = []
  const findings: Finding[] = []

  // SOL on the user's own account
  const meIdx = writable.findIndex((k) => k.equals(user))
  if (meIdx >= 0 && !simError) {
    const before = pre[meIdx]?.lamports ?? 0n
    const after = post[meIdx]?.lamports ?? 0n
    diffs.push({ label: 'SOL', mint: null, before, after, decimals: 9 })
    const preOwner = pre[meIdx]?.owner
    const postOwner = post[meIdx]?.owner
    if (preOwner && postOwner && preOwner !== postOwner) {
      ownerChanges.push({ account: me, from: preOwner, to: postOwner, kind: 'program' })
    }
  }

  // Token accounts the user owned before or after
  writable.forEach((k, i) => {
    if (simError) return
    const a = parseToken(pre[i])
    const b = parseToken(post[i])
    if (!(a?.owner === me || b?.owner === me)) return
    const mint = (a ?? b)!.mint
    const before = a?.owner === me ? a.amount : 0n
    const after = b?.owner === me ? b.amount : 0n
    if (before !== after) diffs.push({ label: `${mint.slice(0, 4)}… token`, mint, before, after, decimals: 0 })
    if (a?.owner === me && b && b.owner !== me) {
      ownerChanges.push({ account: k.toBase58(), from: me, to: b.owner, kind: 'token' })
    }
  })

  // ---- Rules ----
  if (simError) {
    findings.push({ bucket: 'caution', title: 'This transaction would fail.', detail: `Simulation error: ${simError}` })
  }
  for (const oc of ownerChanges) {
    findings.push({
      bucket: 'danger',
      title: oc.kind === 'token' ? 'Hands control of a token account to someone else.' : 'Reassigns your main account to another program.',
      detail: `${oc.account.slice(0, 6)}… owner ${oc.from.slice(0, 6)}… → ${oc.to.slice(0, 6)}…`,
    })
  }
  const sol = diffs.find((d) => d.mint === null)
  if (sol && sol.before > 0n) {
    const lost = sol.before - sol.after
    const pct = Number((lost * 10000n) / sol.before) / 100
    if (sol.after * 20n <= sol.before && sol.before > 10_000_000n) {
      findings.push({ bucket: 'danger', title: 'Empties your SOL balance.', detail: `You would keep ${pct >= 100 ? 0 : (100 - pct).toFixed(1)}% of your SOL.` })
    } else if (pct > 50) {
      findings.push({ bucket: 'caution', title: 'Moves more than half of your SOL.', detail: `${pct.toFixed(1)}% of your balance leaves this wallet.` })
    } else if (lost > 0n) {
      findings.push({ bucket: 'safe', title: 'Sends a small part of your SOL.', detail: `${pct < 0.01 ? '<0.01' : pct.toFixed(2)}% of your balance, including the network fee.` })
    }
  }
  for (const d of diffs.filter((x) => x.mint)) {
    if (d.before > 0n && d.after === 0n) {
      findings.push({ bucket: 'danger', title: 'Empties a token balance.', detail: `${d.label}: all ${d.before.toString()} units leave your wallet.` })
    }
  }
  const unknown = programs.filter((p) => !KNOWN_PROGRAMS[p])
  if (unknown.length) {
    findings.push({
      bucket: 'caution',
      title: 'Calls a program Scout has not verified.',
      detail: unknown.map((p) => `${p.slice(0, 8)}…`).join(', '),
    })
  } else {
    findings.push({
      bucket: 'safe',
      title: 'Only uses well-known programs.',
      detail: programs.map((p) => KNOWN_PROGRAMS[p]).join(', '),
    })
  }

  const verdict: Bucket = findings.some((f) => f.bucket === 'danger')
    ? 'danger'
    : findings.some((f) => f.bucket === 'caution')
      ? 'caution'
      : 'safe'

  const headline =
    findings.find((f) => f.bucket === verdict)?.title ?? 'Nothing in this transaction changes your balances.'

  return {
    verdict,
    headline,
    findings,
    diffs,
    ownerChanges,
    feeLamports: fee.value ?? 0,
    simError,
    logs: sim.value.logs ?? [],
    programs: programs.map((p) => KNOWN_PROGRAMS[p] ?? p),
    slot: sim.context.slot,
  }
}

export function formatUnits(v: bigint, decimals: number) {
  const neg = v < 0n
  const abs = neg ? -v : v
  const base = 10n ** BigInt(decimals)
  const whole = abs / base
  const frac = decimals ? (abs % base).toString().padStart(decimals, '0').replace(/0+$/, '').slice(0, 6) : ''
  return `${neg ? '−' : ''}${whole.toLocaleString()}${frac ? '.' + frac : ''}`
}
