# Scout

Solana wallet that shows what a website can do to your wallet **before** you sign.
AI finds and explains; simulation proves. Reports capability, never intent.

> Working name. Scaffold only — feature code lands in build-order steps.

## Repo layout

```
apps/web              React + Vite + Tailwind + GSAP + Framer Motion (UI scaffold)
apps/bait-site        One-page drain demo site (pairs with bait_stake)
apps/mobile           Expo / RN placeholder (Seeker + Android later)
packages/shared       Shared report / simulate types
services/scan         Rust axum + LiteSVM scan service
programs/bait_stake   Hidden-drain staking fixture
programs/scout_registry  Optional on-chain report registry
supabase/             Report cache migrations
docs/                 PRD notes
scripts/              Mint / ops notes
```

## Quick start (web scaffold)

```sh
npm install
npm run dev
```

Opens at http://127.0.0.1:5174/

## Features (priority)

1. **Signing guard** — fork simulate, explain, block drift / danger
2. **Scout scan** — three-bucket site report before first signature
3. **Decoy PINs** — PIN = BIP39 passphrase; no wrong-PIN screen
4. **Confidential send** — Token-2022 confidential transfers (test mint)

## Build order

1. Bait program + bait site  
2. Simulate endpoint  
3. Wallet shell  
4. dApp browser + signing guard  
5. Report screen  
6. Program fuzzer  
7. Scout pass (Firecrawl + agent)  
8. Confidential send  
9. Registry + cache  
10. Hosted build  

## Stack notes

| Layer | Choice |
|-------|--------|
| Web prototype | React, Tailwind v4, Framer Motion, GSAP |
| Mobile (later) | React Native Expo → `apps/mobile` |
| Scan service | Rust, axum, LiteSVM |
| Crawl / LLM | Firecrawl + hosted LLM |
| Storage | Supabase |
| On-chain | Anchor (`bait_stake`, `scout_registry`), Lighthouse, Token-2022 |

Pitch: *Before you sign, see everything this site can do to your wallet. Proven by running it, not guessed by AI.*
