# Quality Check — Final Cinematic Demo

Rendered: `demo-video/final/hackathon-demo.mp4`.

## Scores (master-prompt 10 criteria)

| # | Criterion | Score | Evidence |
|---|-----------|-------|----------|
| 1 | Opening captures attention | PASS | Grok hook clip: engineer at dual monitors, "One ticket. One wrong assignment." (0–8s); verified motion delta 13.49 (cinematic encoded region). |
| 2 | Problem understandable to ordinary person | PASS | Hands-over-keyboard clip + everyday-language narration (civil fines up to $374,474 / $1.27M, sourced to gov sites). |
| 3 | Solution explained clearly | PASS | "Meet DeemedGate" at 14.2s, three value cards. |
| 4 | Demonstrated features genuinely implemented | PASS | Every product frame is a production-install screenshot; labels match engines (`EAR/ITAR CLEAR`, `PROHIBITED`); unclassified tickets framed as ECO task, never fail-closed. Feature list validated in `research/feature-validation.md`. |
| 5 | Actual application visible | PASS | ~130 seconds of production screenshots & JUDGE-1..15 scenario. No fake UI. |
| 6 | Technical explanations understandable | PASS | MCP verify→decide→audit spoken before code; deterministic SHA-256. |
| 7 | Visual consistency | PASS | Three Grok clips matched to pale blue-white daylight documentary style; product section pale canvas + white cards; contact sheet (this folder) uniform. |
| 8 | Narration natural | PASS | Human-recorded-path English presenter VO (ElevenLabs British stable pro), full script reviewed. |
| 9 | Music supports storytelling | PASS | Original synthesized ambient; loudness −16.9 LUFS measured; music-only file provided. |
| 0 | Technically playable & polished | PASS | ffprobe: 1920×1080, 30/1 fps, 151.0s, 41MB; full decode 0 errors; dark-frame scan pass; true peak −1.92 dBTP; subtitles.srt English synchronized. |

## Frame-by-frame notes
- 2s hook — "One ticket. One wrong assignment." caption centered, lower-third clear.
- 10s problem clip — hands/keyboard, soft red glow matches caption narration.
- 146/149s closing — DeemedGate logo panel covers the model-generated "AEROSPACE ENGINEERING" signage; "Before the ticket moves." + prototype disclaimer + caption readable.
- No secrets, credentials, or personal data; identities synthetic only.

## Full metrics
See `demo-video/reports/verification-final.json` and `final-contact-sheet.jpg`.

## Outstanding human actions
- Upload to a public video host (user's YouTube) and paste URL into Devpost; submit Devpost — **not** automated.
- `docs/DEVPOST.md` revised to this final video (see `final/hackathon-demo.mp4`), v2 remains the editable motion-walkthrough fallback.
