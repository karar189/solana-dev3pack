# Scout

**Before you sign, see everything a site can do to your wallet.**  
Proven by running it on a fork — not guessed by AI.

Scout is a Solana wallet (web prototype → Android / Seeker) that maps what a dApp’s programs can do to *this* wallet before the first signature. AI finds and explains; simulation classifies. We report **capability**, never intent.

> *Look first. Sign second.*

## Demo (local)

```sh
npm install
npm run dev:scan   # http://127.0.0.1:8787
npm run dev:bait   # http://127.0.0.1:5175
npm run dev        # http://127.0.0.1:5174
```

Devnet only. Fund wallets at https://faucet.solana.com.

1. Create a wallet → fund with SOL  
2. **Browse** → open the bait site (scanned first)  
3. Connect → *Stake* (caution) → *Claim rewards* (danger: empties balance)  
4. Open **Report** for the three-bucket verdict  
5. Try a decoy PIN unlock and confidential send  

Screenshots: [`submission/`](./submission/)

## Features

| # | Feature | What you get |
|---|---------|--------------|
| 1 | **Signing guard** | Every tx simulated on a fork, explained in plain words, blocked if dangerous or drifted from the scout pass |
| 2 | **Scout scan** | Safe / caution / danger report before the first signature |
| 3 | **Decoy PINs** | Each PIN opens a different wallet (BIP39 passphrase) — no wrong-PIN screen |
| 4 | **Confidential send** | Token-2022 confidential transfers (amount hidden; sender/receiver visible) |

## On-chain (devnet)

| Program | Address |
|---------|---------|
| `scout_registry` | `4soBt53vW2VLNEW8BgesQ8XSkwiRrAZfj4dd3kavjZtf` |
| Registry PDA | `MCADfH2fM8W1dRjsntDZ6mBjQM25xVKBCPtncZ7mZmP` |

`bait_stake` is not required for the live demo — the bait site’s drain path is a system transfer that the signing guard catches. Manage the registry with `npx tsx scripts/registry.ts` (see `scripts/README.md`).

## How it works

1. **Crawl + scout pass** — Firecrawl + agent load the site with your public address (never your keys) and capture requested txs.  
2. **Simulate** — Rust scan service runs txs / instructions on a LiteSVM fork of your wallet.  
3. **Classify** — Fixed rules → safe / caution / danger. LLM only writes the explanation.  
4. **Sign** — Real signature is re-checked against the scout map; danger needs typed confirm.

## Repo layout

```
apps/web              Scout wallet UI (React, Tailwind, GSAP, Framer Motion)
apps/bait-site        Drain demo dApp
apps/mobile           Expo / Seeker placeholder
packages/shared       Shared report types
services/scan         Rust axum + LiteSVM scan API
programs/scout_registry   On-chain report registry (deployed)
programs/bait_stake       Hidden-drain staking fixture
supabase/             Report cache migrations
submission/           Demo screenshots + banners
```

## Stack

React · TypeScript · Tailwind · Framer Motion · GSAP · Rust / axum · LiteSVM · Firecrawl · Grok/xAI · Supabase · Anchor · Token-2022 · Solana Mobile / Seeker

## Pitch Q&A

**How is this different from a wallet transaction preview?**  
A preview shows *one* transaction at signing time. Scout maps what the site’s programs *can* do before any signature, then blocks a real tx that doesn’t match that map.
