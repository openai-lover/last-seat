# Last Seat

## Judge walkthrough · 26 December 2026

Run Noir check compares two saved Zcash testnet sources across 10 linked blocks. Nine confirmations leave the sample pending. Break the chain or subtract one zatoshi to see the refund stay open. The Noir Wallet SDK uses a local provider. The ticket and refund are simulated. No shielded transfer or wallet scan was performed.

[Open the interactive check](https://last-seat-kyuminkim.vercel.app/) · [Watch the new pitch](https://last-seat-kyuminkim.vercel.app/pitch.mp4) · [Verification capture](../media/capture.json)

## Previous submission record

## HackQuest entry fields

BNB Privacy Hackathon · SUBMITTED · 2026-12-25 UTC

Project — Last Seat

Prize track — Shielded Labs × NoirWallet

Codebase URL — https://github.com/openai-lover/last-seat

App website URL — https://last-seat-kyuminkim.vercel.app/

URL of your X post introducing the product — https://x.com/AlphaGgang/status/2136671282091683843

Video pitch URL — https://last-seat-kyuminkim.vercel.app/pitch.mp4

Custom Track — Shielded Labs × NoirWallet

HackQuest confirmed [Last Seat](https://www.hackquest.io/ko/projects/Last-Seat) in the Shielded Labs × NoirWallet track of BNB Privacy Hackathon on 25 December 2026 at 15:53 UTC. The refreshed dashboard listed the entry. We reopened it and verified both track selections and all four URLs. Judging eligibility is unconfirmed.

Two independent eth_call simulations on one BSC testnet provider executed the seat logic without persisting state. Two Zcash testnet sources agreed on historical data. Shielded payment, scan and refund remain simulated. [Network evidence](../evidence/network-boundary.md).

## Saved project profile

The last seat belongs to B. Can the late buyer get a shielded refund without moving the ticket? Change one zatoshi to test the refund check.

Last Seat separates ticket ownership from refund evidence. Replay an expired reservation and late payment. The contract issues one ticket to B. Remove one zatoshi from the simulated amount received by A and the claim reopens, even if the merchant recorded a refund. A real wallet would still have to scan the output.

Two temporary BSC testnet calls each issued one synthetic seat and rejected six conflicting calls. Two Zcash testnet sources agreed on historical blocks unrelated to this purchase. The Noir Wallet SDK ran with a simulated provider. No real ZEC payment, refund or public contract deployment occurred.

KYUMIN KIM is the solo builder of Last Seat. I designed the use case and used OpenAI Codex for implementation, tests and English demo production.

## Supporting project description

Shielded Labs × NoirWallet — Bringing ZEC to BNB Chain · KYUMIN KIM · solo

One seat. One protected refund.

A late buyer needs a refund without taking another buyer’s seat. A locally executed Solidity contract issues a ticket only to the current generation. A merchant ledger survives duplicate notices. A separate buyer-side check compares the synthetic shielded output to the net amount and return reference. The Noir Wallet SDK uses a recording provider. Real shielded receipt, BSC deployment and wallet scanner integration are pending.

Replay the expiration, inspect the seat event, then reduce the expected refund by one zatoshi. The claim stays open. The merchant must act honestly. OpenAI Codex assisted development, testing and presentation. No redistribution license selected.

## Review links

[Website](https://last-seat-kyuminkim.vercel.app/) · [Pitch](https://last-seat-kyuminkim.vercel.app/pitch.mp4) · [Source](https://github.com/openai-lover/last-seat) · [Verification](https://github.com/openai-lover/last-seat/blob/main/submission/requirements.md)

OpenAI tools assisted with implementation and media.
