# Render Config

- Output: `demo-video/final/hackathon-demo.mp4`
- 1920×1080, 30 fps, H.264 CRF 18, yuv420p, AAC 192k, faststart
- Durasi target 140 dtk (rentang master prompt 120–150)
- Subtitle: burned-in ID + `scripts/subtitles.srt`
- Toolchain terverifikasi: FFmpeg 8.1.2, Python/Pillow/NumPy, Node 22 untuk tes aplikasi (50/50)
- Tool generatif terverifikasi tersedia: Grok Imagine via `GenerateVideo` (maks 15 dtk/klip); ElevenLabs speech/video (kredit, wajib estimate). Versi persis "Grok Imagine Video 1.5" tidak dapat dipilih eksplisit dari tool.
