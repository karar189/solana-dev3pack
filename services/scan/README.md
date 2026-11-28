# scout-scan

Rust + axum scan service.

## Planned modules

| Path | Role |
|------|------|
| `src/simulator` | LiteSVM fork — every feature depends on this |
| `src/classifier` | Fixed rules → safe / caution / danger |
| `src/fuzzer` | IDL + boundary args |
| `src/scout` | Firecrawl + Playwright agent |
| `src/llm` | Extract + explain (never classify) |
| `src/routes` | `/simulate`, `/scan`, `/report` |

Keys never leave the phone. Inputs are site URL, public address, unsigned txs.
