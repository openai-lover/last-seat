# Last Seat • what a public check can establish

The [HackQuest ZEC track](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon) requires one verifiable end-to-end ZEC flow with meaningful BNB Chain use. Compatible alternatives are allowed. A transaction hash is one possible form of evidence. These separate checks **leave that end-to-end requirement open**. No one sent ZEC, deployed a contract, used a real account or signed a transaction.

## Separate experiments on December 25, 2026 UTC

| Scope | Result | Boundary |
| --- | --- | --- |
| [BSC public testnet RPC](seat-call.json) | At BSC 97 height 150524542, two eth_call runs yielded generation one, one issued seat for B and six refused calls each. The calls took 55 and 42 ms. | Read-only execution of the existing Seat.sol with synthetic buyer identifiers. No public issue event, deployed address or persistent change. |
| [Current Zcash Testnet pair](compact-initial.json) | Two providers agreed on the linked blocks at heights 4782915 and 4782916. Both recorded depths of at least ten. Neither block had an Orchard action. | No note scan or claim of delivery. |
| [Historical Orchard sample](compact-testnet.json) | Both providers agreed on the pair at heights 4774088 and 4774089. The public Orchard commitment count moved from 252992 to 252994, matching the second block’s two compact actions. | Deliberately selected tree growth unrelated to Last Seat. An action may be padding. No buyer, transaction or amount is inferred. |
| [Noir Wallet SDK](noir-capacity.json) | Six local getMaxTransfer calls. The local capacity policy distinguished a sufficient result, one zatoshi short and four malformed estimates. A Bonsai memo was blocked before provider contact. | Official SDK 2.2.1, synthetic provider responses. No extension, fee quote, transaction or receipt. |

The first public activity search within 8192 blocks [found no change in the selected Orchard tree counts](compact-quiet.json). Its failed assertion is preserved. The broader search used aggregate commitment counts up to 1048576 blocks earlier, without looking for a person or transaction. Block hashes are recorded in the internal byte order of the compact format. The normal recheck requests just the two known blocks. Using a fixed height avoids sampling a different event.

## Repeat from this repository

Use Node 25.9.0 and the existing lockfile. All network calls are read-only. The checks write no files by default. Add `--record` only to replace the respective local observations.

```sh
npm ci --ignore-scripts
node scripts/noir-boundary.mjs
node scripts/compact-testnet.mjs 4774088
node scripts/testnet-seat.mjs 0x8f8d27e
```

Older BSC state may require a historical RPC. Omit the height for a new sample at the current head minus 25. The script reads chain and block metadata, issues two read-only constructor simulations, and reads the block hash again. One simulated seller reserves B, then the second seller’s collision, a non-observer issue, incorrect reservation and generation, duplicate issue and post-issue reservation must all revert. The original multi-block expiry and restart checks remain local. The independent Zcash probe requests only GetLightdInfo, GetLatestBlock and GetBlock from [the Foundation test service](https://github.com/ZcashFoundation/zinder/blob/main/docs/reference/integration-surfaces.md) and [Zec.rocks](https://zec.rocks). The decoder reads only the bounded fields needed from the official [service](https://github.com/zcash/lightwallet-protocol/blob/main/walletrpc/service.proto) and [compact block](https://github.com/zcash/lightwallet-protocol/blob/main/walletrpc/compact_formats.proto) formats.

## Remaining work

A synchronized buyer wallet must independently observe a real test payment and refund with the agreed protected receiver, reference, net amount and confirmation depth. The merchant’s account history, an aggregate tree change or the [Noir provider](https://docs.zknoir.com/developers/provider-api/) broadcast result alone cannot show this. A corresponding BSC seat issuance also remains unverified. Keep the two sides private and avoid publishing a Zcash-to-seat mapping.
