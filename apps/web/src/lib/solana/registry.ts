/**
 * Read-only client for the on-chain scout_registry (devnet).
 * Reports are published by authorized scanners via scripts/registry.ts;
 * the wallet only reads them here. Decoding is manual to avoid pulling the
 * full Anchor client into the browser bundle.
 */
import { PublicKey } from '@solana/web3.js'
import { connection, explorerAddress } from './connection'

export const REGISTRY_PROGRAM_ID = new PublicKey('4soBt53vW2VLNEW8BgesQ8XSkwiRrAZfj4dd3kavjZtf')
const UPGRADEABLE_LOADER = new PublicKey('BPFLoaderUpgradeab1e11111111111111111111111')
const VERDICTS = ['safe', 'caution', 'danger'] as const

export type RegistryVerdict = (typeof VERDICTS)[number]

export type OnChainReport = {
  programId: string
  verdict: RegistryVerdict
  cautionCount: number
  dangerCount: number
  scanner: string
  revoked: boolean
  publishedAt: number
  uri: string
  reportAddress: string
  explorer: string
}

/** Same hash the publisher uses: the program's on-chain code, so an upgrade invalidates the report. */
async function programDataHash(programId: PublicKey): Promise<Uint8Array | null> {
  const prog = await connection.getAccountInfo(programId)
  if (!prog) return null
  let bytes = new Uint8Array(prog.data)
  if (prog.owner.equals(UPGRADEABLE_LOADER) && bytes.length >= 36 && new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true) === 2) {
    const programData = new PublicKey(bytes.subarray(4, 36))
    const pd = await connection.getAccountInfo(programData)
    if (pd) bytes = new Uint8Array(pd.data)
  }
  return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
}

function reportPda(programId: PublicKey, hash: Uint8Array) {
  return PublicKey.findProgramAddressSync([new TextEncoder().encode('report'), programId.toBytes(), hash], REGISTRY_PROGRAM_ID)[0]
}

function decodeReport(data: Uint8Array, address: string): OnChainReport {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  let o = 8 // discriminator
  const pk = () => {
    const k = new PublicKey(data.subarray(o, o + 32)).toBase58()
    o += 32
    return k
  }
  const programId = pk()
  o += 32 // program_data_hash
  const scanner = pk()
  const verdict = VERDICTS[data[o]] ?? 'caution'
  o += 1
  const cautionCount = view.getUint16(o, true)
  o += 2
  const dangerCount = view.getUint16(o, true)
  o += 2
  const revoked = data[o] === 1
  o += 1
  const publishedAt = Number(view.getBigInt64(o, true))
  o += 8
  o += 1 // bump
  const uriLen = view.getUint32(o, true)
  o += 4
  const uri = new TextDecoder().decode(data.subarray(o, o + uriLen))
  return { programId, verdict, cautionCount, dangerCount, scanner, revoked, publishedAt, uri, reportAddress: address, explorer: explorerAddress(address) }
}

/** The registry report for a program at its current code, or null if none / not a program. */
export async function fetchRegistryReport(programId: string): Promise<OnChainReport | null> {
  try {
    const pk = new PublicKey(programId)
    const hash = await programDataHash(pk)
    if (!hash) return null
    const pda = reportPda(pk, hash)
    const acct = await connection.getAccountInfo(pda)
    if (!acct) return null
    return decodeReport(new Uint8Array(acct.data), pda.toBase58())
  } catch {
    return null
  }
}

/** Fetch reports for several programs, dropping the ones with none. */
export async function fetchRegistryReports(programIds: string[]): Promise<Record<string, OnChainReport>> {
  const out: Record<string, OnChainReport> = {}
  await Promise.all(
    [...new Set(programIds)].map(async (id) => {
      const r = await fetchRegistryReport(id)
      if (r) out[id] = r
    }),
  )
  return out
}
