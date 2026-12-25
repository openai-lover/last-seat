# Last Seat

[Interactive demo](https://last-seat-kyuminkim.vercel.app/) · [English pitch · silent](https://last-seat-kyuminkim.vercel.app/pitch.mp4) · [Sponsor integration](https://github.com/openai-lover/last-seat/blob/c5d87ffb5b0579e0304b726a03dd3221cb6d754f/src/adapter/noir.ts) · [Release checks](deployments/release.json)

**One seat. One protected refund.** A paid after the final reservation expired. Can the merchant demonstrate the refund in A’s own wallet? This is a **synthetic ZEC rehearsal with real local Solidity execution**. No funds were broadcast. A live shielded payment and a BSC deployment are still missing.

[Link status](submission/links.json) · [Noir SDK harness](src/adapter/noir.ts) · [Seat contract](contracts/Seat.sol) · [Restart evidence](evidence/restart-test.md)

1. Replay the expired reservation. B holds F12 while A’s claim stays open.
2. Check the seat. Inspect the one issue event in the local EVM.
3. Check the refund. Reduce the synthetic output by one zatoshi to reopen the claim.

## Reproduce

Use Node 25.9.0 and npm 11. WebAssembly module imports may print an experimental warning. No account or signing permission is needed.

```sh
npm ci --ignore-scripts
npm run lint
npm test
npm run verify:case
npm run build
npm run preview
```

The read-only verifier recompiles the contract, deploys to an ephemeral EthereumJS VM, attempts conflicting calls and compares the final seat and logs. It runs the six duplicate-notification orders against temporary SQLite files and a local provider for the Noir SDK. Generated order data is discarded. The public replay uses only redacted results and illustrative states.

## Separate public network observations

On December 25, two read-only BSC testnet simulations ran the same Seat.sol at block 150524542. Each issued one synthetic seat to B and refused six conflicting calls. This single-block probe starts at generation one. The local expiry scenario in the demo reaches generation two. The RPC simulations left no deployed contract or event.

Two public Zcash Testnet providers agreed on a historical block pair where the Orchard tree grew by two commitments. This sample is unrelated to the rehearsal. Aggregate tree growth cannot show who received a refund. [Methods and limitations](evidence/network-boundary.md) · [BSC results](evidence/seat-call.json) · [Zcash results](evidence/compact-testnet.json) · [Noir SDK controls](evidence/noir-capacity.json)

- `npm run verify:records` checks the recorded data offline and exercises the Noir SDK with local capacity examples. It runs as part of `verify:case`.
- `npm run verify:public` queries a recent BSC testnet block and the recorded Zcash block pair. It requires network access and no account. It leaves the repository unchanged. The [reproduction note](evidence/network-boundary.md) also gives the exact historical BSC command.

## What can be independently checked

- Solidity 0.9.0, Paris target. The contract serializes two sellers by generation and requires explicit observer clearance after the 90-second grace period. Deadline and grace end are inclusive. One seller wins a serialized collision. The observer is trusted to report a complete scan and accurate payment timing. The contract cannot validate Zcash or enforce a refund.
- The [official BSC endpoint](https://docs.bnbchain.org/bnb-smart-chain/developers/json_rpc/json-rpc-endpoint/) answered chain ID and height queries in the original check. Run `node scripts/read-chain.ts` for a new check. Supply a verified future testnet contract address as the sole argument to inspect the rehearsal seat key. No public contract is claimed.
- [Noir Wallet 2.2.1](https://docs.zknoir.com/developers/provider-api/) constructs the shielded request against a recording provider. The protected wallet would require explicit connection, testnet selection, address review, signing approval and independent confirmation. The browser only checks whether a provider exists when evidence is opened. Its documented SDK has no per-note reception API. We do not request an account viewing key.
- The [WASM parser](https://www.npmjs.com/package/@elemental-zcash/zaddr_wasm_parser) wraps zcash_address. Encoding vectors referenced in fixtures/receivers.ts test the format. They cannot receive a demo payment. The rehearsal only permits unambiguous testnet shielded receivers. Address syntax does not prove control.
- In a separately synchronized test wallet use [WalletRead](https://zcash.github.io/librustzcash/rustdoc/latest/zcash_client_backend/data_api/trait.WalletRead.html) and [NoteId](https://docs.rs/zcash_client_backend/latest/zcash_client_backend/wallet/struct.NoteId.html) to obtain one independently observed output. On the buyer machine only, pipe a JSON object with expected and observed fields matching ReturnClaim and Note in src/buyer/receipt.ts to `node scripts/receipt.ts`. Only consistency of supplied fields can be checked. The merchant’s broadcast cannot stand in for a wallet observation. A wallet scanner is not bundled or verified. No BSC/ZEC pair is publicly linked.
- One-time dispute tokens are stored as hashes in the ledger. A real unresolved dispute would escalate to the organizer after 24 hours. No human review system is connected. Timings or amounts could still correlate both sides.

Built by KYUMIN KIM with OpenAI Codex assistance. Original code, system fonts and geometry. No public redistribution license selected. Dependency rights remain with their maintainers.

## Reproducibility

[Browser measurements](evidence/browser/README.md) · [Video and captions](media/README.md) · [Review decisions](review/decisions.md) · [Submission evidence](submission/requirements.md)

The signed-out checks in the release record cover a browser demonstration and playback. They cannot establish live settlement, sponsor approval or acceptance by the event. To reproduce the web release, check out the source commit recorded there, install with npm ci, run npm run build and copy media/pitch.mp4, media/captions.en.srt and media/thumbnail.png into dist. Serve dist over HTTPS with the repository's headers when provided. Keep the prior build for rollback.
