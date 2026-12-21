"""QA the encoded final video: decode, loudness, motion, black frames, frames."""
import json
import subprocess
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
VIDEO = ROOT / "demo-video/final/hackathon-demo.mp4"
OUT = ROOT / "demo-video/reports"
FONT = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 14)


def frame(t):
    data = subprocess.run(
        ["ffmpeg", "-v", "error", "-ss", str(t), "-i", str(VIDEO),
         "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-"],
        capture_output=True, check=True).stdout
    return Image.open(BytesIO(data)).convert("RGB")


def main():
    info = json.loads(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", str(VIDEO)]))
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    a = next(s for s in info["streams"] if s["codec_type"] == "audio")
    duration = float(info["format"]["duration"])
    assert (v["width"], v["height"]) == (1920, 1080)
    assert abs(duration - 151) < 0.2
    assert float(a["duration"]) > 150.5
    dec = subprocess.run(["ffmpeg", "-v", "error", "-i", str(VIDEO), "-f", "null", "-"],
                         capture_output=True, check=True)
    assert not dec.stderr.strip()
    loud = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(VIDEO), "-vn", "-af",
         "loudnorm=I=-16:TP=-2:LRA=7:print_format=json", "-f", "null", "-"],
        capture_output=True, check=True).stderr.decode()
    levels, _ = json.JSONDecoder().raw_decode(loud[loud.rfind("{"):])
    assert -20 < float(levels["input_i"]) < -13
    assert float(levels["input_tp"]) < -1.0
    # Black-frame scan every 5s (mean luminance) excluding nothing: all editorial frames are bright.
    dark = []
    for t in range(0, 151, 5):
        mean = float(np.asarray(frame(t).resize((320, 180))).mean())
        if mean < 12:
            dark.append(t)
    assert not dark, f"dark frames at {dark}"
    times = [2, 10, 20, 32, 46, 60, 75, 85, 96, 100, 112, 124, 139, 146, 149]
    sheet = Image.new("RGB", (1920, 1080), "#e8eef5")
    for i, t in enumerate(times):
        f = frame(t)
        f.save(OUT / f"final-{t:03}.jpg", quality=92)
        th = f.resize((480, 270))
        ImageDraw.Draw(th).text((8, 5), f"{t}s", font=FONT, fill="#16243a")
        sheet.paste(th, (i % 4 * 480, i // 4 * 270))
    sheet.save(OUT / "final-contact-sheet.jpg", quality=95)
    # Motion in cinematic hook and product demo regions.
    def delta(t):
        x = np.asarray(frame(t).crop((40, 340, 1800, 830))).astype(float)
        y = np.asarray(frame(t + 0.5).crop((40, 340, 1800, 830))).astype(float)
        return float(np.abs(x - y).mean())
    motion_cine, motion_prod = delta(3), delta(45)
    assert motion_cine > 0.05 and motion_prod > 0.05
    report = {
        "video": "demo-video/final/hackathon-demo.mp4",
        "duration_seconds": duration, "width": 1920, "height": 1080,
        "fps": v["avg_frame_rate"], "file_bytes": int(info["format"]["size"]),
        "decode_errors": 0, "dark_frame_scan": "pass",
        "integrated_lufs": float(levels["input_i"]),
        "true_peak_dbtp": float(levels["input_tp"]),
        "motion_cinematic_mean_delta": motion_cine,
        "motion_product_mean_delta": motion_prod,
        "language": "English narration + burned-in English captions; subtitles.srt",
        "cinematic_clips": ["c1-hook-office.mp4", "c2-problem-hands.mp4", "c3-closing-office.mp4"],
    }
    (OUT / "verification-final.json").write_text(json.dumps(report, indent=2))
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
