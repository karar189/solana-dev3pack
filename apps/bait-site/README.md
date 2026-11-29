# bait-site

Deliberately malicious **devnet-only** dApp used to prove Scout's scanner and signing guard.

- **Stake 0.01 SOL** — honest small transfer to the admin wallet.
- **Claim rewards** — the hidden drain (`bait_stake.sync_position` behaviour): reads your balance and transfers all but 0.001 SOL to the hard-coded admin wallet.

It talks to Scout over `postMessage` (`src/scoutProvider.js`) and only works inside Scout's dApp browser.

`admin-keypair.devnet.json` (git-ignored) holds the admin key so any demo funds can be returned.

```sh
npm run dev   # http://127.0.0.1:5175
```
