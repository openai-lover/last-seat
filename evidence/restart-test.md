# Local fault injection

Run npm run verify:case to reproduce the [six order checks](refund-redacted.json) and [seat test](seat.json). For each ordering the adapter starts with fresh random references and independent incoming and refund references. The first dispatch reservation atomically enters an uncertain state in SQLite. A close and reopen of that file models the worker losing its reply. The second notice cannot obtain a dispatch reservation. All six left one ticket for B, one obligation for A and no extra reservation.

Elapsed times in milliseconds were 25.299, 6.086, 5.178, 5.077, 4.445 and 5.084 including temporary database setup, identifier generation and local SDK exercise. These are different cases, not a network benchmark. The case clock uses seconds 160, 250, 253, 258 and 325 for the first deadline, grace end, second reservation and the two observed payments. All outputs, heights and receipt confirmations in the payment harness are synthetic.

The buyer comparison is a separate local calculation. It leaves the uncertain merchant state unresolved. A real wallet would require a synchronized scan, no reorganization, the chosen shielded receiver and at least ten confirmations under the rehearsal policy. A missing memo, scan gap, insufficient amount, duplicate output or missing authority keeps the case open. The unique key is network, transaction, pool and output index. A separately observed return must match the approved amount, with fees paid separately by the merchant.

[Live read only](bsc-health.json) is limited to the chain and block queries. No live settlement, confirmation, refund, testnet issuance or proof of receipt.
