# Last Seat · a real shielded testnet refund

[Redacted observation](evidence.json) · [Rust wallet and scanner](src/main.rs) · [Receipt policy](check.mjs) · [Local report generator](report.mjs)

A merchant test wallet received free TAZ from the [Valar testnet faucet](https://github.com/valargroup/valar-testnet-faucet). The wallet spent that note in an Ironwood transaction with one refund to a separate buyer account and change back to the merchant. The recipient found the incoming note with its own wallet keys. Neither account belonged to an end user. A single operator ran both on one machine.

The memo encrypted the order commitment and net refund amount. Local comparison checks the commitment in that memo against the expected order reference. A separate seat-side check is necessary to verify its original opening. Neither chain enforces the other's state. The expiry and the triggering late payment were simulated. The test did not move real funds or measure an independent customer experience.

## What the measurement covers

1. The merchant used the [Zcash transaction builder](https://zcash.github.io/librustzcash/rustdoc/latest/zcash_primitives/transaction/builder/struct.Builder.html) with a real Ironwood spend, a witness reconstructed from the public commitment tree, return payment, change and the standard fee. The recipient receives the net amount. The merchant pays the fee. The Orchard receiver in a testnet unified address can be used for Ironwood. The decrypted pool here is **Ironwood**. All transaction proofs and signatures use the stock libraries in Cargo.lock.
2. Before broadcast, the recovered outgoing note and a local trial decryption under the separate buyer key had to match. This preflight alone could never confirm payment. The testnet broadcaster is opt-in, checks the network and candidate again, then uses an exclusive single-attempt file. A transport failure must be reconciled by reading the transaction before taking any further action.
3. After broadcast, two public services returned the transaction, linked compact blocks and Ironwood tree snapshots via the [lightwallet protocol](https://github.com/zcash/lightwallet-protocol). The measured bytes from both matched the signed transaction. The buyer used [scan_block](https://docs.rs/zcash_client_backend/latest/zcash_client_backend/scanning/fn.scan_block.html) on every block in the bounded interval. A separately created unrelated test key found no incoming note. The wallet's full transaction decryption matched the shielded note, action index and memo. The reconstructed witness, position and terminal root had to agree.
4. The application requires ten confirmations. The audited window starts at inclusion and stops at the earlier of the common tip and the tenth observation. `blocksChecked` counts this window. `initialObservedDepth` records the first preserved successful check. Both observations come from the buyer wallet. The additional `nineBlockReplay` uses the first nine real blocks of this same interval and a separate ninth-block tree snapshot from both servers. The wallet rescans those nine blocks and checks the witness at that exact height. This historical replay is distinct from the first observation and from the local threshold mutation under `controls`. A one-zatoshi reduction and the other changes under `controls` are local edits to a copy. They never generated more transactions.

The observer used a known test transaction ID to locate the scan window. The two public servers can see the requested IDs and the connection metadata. No wallet secrets left the machine. The scan validates the bounded records provided by these services. It does not run a consensus node, perform an account-wide wallet sync or demonstrate a production Noir Wallet connection. The saved report is a redacted statement of measurements. It intentionally contains no transaction IDs, block heights, addresses, keys, amount, memo, order digest or note index. A third party cannot use the summary alone to prove ownership of a private note.

## Verify the saved result offline

Use Node.js 24 or newer and run `node --test check.test.mjs`. The tests cover the saved report's consistency and local policy with explicitly synthetic fields. They cannot reconstruct the withheld receipt. `report.mjs` requires private local artifacts and fails closed if they are missing.

## Reproduce with new test wallets

Use a fresh, trusted copy of just this directory, Node.js 24 and Rust stable. The measured run used Rust 1.101.0 on macOS ARM64. Test-only seeds and unredacted receipt data are stored in plaintext in the restricted `private/` directory. Do not share that directory, reuse these accounts elsewhere, or run this with existing wallets. The standalone setup supplies a fresh random reference and sample amount, so it can run independently of the original seat commitment. Neither an RPC account nor a wallet extension is needed.

```sh
umask 077
cargo build --locked --release
node setup.mjs
node --test check.test.mjs
```

These commands opt into a free faucet request and read from the public Zcash testnet. Respect the faucet's rate limits. Do not proceed until the faucet has sent and the incoming note has been mined. If the read has no result yet, rerun only the read. A saved claim can be polled again with the same faucet command. Do not remove attempt files to retry an uncertain payment.

```sh
node faucet.mjs --request-test-tokens
node read.mjs
./target/release/seat-zec-receipt check
./target/release/seat-zec-receipt build
./target/release/seat-zec-receipt preflight
```

The next command sends **one public testnet transaction** between the two new test wallets. Monitoring is read-only. If blocks arrive slowly, rerun only the monitor. For a successful local report, keep the output in the restricted directory until reviewed.

```sh
node post.mjs --broadcast-testnet-only
node monitor.mjs --read-testnet
node report.mjs > private/local-report.json
```

`report.mjs` reruns the receipt, funding and preflight checks offline. It reports `pending` until ten linked observations are available. The optional scripts are standalone developer tooling and are never loaded by the browser demonstration.
