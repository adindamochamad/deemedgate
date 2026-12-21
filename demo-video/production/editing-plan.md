# Editing Plan

Basis: renderer v2 yang sudah terverifikasi (`docs/video/render_demo_v2.py`) diadaptasi ke timeline Indonesia, atau render ulang screen recording bila tersedia. Tidak menimpa source aplikasi.

- Struktur: 7 scene storyboard, hard-block preview ±0:58, bukti transisi naratif ±1:19.
- Gerak: kartu UI masuk berjenjang, push-in lambat, transisi geser halus; tanpa transisi repetitif berlebihan.
- Teks: headline Indonesia besar, subtitle Indonesia burned-in + SRT terpisah sinkron VO.
- Bukti: crop UI diperbesar agar verdict/error Jira terbaca di 1080p; anotasi editorial terpisah dari UI.
- Final: `final/hackathon-demo.mp4`, H.264 yuv420p, 1920×1080, 30fps, faststart.
- QA wajib: decode penuh tanpa error, cek frame hitam, loudness, subtitle, baca ulang frame hasil encode (bukan hanya preview).
