# scout-scan

Rust + axum scan service. Inputs: a site URL and (optionally) the user's public address. Never keys.

```sh
cargo run            # http://127.0.0.1:8787   (PORT, SCOUT_RPC to override; default devnet)
```

| Route | |
|---|---|
| `GET /health` | liveness |
| `POST /scan` `{ url, publicKey? }` | three-bucket report |
| `GET /report/{id}` | a previous report (in-memory) |

## What a scan does today

1. **Crawl** (`src/scout`) — fetches the page and its first-party scripts (follows relative imports, skips `node_modules` / Vite internals), collects every string that decodes to a 32-byte address.
2. **Inspect on devnet** (`src/simulator`) — `getMultipleAccounts` for each address: known program, upgradeable program (+ upgrade authority from ProgramData), wallet, token account / mint, or unfunded.
3. **Classify** (`src/classifier`) — fixed rules only. A static scan reports `safe` / `caution`; **`danger` is only ever produced by simulating a real transaction**, which the wallet does for each signature request and adds to the report.

Capability rules: balance-sized transfers, batch signing, authority changes, hard-coded wallets / addresses, upgradeable programs, non-HTTPS.

## Not built yet

- `src/fuzzer` — IDL-driven instruction fuzzing on a LiteSVM fork
- headless-browser agent pass (Playwright / Firecrawl) for sites whose code is fetched at runtime
- `src/llm` — model-written explanations (all copy is rule-written today)
- Supabase report cache
