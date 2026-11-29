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
4. **Render pass** (`src/firecrawl`, optional) — for public sites, Firecrawl renders the page in a real browser and the resulting HTML/markdown is folded back into steps 1–2, catching addresses/code that only appear after client-side rendering. Skipped for localhost.
5. **Copy pass** (`src/llm`, optional) — Grok (xAI) rewords the finding explanations and the header into plain language. It is given the rule-decided bucket for each finding and **cannot change it**; buckets, counts and the verdict are never sent for the model to alter. `copyBy` on the report is `grok` when used, else `rules`.

Capability rules: balance-sized transfers, batch signing, authority changes, hard-coded wallets / addresses, upgradeable programs, non-HTTPS.

## Keys (optional, server-side only)

Set in `services/scan/.env` (git-ignored); see `.env.example`. With no keys the
service runs rule-only. Keys never reach the browser or go anywhere but their
own provider API.

| Env | Enables |
|-----|---------|
| `SCOUT_XAI_KEY` | Grok copy pass (`SCOUT_LLM_MODEL`, default `grok-4.6`) |
| `SCOUT_FIRECRAWL_KEY` | Firecrawl rendered scrape for public sites |

## Not built yet

- `src/fuzzer` — IDL-driven instruction fuzzing on a LiteSVM fork
- Supabase report cache
