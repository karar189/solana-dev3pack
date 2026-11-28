/** Sample data for the preview UI. Not connected to devnet. */
export const sampleWallet = {
  label: 'Main wallet',
  address: '7xKp…9fQe',
  sol: '42.18',
  usd: '6,214.30',
}

export const sampleTokens = [
  { symbol: 'SOL', name: 'Solana', amount: '42.18', usd: '6,214.30', status: 'native' as const },
  { symbol: 'USDC', name: 'USD Coin', amount: '1,250.00', usd: '1,250.00', status: 'verified' as const },
  { symbol: 'cUSD', name: 'Confidential test mint', amount: '••••', usd: 'hidden', status: 'confidential' as const },
  { symbol: 'BONK', name: 'Bonk', amount: '2.1M', usd: '48.12', status: 'verified' as const },
]
