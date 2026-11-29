# scripts

## scout_registry devnet CLI (`registry.ts`)

Run with the deploy wallet (`~/.config/solana/id.json`) as authority:

```sh
npx tsx scripts/registry.ts init                 # create the registry PDA
npx tsx scripts/registry.ts add-scanner [pubkey] # authorize a scanner (default: the wallet)
npx tsx scripts/registry.ts publish <programId> <safe|caution|danger> <caution#> <danger#> [uri]
npx tsx scripts/registry.ts show [programId]      # list reports, or look one up
```

`SCOUT_RPC` and `SCOUT_WALLET` override the endpoint and signer.

A report PDA is keyed by `["report", programId, sha256(program code)]`, so it is
invalidated the moment that program is upgraded. The web app reads these reports
read-only in `apps/web/src/lib/solana/registry.ts`.

### Live on devnet

- Program: `4soBt53vW2VLNEW8BgesQ8XSkwiRrAZfj4dd3kavjZtf`
- Registry PDA: `MCADfH2fM8W1dRjsntDZ6mBjQM25xVKBCPtncZ7mZmP`
- Authority / scanner: `6XByMfCK5gLmNegcosDgtd3cY84uRANKttuTh4qJo1Nk`
