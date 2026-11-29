<p align="center">
  <img src="docs/screenshots/banner-1920x1080.png" alt="Scout wallet: Simulate it. Explain it. Then sign it." width="100%" />
</p>

<h1 align="center">Scout</h1>

<p align="center">
  <b>A Solana wallet that shows what a website can do to your wallet before you sign.</b><br/>
  Proven by simulation, not guessed by AI.
</p>

<p align="center">
  <img alt="Solana devnet" src="https://img.shields.io/badge/Solana-devnet-9945FF?logo=solana&logoColor=white" />
  <img alt="Anchor 0.31" src="https://img.shields.io/badge/Anchor-0.31-blue" />
  <img alt="Rust scan service" src="https://img.shields.io/badge/scan-Rust%20%2B%20axum-orange?logo=rust" />
  <img alt="React" src="https://img.shields.io/badge/wallet-React%20%2B%20Vite-61DAFB?logo=react&logoColor=black" />
  <img alt="Firecrawl" src="https://img.shields.io/badge/Firecrawl-rendered%20scrape-FF6B35" />
</p>

---

## The problem

Wallet drainers are the biggest source of user loss on Solana, and they work because wallets check too late. You click **Stake** or **Claim**, and your wallet shows an opaque transaction with a Sign button.

Nothing tells you the "staking contract" is a plain wallet, that one person can upgrade the program at any time, or that "claim rewards" empties your balance. Blocklists miss every new site. AI explanations can be fooled by a site that looks legitimate.

## The solution

Scout is a Solana wallet with a built-in dApp browser. It **scans a site before you connect** and **simulates every transaction before you sign**. It reports what the site *can* do to your wallet. It never guesses what the site *intends*.

| Before you connect | Before you sign |
|---|---|
| Crawl the site's code, find every Solana address, check each one on chain | Simulate the exact transaction and show balance changes, owner changes and programs invoked |
| Verdict can be **safe** or **caution** | **Danger** is only ever backed by a simulated transaction |

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/2-site-scanned.png" alt="Bait site open in Scout's browser, scanned" /><br/><sub><b>Scanned on open.</b> The bait staking site loads inside Scout and is tagged 3 caution, 1 safe before you touch anything.</sub></td>
    <td width="50%"><img src="docs/screenshots/3-connect-warning.png" alt="Connection request with scan warning" /><br/><sub><b>Warned at connect.</b> Scout says the site can size transfers from your balance and send them to a hard-coded address.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/4-scan-report.png" alt="Scan report" /><br/><sub><b>Scan report.</b> Findings grouped into danger, caution and safe, each with the address and file it came from.</sub></td>
    <td><img src="docs/screenshots/5-wallet-home.png" alt="Wallet home" /><br/><sub><b>Wallet home.</b> Devnet balance, tokens, and a count of transactions the guard has checked and blocked.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/6-decoy-pin.png" alt="Decoy PIN unlock" /><br/><sub><b>Decoy PINs.</b> Every PIN opens a real wallet. There is no wrong-PIN screen to give the real one away.</sub></td>
    <td><img src="docs/screenshots/7-confidential-send.png" alt="Confidential send" /><br/><sub><b>Confidential send.</b> Token-2022 confidential transfers with the amount encrypted on chain.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/1-landing.png" alt="Landing page" /><br/><sub><b>Landing page.</b> The simulate, explain, sign loop.</sub></td>
    <td><img src="docs/screenshots/8-bait-site.png" alt="Bait drain site" /><br/><sub><b>The bait.</b> A fake 48% APY staking site whose Claim button drains your balance.</sub></td>
  </tr>
</table>

## How it works

```mermaid
flowchart LR
    U[User opens a site] --> B[Scout browser]
    B --> S[Scan service<br/>Rust + axum]
    S --> C1[Crawl first-party scripts]
    S --> C2[Firecrawl rendered scrape]
    C1 & C2 --> A[Extract Solana addresses]
    A --> R[Inspect on devnet<br/>program? upgrade authority? payee?]
    R --> K[Fixed-rule classifier<br/>safe / caution]
    K --> G[Grok rewrites copy only]
    G --> P[Scan report]
    B -->|site asks to sign| GU[Signing guard]
    GU --> SIM[simulateTransaction<br/>balance + owner diffs]
    SIM --> V{danger?}
    V -->|yes| BL[Block]
    V -->|no| SG[Review and sign]
    P --> REG[(scout_registry<br/>Anchor on devnet)]
```

1. **Scan.** The scan service crawls the site's own scripts and renders the page with Firecrawl, catching addresses that only appear after client-side load. It extracts every base58 string that decodes to a Solana address.
2. **Inspect.** Each address is resolved over devnet JSON-RPC. Is it a program? Who holds its upgrade authority? Is it a plain wallet hard-coded as a payee?
3. **Classify.** A fixed-rule classifier sorts findings into safe or caution. No model decides a verdict.
4. **Explain.** Grok rewrites the evidence into one or two plain sentences. It receives the buckets as fixed input and cannot change them, so a site cannot prompt its way to a safer rating.
5. **Guard.** When the site asks for a signature, Scout simulates the exact transaction and diffs SOL, SPL and Token-2022 balances, account owners and programs invoked. Danger is shown only when the simulation proves it.
6. **Publish.** Reports are stored on chain as PDAs keyed by program ID plus the sha256 of its code, so a verdict expires automatically when the program upgrades.

