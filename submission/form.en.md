# Last Seat

## HackQuest update · 26 December 2026

### Description

A’s payment is late and B has the last ticket. Can A verify a refund without taking B’s seat? Last Seat pairs public BNB ticket issuance with a private Zcash wallet check for the same order.

### Progress

BSC testnet issued one ticket to B. A’s Zcash testnet wallet found one shielded Ironwood refund. Its memo and amount matched the order. The nine-block rescan stayed pending. Ten blocks met the rule. A copy one zatoshi short failed.

### Deployment

BSC testnet (97) · LastSeatDemo 0x6f8A3aFc06CEfc80C9F222cc3b9b49302832A380. One operator ran both test wallets. The late payment and scan clearance were simulated. The local refund check leaves the BSC obligation open.

[Seat contract](https://testnet.bscscan.com/address/0xA2955586A124E3EaCdF3EB4c659826Bad34A0028) · [Replacement desk](https://testnet.bscscan.com/address/0x69f9C9B5F4dea0a9F0cd90Ec4A3885828b390bd9) · [Reservation](https://testnet.bscscan.com/tx/0xf522db32121eb4abb63bf3380ecbdfcd86a73e30876888eaf14fecd43e2a6c6a) · [Ticket issuance](https://testnet.bscscan.com/tx/0xc945f94f600e026d04a78461220dafa2666910702d38b028a8737b4db75a7ad7) · [Wallet experiment](../evidence/zcash-trial/README.md) · [Order comparison](../evidence/refund-binding.json)

## What judges can check

Choose **Check both testnets** in the [live app](https://last-seat-kyuminkim.vercel.app/). Remove the issue event from a copy of the saved timeline. The check fails even though the refund report still matches. Restore the event to recover one issue.

The public contract commits to a salted order. The shielded memo carries that commitment and the approved quantity. A local comparison checks the opening, recipient, output and amount. The public report withholds the original receipt, so it cannot independently prove a private payment. The Rust wallet performed the actual testnet scan. The Noir Wallet SDK exercise uses a local provider. No bridge, automatic settlement or real funds were involved.

## Submission history

On 27 December 2026, HackQuest confirmed the update to the existing entry. Reopening the submission showed the new X link alongside the original repository, app and video URLs. Both track selections remained intact. The video URL serves the new English walkthrough.

## HackQuest entry fields

BNB Privacy Hackathon · SUBMITTED · Updated 2026-12-27 UTC

Project — Last Seat

Prize track — Shielded Labs × NoirWallet

Codebase URL — https://github.com/openai-lover/last-seat

App website URL — https://last-seat-kyuminkim.vercel.app/

URL of your X post introducing the product — https://x.com/AlphaGgang/status/2137124146601709885

Video pitch URL — https://last-seat-kyuminkim.vercel.app/pitch.mp4

Custom Track — Shielded Labs × NoirWallet

HackQuest confirmed [Last Seat](https://www.hackquest.io/ko/projects/Last-Seat) in the Shielded Labs × NoirWallet track of BNB Privacy Hackathon on 25 December 2026 at 15:53 UTC. The refreshed dashboard listed the entry. We reopened it and verified both track selections and all four URLs. Judging eligibility is unconfirmed.

## Credits

KYUMIN KIM built Last Seat as a solo project with OpenAI Codex assistance for implementation, testing, design and English media. The [original concept](../PREEXISTING.md) predates the code. This round adds persistent BSC issuance, an actual testnet refund, a Rust recipient scan and a local order comparison.

## Review links

[Website](https://last-seat-kyuminkim.vercel.app/) · [Pitch](https://last-seat-kyuminkim.vercel.app/pitch.mp4) · [Source](https://github.com/openai-lover/last-seat) · [Verification](https://github.com/openai-lover/last-seat/blob/main/submission/requirements.md)

OpenAI tools assisted with implementation and media.
