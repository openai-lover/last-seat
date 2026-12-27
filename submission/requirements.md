# Last Seat · submission and evidence

## Interactive walkthrough

Replay the last seat, try one zatoshi short, then inspect both testnets.

BSC testnet issued one ticket. A Zcash testnet wallet found one shielded Ironwood output matching the refund. Nine confirmations left it pending. Ten met the rule. One operator ran both wallets. The late payment was simulated and the wallet check does not settle the BSC obligation.

[Project](https://www.hackquest.io/ko/projects/Last-Seat) · [Website](https://last-seat-kyuminkim.vercel.app/) · [English video](https://last-seat-kyuminkim.vercel.app/pitch.mp4) · [X introduction](https://x.com/AlphaGgang/status/2137177079351476635) · [Submission records](../submission/links.json)

## Earlier checks

These records describe prior checks and controls. See the [current guide](../submission/judge.en.md) for this edition.

## Submission receipt · SUBMITTED

The 27 December update changed the X field only. The same submission reopened with the new post, both track selections and the other three links intact. Award eligibility remains subject to review.

2026-12-27 UTC · [Website](https://last-seat-kyuminkim.vercel.app/) · [Pitch](https://last-seat-kyuminkim.vercel.app/pitch.mp4) · X introduction listed above · [Event](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon)

HackQuest confirmed [Last Seat](https://www.hackquest.io/ko/projects/Last-Seat) in the Shielded Labs × NoirWallet track of BNB Privacy Hackathon on 25 December 2026 at 15:53 UTC. The refreshed dashboard listed the entry. We reopened it and verified both track selections and all four URLs. Judging eligibility is unconfirmed.

[Form fields](form.en.md) · [Saved URLs](links.json) · [Judge walkthrough](judge.en.md)

The four submitted destinations are the public codebase, live app, introductory X post and pitch. The English walkthrough shows one public ticket issuance and the redacted shielded refund check. See the [release manifest](../deployments/walkthrough.json) and [video checks](../media/qc.json).

## Shielded Labs × NoirWallet

The [partner brief](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon) calls for a verifiable ZEC flow connected to BNB Chain, public source, reproduction instructions, evidence and identification of new work. The saved brief encourages native ZEC and the NoirWallet adapter. The [BNB Chain announcement](https://www.bnbchain.org/en/blog/introducing-the-bnb-chain-privacy-hackathon-with-65-000-in-base-prizes) lists a closing time of 15 January 2027 at 23:59 UTC.

| Check | Evidence and limits |
| --- | --- |
| Public BSC deployment | [LastSeatDemo](https://testnet.bscscan.com/address/0x6f8A3aFc06CEfc80C9F222cc3b9b49302832A380), [Seat](https://testnet.bscscan.com/address/0xA2955586A124E3EaCdF3EB4c659826Bad34A0028) and [desk](https://testnet.bscscan.com/address/0x69f9C9B5F4dea0a9F0cd90Ec4A3885828b390bd9) are on chain 97. The [two mined transactions](../evidence/seat-public.json) show one issue after expiry. The operator supplied the payment reports and scan clearance. |
| Shielded flow | The [wallet report](../evidence/zcash-trial/evidence.json) records one actual Ironwood testnet refund using free TAZ. The buyer scan and full decryption agreed. The unrelated wallet found no note. The nine-block rescan remained pending. The ten-block scan passed. |
| Connection between records | The [local comparison](../scripts/link-refund.mjs) checked the salted order commitment against the deployment input and private memo. The [redacted result](../evidence/refund-binding.json) confirms the local match. The public record omits the private opening, note and identifiers. An independent viewer cannot verify the original private receipt from that summary. |
| Reproduction and additions | [Source and setup](../README.md), [standalone Rust trial](../evidence/zcash-trial/README.md), [baseline](../PREEXISTING.md). The mined BSC issuance and shielded receipt supersede the [earlier read-only experiment](../evidence/network-boundary.md). The [Noir harness](../src/adapter/noir.ts) remains local. |

The claim is limited to a testnet refund with a private local comparison. There is no independently observed customer, live Noir provider or automatic settlement on BSC. The on-chain mock obligation remains open. The organizer determines whether these records meet the prize standard.

The [platform guide](https://www.hackquest.io/blog/Best-Practices-for-Successful-Web3-Hackathon-Project-Submissions) gives general submission guidance. The submission receipt confirms the entry. It does not determine participant eligibility, finalist obligations or awards.