## Features

| | Feature | What it does |
|---|---|---|
| 1 | **Signing guard** | Simulates every transaction and blocks drift or danger before you sign |
| 2 | **Scout scan** | Three-bucket site report before your first signature |
| 3 | **Decoy PINs** | Your PIN is a BIP39 passphrase, so any PIN opens a real wallet |
| 4 | **Confidential send** | Token-2022 confidential transfers on a test mint |

## Deployed on devnet

| Item | Address |
|---|---|
| `scout_registry` program | [`4soBt53vW2VLNEW8BgesQ8XSkwiRrAZfj4dd3kavjZtf`](https://explorer.solana.com/address/4soBt53vW2VLNEW8BgesQ8XSkwiRrAZfj4dd3kavjZtf?cluster=devnet) |
| Registry PDA | [`MCADfH2fM8W1dRjsntDZ6mBjQM25xVKBCPtncZ7mZmP`](https://explorer.solana.com/address/MCADfH2fM8W1dRjsntDZ6mBjQM25xVKBCPtncZ7mZmP?cluster=devnet) |
| Authority / scanner | `6XByMfCK5gLmNegcosDgtd3cY84uRANKttuTh4qJo1Nk` |

The registry is deployed, initialized, and has two published reports. `bait_stake` is not deployed. The demo drain uses a plain system transfer. See [scripts/README.md](scripts/README.md) to manage the registry.

## Quick start

```sh
npm install
npm run dev:scan   # scan service  → http://127.0.0.1:8787  (Rust)
npm run dev:bait   # bait dApp     → http://127.0.0.1:5175
npm run dev        # Scout wallet  → http://127.0.0.1:5174
```

Devnet only. The RPC faucet is closed on devnet, so fund wallets at https://faucet.solana.com.

**Optional keys.** The scan service runs rule-only with no keys. Copy `services/scan/.env.example` to `services/scan/.env` to turn on the extra passes.

| Variable | Purpose |
|---|---|
| `SCOUT_FIRECRAWL_KEY` | Rendered scrape for public sites. Skipped for localhost. |
| `SCOUT_XAI_KEY` | Grok rewrites explanations. Never changes a verdict. |
| `SCOUT_RPC` | Solana RPC endpoint. Defaults to devnet. |

## Demo walkthrough

1. Open the wallet and create or import a seed, then set a PIN.
2. Get devnet SOL from the faucet. The guard needs at least 0.05 SOL to simulate.
3. Go to **Browse** and open the bait site. Scout scans it before it loads.
4. Tap **Connect wallet**. Scout warns about the hard-coded payee.
5. Tap **Stake 0.01 SOL**. The guard flags caution because it pays a hard-coded address.
6. Tap **Claim rewards**. The simulation shows your balance emptied, and Scout blocks it.
7. Open **Report** to see every finding.

## Repo layout

```
apps/web                 Scout wallet: React, Vite, Tailwind, GSAP, Framer Motion
apps/bait-site           One-page drain demo site
apps/mobile              Expo / React Native placeholder for Seeker and Android
packages/shared          Shared report and simulate types
services/scan            Rust axum scan service: crawl, Firecrawl, RPC inspect, classify, Grok
programs/scout_registry  Anchor on-chain report registry (deployed on devnet)
programs/bait_stake      Hidden-drain staking fixture
supabase/                Report cache schema
scripts/                 Registry CLI and confidential mint notes
docs/                    PRD, architecture, screenshots
```

**Key files**

- [apps/web/src/lib/solana/guard.ts](apps/web/src/lib/solana/guard.ts): signing guard, simulation and diffs
- [services/scan/src/routes/mod.rs](services/scan/src/routes/mod.rs): the scan pipeline end to end
- [services/scan/src/firecrawl/mod.rs](services/scan/src/firecrawl/mod.rs): Firecrawl rendered scrape
- [services/scan/src/llm/mod.rs](services/scan/src/llm/mod.rs): Grok explanation pass
- [services/scan/src/classifier/mod.rs](services/scan/src/classifier/mod.rs): fixed-rule verdicts
- [programs/scout_registry/src/lib.rs](programs/scout_registry/src/lib.rs): on-chain registry

## Stack

| Layer | Choice |
|---|---|
| Wallet | React, Vite, Tailwind v4, Framer Motion, GSAP, `@solana/web3.js` |
| Scan service | Rust, axum, JSON-RPC account inspection |
| Crawl and explain | Firecrawl rendered scrape, Grok (xAI) for plain-language copy |
| On chain | Anchor 0.31 (`scout_registry`), Token-2022 |
| Storage | Supabase report cache schema |
| Mobile | React Native and Expo for Seeker (planned) |

## Roadmap

- Port the wallet to React Native with Mobile Wallet Adapter for Seeker
- Wire the Supabase report cache into the scan service
- LiteSVM fork and IDL-driven fuzzer for deeper program analysis
- Headless-browser agent pass for multi-step sites
- Hosted build

---

<p align="center"><i>Before you sign, see everything this site can do to your wallet.</i></p>
