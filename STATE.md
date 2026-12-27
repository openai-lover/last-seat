# SUBMITTED · Last Seat

## Interactive walkthrough

Replay the last seat, try one zatoshi short, then inspect both testnets.

BSC testnet issued one ticket. A Zcash testnet wallet found one shielded Ironwood output matching the refund. Nine confirmations left it pending. Ten met the rule. One operator ran both wallets. The late payment was simulated and the wallet check does not settle the BSC obligation.

[Project](https://www.hackquest.io/ko/projects/Last-Seat) · [Website](https://last-seat-kyuminkim.vercel.app/) · [English video](https://last-seat-kyuminkim.vercel.app/pitch.mp4) · [X introduction](https://x.com/AlphaGgang/status/2137177079351476635) · [Submission records](submission/links.json)

## Earlier checks

These records describe prior checks and controls. See the [current guide](submission/judge.en.md) for this edition.

Check both testnets opens the public testnet seat timeline and a redacted wallet report. BSC issued once. A separate Rust scanner found one shielded Ironwood testnet refund with the order commitment. Nine confirmations remained pending and ten matched. The late payment was simulated. Both test accounts belong to the operator. No real funds or independent customer were involved.

[Try the demo](https://last-seat-kyuminkim.vercel.app/) · [Watch the English walkthrough](https://last-seat-kyuminkim.vercel.app/pitch.mp4) · [Read the captions](media/script.en.md) · [Judge guide](submission/judge.en.md)

[Media checks](media/qc.json) · [Release manifest](deployments/walkthrough.json) · [Submission links](submission/links.json)

## Earlier submissions and checks

These notes describe the original release. The testnet evidence above supersedes its earlier limits.

2026-12-25 UTC · Shielded Labs × NoirWallet · KYUMIN KIM

HackQuest confirmed [Last Seat](https://www.hackquest.io/ko/projects/Last-Seat) in the Shielded Labs × NoirWallet track of BNB Privacy Hackathon on 25 December 2026 at 15:53 UTC. The refreshed dashboard listed the entry. We reopened it and verified both track selections and all four URLs. Judging eligibility is unconfirmed.

Two independent eth_call simulations on one BSC testnet provider executed the seat logic without persisting state. Two Zcash testnet sources agreed on historical data. Shielded payment, scan and refund remain simulated. [Network evidence](evidence/network-boundary.md).

See [form fields](submission/form.en.md), [actual links](submission/links.json), [event requirements](submission/requirements.md) and [published app checks](deployments/release.json). No public chain write or real payment. The announced deadline is 2027-01-15 23:59 UTC.

## Earlier development notes


# Last Seat

BUILDING · 2026-12-25T10:21:02.447Z UTC. About 21 days to the stated deadline of 2027-01-15 23:59 UTC.

First check — Zcash testnet and BSC 97, local Solidity VM first. Local development and free, read-only tests only. No authorization for live credentials, mainnet, external publications or payments inferred. No remote linked, no confirmed deployment or submission.

Next run npm install then npm test.

## Local verification

2026-12-25 10:31 UTC · BLOCKED for end-to-end claims. Eleven tests passed. Local VM issued one ticket. Six synthetic payment cases passed restart checks. Two read-only BSC queries succeeded. No live wallet scanner or transaction was available. All independent public links and application status require reconciliation. Continue with npm run verify:case.
