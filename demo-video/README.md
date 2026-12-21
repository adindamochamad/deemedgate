# Demo Video Production

## Final deliverable
- **[final/hackathon-demo.mp4](final/hackathon-demo.mp4)** — 151.0s cinematic hackathon demo (English): Grok cinematic hook/problem/closing + real production screenshots + English VO + original ambient music + burned-in English subtitles.
- Guided tours in `research/`, `storyboard/`, `scripts/`, `production/` are the planning chain.
- Fallback editable motion walkthrough (same product story, no generated actors): `assets/screen-recordings/existing-english-motion-walkthrough-v2.mp4` (docs/video/deemedgate-demo-v2.mp4).

## No-fake-UI rule
All product frames are real production screenshots (1920×1080). Generated footage only shows people/offices. The third clip's model-generated signage is covered by the DeemedGate logo panel.

## Re-render
`python3 demo-video/production/render_final.py` (edge frames pre-extracted under `assets/cinematic-frames/`; uses `docs/video/render_demo_v2.py` product pipeline).

## QA
`python3 demo-video/production/verify_final.py` → `reports/verification-final.json`, `final-contact-sheet.jpg`.
