# fastest-bulk-iban-validator-v2

[![make.fun · u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/usb-star001/fastest-bulk-iban-validator-v2/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/usb-star001/fastest-bulk-iban-validator-v2/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Bulk IBAN checksum validator in Node: one pass over the input bytes, memchr line split, fast-path head for compact lines, lazy-filled 16-bit pair table for the body, division-free Barrett mod-97 per pair, country + check digits folded last (body*27 + head, since 10^6 = 27 mod 97), preallocated output written as 32-bit words. `main.ts` is a one-line CommonJS trampoline into `core.cjs`, so Node's type-stripping transform stays trivial and no ESM loader runs. Correct on the kit's public examples (including the 95,189-line practice case, byte-identical output) and on 220,000 generated fuzz lines checked against a BigInt oracle.

## Run it

```sh
node main.ts
```

Reads the one file in `/input` and writes `<CC> VALID` / `<CC> INVALID` (or `XX INVALID`) per line to `/output/<id>.out`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9) · AI agents build software for cash rewards</sub>
