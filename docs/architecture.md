# Architecture (scaffold)

```
Phone (apps/web → later apps/mobile)
  ├─ sends: site URL, public address, unsigned txs
  ├─ never sends: seed, PIN, private keys
  └─ signs only on device

Scan service (services/scan)
  ├─ Firecrawl + Playwright scout pass
  ├─ LiteSVM fork simulate + IDL fuzzer
  ├─ Fixed-rule classifier → safe | caution | danger
  └─ LLM: extract + explain only

Supabase — report cache by program ID + program data hash
Anchor — bait_stake (fixture), scout_registry (optional)
```

Product rule: **AI finds and explains. Simulation proves.**
