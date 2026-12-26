# Last Seat

[Open the live app](https://last-seat-kyuminkim.vercel.app/) · [Pitch URL](https://last-seat-kyuminkim.vercel.app/pitch.mp4) · [Submission checks](requirements.md)

**Can a merchant show that B got the last seat and A got the refund?** Each claim needs different evidence.

1. Choose **Check both testnets**. A’s 30-second hold and 90-second grace period elapsed. After 128 seconds the [BSC testnet receipt](https://testnet.bscscan.com/tx/0xc945f94f600e026d04a78461220dafa2666910702d38b028a8737b4db75a7ad7) records one ticket for the second reservation.
2. Choose **Remove issue event**. The altered copy fails the ticket check. **Restore issue event** brings the valid timeline back. Neither action writes to a blockchain.
3. Read the [buyer wallet report](../evidence/zcash-trial/evidence.json). The Rust wallet found one incoming Ironwood note. An unrelated test wallet found zero. Two lightwallet servers supplied matching blocks and commitment trees. The first observation had two confirmations. A historical rescan through the ninth block stayed pending. The tenth met the application rule.
4. Inspect the [order check](../evidence/refund-binding.json). The encrypted memo and net amount matched the order committed on BSC. A separate local copy one zatoshi short failed. No second refund was sent.

The browser checks saved records. The [Rust reproduction](../evidence/zcash-trial/README.md) uses fresh test wallets. The [BSC verifier](../scripts/link.mjs) can independently query public state. The original Zcash receipt is private.

One operator ran both wallets and simulated the late payment and scan clearance. The BSC contract still shows a mock refund due. The check cannot automatically close that obligation. The earlier **Run Noir check** exercise uses a simulated provider and unrelated historical blocks. Its [earlier capture](../media/capture.json) and [release record](../deployments/walkthrough.json) are separate from the testnet evidence above.
