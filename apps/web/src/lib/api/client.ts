/** Scaffold: scan service HTTP client (URL + pubkey in, report out). */
export const SCAN_API_BASE =
  import.meta.env.VITE_SCAN_API_BASE ?? 'http://127.0.0.1:8787'

export type ScanRequest = {
  url: string
  publicKey: string
}

export type SimulateRequest = {
  transactionBase64: string
  publicKey: string
}

// Implementations added in later steps.
