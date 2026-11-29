/** Scan service HTTP client. Sends a site URL and public address — never keys. */
export const SCAN_API_BASE = import.meta.env.VITE_SCAN_API_BASE ?? 'http://127.0.0.1:8787'

export type Bucket = 'safe' | 'caution' | 'danger'

export type ScanFinding = {
  id: string
  bucket: Bucket
  title: string
  explanation: string
  programId?: string
  source: string
}

export type ScanAddress = {
  address: string
  kind: 'knownProgram' | 'program' | 'wallet' | 'tokenAccount' | 'tokenMint' | 'dataAccount' | 'unfunded'
  label: string
  upgradeAuthority?: string
  foundIn: string
}

export type ScanReport = {
  id: string
  url: string
  origin: string
  publicKey: string | null
  header: string
  verdict: Bucket
  findings: ScanFinding[]
  counts: Record<Bucket, number>
  addresses: ScanAddress[]
  filesScanned: string[]
  cluster: string
  scannedAt: number
  copyBy: 'rules' | 'grok'
  framable: boolean
}

export async function scanSite(url: string, publicKey?: string): Promise<ScanReport> {
  let res: Response
  try {
    res = await fetch(`${SCAN_API_BASE}/scan`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ url, publicKey }),
    })
  } catch {
    throw new Error(`Scan service is not running at ${SCAN_API_BASE}. Start it with: cd services/scan && cargo run`)
  }
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error ?? `Scan failed (${res.status})`)
  return body as ScanReport
}
