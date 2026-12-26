# Last Seat · English walkthrough

[Play the video](https://last-seat-kyuminkim.vercel.app/pitch.mp4) · [Transcript](script.en.md) · [English subtitles](captions.en.srt) · [Capture log](capture.json) · [Technical checks](qc.json)

The film opens with a simulated booking. **Check both testnets** opens the recorded results in the deployed app. The ticket belongs to the second reservation. The buyer-side shielded output matches after ten confirmations. The two test accounts belong to the operator. The late payment and the merchant’s scan clearance were simulated.

| Time | What to check |
| --- | --- |
| 00:13 | Compare the public issuance with the separate Zcash testnet observation. |
| 00:37 | The receiving wallet found one Ironwood output. Only the redacted result is shown. |
| 01:10 | Remove the issuance event from a copy, then restore it. The original transaction stays intact. |
| 01:29 | The nine-block prefix stays pending. The ten-block scan matches. |
| 01:42 | A separate Noir Wallet SDK exercise uses a local provider. A synthetic refund one zatoshi short fails. |
| 02:09 | Open the app and choose **Check both testnets**. |

The Zcash testnet transfer used a private wallet scan outside the browser. Noir did not send that payment. The BSC contract has no authority to settle refunds. [Public ticket receipts](../evidence/seat-public.json), [wallet experiment](../evidence/zcash-trial/evidence.json) and [redacted comparison](../evidence/refund-binding.json) document these boundaries. The public summary cannot independently prove private delivery.

## Capture and timing

An isolated Chrome profile opened the deployed HTTPS site. The recorder used visible buttons, including the manual steps in the booking replay. The clip combines full application views with unaltered dialog captures and editorial labels. Timings in the video include reading holds. The 128 seconds between BSC records and the confirmation count come from recorded evidence. The click durations in the capture log measure browser responses to the saved data.

The English narration is synthetic speech from OpenAI Sound. Captions are burned in and provided separately. No music, wallet credentials, private receipts or source voice files are included.

## Reproduction

Use Node 25, Chrome, FFmpeg with libass and libx264, and ffprobe. From this repository, run the following commands to check an existing video. The MP4 is distributed through the public app and may be absent in a source checkout. Place a copy in media/pitch.mp4 before checking it.

```sh
cd media/editor
npm ci
node qc.mjs ../timeline.json
```

The editor includes optional Apple silicon binaries. Other platforms can set FFMPEG and FFPROBE to absolute paths. Run the next command in a disposable checkout with the matching evidence files. It replaces media outputs. An optional final argument selects an authorized narration WAV. Omit it to create a silent captioned take.

```sh
node render.mjs ../timeline.json https://last-seat-kyuminkim.vercel.app/
```

The renderer validates the panel text and the removed-event control before encoding. It keeps a temporary capture directory for review. Set TAKE_DIR to a new local directory to choose its location. Only use USE_TAKE=1 to reassemble a capture from that same directory. Browser and deployed application revisions can change the result.
