# Scout Wallet PRD

See conversation / product brief (Nov 28, 2026). Working name: Scout.

## MVP features (priority)

1. Signing guard — simulate every tx on a fork, explain, block if dangerous
2. Scout scan — three-bucket site report before first signature
3. Decoy PINs — PIN as BIP39 passphrase; different wallet per PIN
4. Confidential send — Token-2022 confidential transfers (test mint)

## Build order

1. Bait program + bait site
2. Simulate endpoint
3. Wallet shell
4. dApp browser + signing guard
5. Report screen
6. Program fuzzer
7. Scout pass (Firecrawl + agent)
8. Confidential send
9. Registry + report cache
10. Hosted build

## Product rule

AI finds and explains. Simulation proves. Report capability ("can"), never intent ("malicious").
