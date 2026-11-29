import { Connection, type Commitment } from '@solana/web3.js'

export const RPC_URL = import.meta.env.VITE_SOLANA_RPC ?? 'https://api.devnet.solana.com'
export const CLUSTER = 'devnet'
export const commitment: Commitment = 'confirmed'
export const connection = new Connection(RPC_URL, commitment)

export const explorerTx = (sig: string) => `https://explorer.solana.com/tx/${sig}?cluster=${CLUSTER}`
export const explorerAddress = (addr: string) => `https://explorer.solana.com/address/${addr}?cluster=${CLUSTER}`

export const shortAddress = (addr: string, n = 4) => `${addr.slice(0, n)}…${addr.slice(-n)}`

export function formatSol(lamports: number, digits = 4) {
  return (lamports / 1e9).toLocaleString(undefined, { maximumFractionDigits: digits })
}
