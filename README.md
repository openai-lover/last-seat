# Last Seat

## Two testnets, two different checks

Select **Check both testnets** to inspect a saved BNB Smart Chain timeline and a redacted Zcash wallet report. Select **Remove issue event** to see a copy fail the check. Restoring that event leaves the original evidence unchanged. The browser reads no private receipt and contacts no wallet.

### Public ticket

The [first reservation](https://testnet.bscscan.com/tx/0xf522db32121eb4abb63bf3380ecbdfcd86a73e30876888eaf14fecd43e2a6c6a) was mined at BSC testnet block 150720828. At [block 150721114](https://testnet.bscscan.com/tx/0xc945f94f600e026d04a78461220dafa2666910702d38b028a8737b4db75a7ad7), 128 seconds had elapsed. The 30-second hold and the original 90-second grace period had both ended. [Seat.sol](contracts/Seat.sol) cleared generation one, reserved generation two and emitted one issue event. [The testnet wrapper](contracts/LastSeatDemo.sol) opened a mock refund obligation for generation one. The two transactions used 1,044,278 and 107,691 gas respectively. Neither carried native value.

The operator controls both desks and supplies the simulated scan clearance and payment reports. Issuance is a real contract state change on testnet. It does not establish who paid, whether the original scan was complete or whether any Zcash refund arrived. The obligation stays open in the contract.

The [read-only verifier](scripts/link.mjs) recompiles the contracts, checks the deployment input, three deployed bytecodes, chain 97, canonical block references, transaction details, both receipts, five logs and the current seat state. [Saved BSC evidence](evidence/seat-public.json) includes the number of confirmations at capture. A fresh read can return a later head.

```sh
node --test tests/link.test.mjs tests/trace.test.ts
node scripts/link.mjs verify 0xf522db32121eb4abb63bf3380ecbdfcd86a73e30876888eaf14fecd43e2a6c6a 0xc945f94f600e026d04a78461220dafa2666910702d38b028a8737b4db75a7ad7
```

The first command uses only local fixtures and an ephemeral VM. The second uses unsigned public BSC testnet reads. A missing receipt, inconsistent result or unavailable RPC leaves the check unresolved. Independent readers can supply a raw JSON-RPC result function to `verifyPublic`.

### Private receipt

The [offline comparison](scripts/link-refund.mjs) pins the public deployment input by its full hash. It recomputes the original commitment with standard ABI encoding and Keccak-256 from a private local opening, a random 32-byte salt, an order reference and the approved quantity. The private memo carries the commitment and quantity. The check also compares the expected network, transaction, shielded pool, output index, recipient, amount, memo, scan height and confirmation depth. A receipt below ten confirmations cannot pass the depth requirement.

Only [the redacted result](evidence/refund-binding.json) belongs in the browser. A private operator can run `node scripts/link-refund.mjs` offline with an object containing `opening`, `deploymentInput`, `expected` and `observed` on standard input. No account key belongs in this comparison. The script compares supplied fields and cannot independently authenticate a wallet scan. The public cannot derive the private output from a summary. Revealing the memo would expose the reference that joins both records, and timing can still correlate activity.

The separate Ironwood field comparison uses the buyer-side scan. The Noir SDK rehearsal still uses its own inert provider and Sapling or Orchard receiver checks. It did not scan Ironwood or sign a transaction. The historical two-provider compact-block example is a depth control unrelated to that wallet's transaction.

### Recorded outcome

The [redacted Rust scanner report](evidence/zcash-trial/evidence.json) covers one actual shielded testnet refund. A single test operator controlled both wallets. Two testnet data providers agreed on the checked blocks and trees. The buyer observed one matching output. The control wallet found zero. A nine-block prefix of the transaction history was rescanned and remained pending. Ten linked blocks satisfied the app's depth requirement. A separate altered copy one zatoshi short was rejected. The underlying transaction, addresses, memo and wallet material are deliberately withheld. [Reproduction with separate test wallets](evidence/zcash-trial/README.md).

The English walkthrough below covers the prior simulated case. Use **Check both testnets** to see the newer evidence.


## Earlier Noir browser check

Run Noir check compares two saved Zcash testnet sources across 10 linked blocks. Nine confirmations leave the sample pending. Break the chain or subtract one zatoshi to see the refund stay open. The Noir Wallet SDK uses a local provider. The ticket and refund are simulated. No shielded transfer or wallet scan was performed.

## Judge walkthrough · 26 December 2026

**Run Noir check** compares ten saved Zcash testnet blocks from two servers, parses a test receiver and checks an editable synthetic refund. Subtract one zatoshi to keep the refund open. The Noir Wallet SDK uses a local provider. Seats and reservation history vary in the tests. The BSC and Zcash reads are separate. No live ZEC transfer or wallet receipt.

[Open the interactive check](https://last-seat-kyuminkim.vercel.app/) · [Watch the new pitch](https://last-seat-kyuminkim.vercel.app/pitch.mp4) · [Verification capture](media/capture.json)

[Interactive demo](https://last-seat-kyuminkim.vercel.app/) · [English pitch](https://last-seat-kyuminkim.vercel.app/pitch.mp4) · [Sponsor integration](https://github.com/openai-lover/last-seat/blob/c5d87ffb5b0579e0304b726a03dd3221cb6d754f/src/adapter/noir.ts) · [Release checks](deployments/release.json)

**One seat. One protected refund.** A paid after the final reservation expired. Can the merchant demonstrate the refund in A’s own wallet? This is a **synthetic ZEC rehearsal with real local Solidity execution**. No funds were broadcast. The separate testnet trial above adds a deployed seat and a shielded refund to this earlier simulation.

[Link status](submission/links.json) · [Noir SDK harness](src/adapter/noir.ts) · [Seat contract](contracts/Seat.sol) · [Restart evidence](evidence/restart-test.md)

1. Replay the expired reservation. B holds F12 while A’s claim stays open.
2. Check the seat. Inspect the one issue event in the local EVM.
3. Check the refund. Reduce the synthetic output by one zatoshi to reopen the claim.

## Try an independent refund check

Select **Run Noir check**. The browser parses public Zcash testnet encoding vectors with Rust/WASM and calls Noir Wallet 2.2.1 against two local providers. One simulates capacity and the other records a shielded request. The booking and return references are independent. No request reaches a wallet, RPC or signer. All amounts, fee quotes and note observations in this exercise are synthetic.

Edit the received amount in zatoshi and rerun. The [browser trial](src/adapter/trial.ts) evaluates a new test receipt using the [same buyer verifier](src/buyer/receipt.ts) as the CLI. At ten confirmations the exact amount matches and one less fails. A separate exact-amount control at nine stays pending. The replay illustrates the original sample and the editable field tests a separate receipt. Neither proves receipt of real funds.

The [SQLite ledger](src/merchant/ledger.ts) binds the seat, generation, amount, time limits and approved return terms when a hold starts. The observer must attest that a previous scan cleared after grace. The admission decision uses payment time and observation time. The [tests](tests/ledger.test.ts) also exercise BOX-9 across three generations and C4 in its first generation at 67,899 zatoshi. They check a stale payment, a skipped generation, altered terms and an attempted reassignment after issue. These are local policy checks using simulated observations.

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
- [Noir Wallet 2.2.1](https://docs.zknoir.com/developers/provider-api/) constructs the shielded request against a recording provider. The protected wallet would require explicit connection, testnet selection, address review, signing approval and independent confirmation. Opening evidence detects provider presence without connecting. The trial always uses its own inert providers. Its documented SDK has no per-note reception API. We do not request an account viewing key.
- The [WASM parser](https://www.npmjs.com/package/@elemental-zcash/zaddr_wasm_parser) wraps zcash_address. Encoding vectors referenced in fixtures/receivers.ts test the format. They cannot receive a demo payment. The rehearsal only permits unambiguous testnet shielded receivers. Address syntax does not prove control.
- In a separately synchronized test wallet use [WalletRead](https://zcash.github.io/librustzcash/rustdoc/latest/zcash_client_backend/data_api/trait.WalletRead.html) and [NoteId](https://docs.rs/zcash_client_backend/latest/zcash_client_backend/wallet/struct.NoteId.html) to obtain one independently observed output. On the buyer machine only, pipe a JSON object with expected and observed fields matching ReturnClaim and Note in src/buyer/receipt.ts to `node scripts/receipt.ts`. Only consistency of supplied fields can be checked. The merchant’s broadcast cannot stand in for a wallet observation. A wallet scanner is not bundled or verified. No BSC/ZEC pair is publicly linked.
- One-time dispute tokens are stored as hashes in the ledger. A real unresolved dispute would escalate to the organizer after 24 hours. No human review system is connected. Timings or amounts could still correlate both sides.

Built by KYUMIN KIM with OpenAI Codex assistance. Original code, system fonts and geometry. No public redistribution license selected. Dependency rights remain with their maintainers.

## Reproducibility

[Browser measurements](evidence/browser/README.md) · [Video and captions](media/README.md) · [Review decisions](review/decisions.md) · [Submission evidence](submission/requirements.md)

The signed-out checks in the release record cover a browser demonstration and playback. They cannot establish live settlement, sponsor approval or acceptance by the event. To reproduce the web release, check out the source commit recorded there, install with npm ci, run npm run build and copy media/pitch.mp4, media/captions.en.srt and media/thumbnail.png into dist. Serve dist over HTTPS with the repository's headers when provided. Keep the prior build for rollback.

### Replay the threshold with public compact blocks

**Run Noir check** now compares two captured sequences of ten Zcash testnet compact blocks. On 26 December 2026, [ZF](https://testnet.lwd.zfnd.org) and [zec.rocks](https://testnet.zec.rocks) each returned heights 4,775,130 through 4,775,139. The first block had two Sapling outputs. Selection deliberately sought a change in that public tree. No wallet, transaction identifier or viewing key was queried.

The browser checks heights, previous hashes, tree count deltas and cross-provider agreement, then runs the synthetic buyer check using the captured start height and two **historical replay** tips. The ninth block leaves the test claim pending. The tenth permits the amount check. Changing a previous hash on **both** copies still stops the calculation. An incorrect amount fails even with ten linked blocks. The Noir Wallet SDK provider remains local.

These records are server summaries. The hash links do not independently validate consensus, decrypt an output or establish ownership. The buyer, memo, scan and payment are synthetic and the sample was never tied to either observed output. No refund was sent.

Run `npm run verify:case` offline or `node scripts/compact-testnet.mjs --depth --sapling 4775130` to read the same public range again. The latter uses the [lightwallet protocol](https://github.com/zcash/lightwallet-protocol/tree/main/walletrpc) and leaves saved records unchanged. The original collection used `--activity --depth --sapling --record`.
