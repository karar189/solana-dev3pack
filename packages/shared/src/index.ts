export type Bucket = 'safe' | 'caution' | 'danger'

export type BalanceChange = {
  mint: string
  delta: string
  owner?: string
}

export type OwnershipChange = {
  account: string
  fromOwner: string
  toOwner: string
}

export type Finding = {
  id: string
  bucket: Bucket
  title: string
  explanation: string
  simulatedLoss?: string
  programId?: string
}

export type ScanReport = {
  url: string
  publicKey: string
  header: string
  findings: Finding[]
  counts: Record<Bucket, number>
  cached?: boolean
}

export type SimulateResult = {
  balanceChanges: BalanceChange[]
  ownershipChanges: OwnershipChange[]
  findings: Finding[]
}
