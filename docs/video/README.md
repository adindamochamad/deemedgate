# DeemedGate demo video

## Current cut

`deemedgate-demo-v2.mp4` — 1920×1080, 30 fps, 2:35.

The original `deemedgate-demo.mp4` is preserved.

Visual reference: https://x.com/jjncck/status/2125403937939640747

The new cut uses the reference's pale-blue canvas, layered cards, soft shadows,
and eased movement. It does not reuse the reference's footage, music, or branding.

## What changed

- Animated card entrances, layered transitions, gentle push-ins, and chapter labels.
- Cropped production UI evidence: the workflow rejection is readable at video size.
- Animated explanatory steps distinguish the recorded UI from editorial annotations.
- A hard-block preview begins at 0:58.8; the narrated workflow sequence begins at 1:19.1.
- Subtitle timing follows the actual narration. Regulatory names and issue keys were
  corrected against the source script after local speech recognition.
- Narration normalized toward -16 LUFS; quiet original synthesized music and chapter accents.
- Burned-in captions and a separate English SRT file. No embedded subtitle track,
  so players cannot accidentally display the captions twice.

## Evidence and scope

This is an **edited motion walkthrough of production screenshots**, not a new
continuous screen recording. Cards showing product UI are cropped from
`../screenshots/`. Explanatory cards and arrows are editorial, not new app features.
The captures contain synthetic demo profiles. Their issue keys reflect the
recording session; resetting the sample program changes those keys.

The English voice track is retained from the previous cut (Daniel, ElevenLabs).
This edit does not independently validate the narration's legal assertions.
On-screen exposure is labelled as an illustrative demo calculation, not measured
loss prevention. The app is a prototype compliance aid, not a legal determination.

## Rebuild

Requirements: Python 3, Pillow, NumPy, FFmpeg with libx264, and the macOS system fonts.

From the repository root:

```bash
python3 docs/video/render_demo_v2.py --preview
python3 docs/video/render_demo_v2.py
python3 docs/video/verify_demo_v2.py
```

Editable inputs:

- `render_demo_v2.py`: timeline, layout, animation, crop coordinates, audio synthesis.
- `captions_v2.json`: checked transcript and timings.
- `narration.mp3`: original narration.
- `../screenshots/`: recorded production evidence.

Optional alignment refresh:

```bash
# Requires faster-whisper; its base.en model may be downloaded on first use.
python3 docs/video/align_narration.py
```

Generated files:

- `v2/storyboard.jpg`: overview of the edited sequence.
- `v2/preview-*.jpg`: scene previews.
- `v2/timeline.json`: scene starts and editorial text.
- `v2/deemedgate-demo-v2.en.srt`: uploadable English captions.
- `v2/original-ambient.wav`: original synthesized audio bed.
- `v2/verification.json`: automated media checks.

No publishing, app deployment, or repository commit is performed by these scripts.
