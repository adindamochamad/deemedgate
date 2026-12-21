"""Verify the encoded deliverable, not just renderer previews."""

import json
import subprocess
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from render_demo_v2 import DURATION, FPS, H, SCENES, W, caption_entries, font


ROOT = Path(__file__).resolve().parent
VIDEO = ROOT / "deemedgate-demo-v2.mp4"
OUT = ROOT / "v2"


def video_frame(t):
    output = subprocess.run(
        ["ffmpeg", "-v", "error", "-ss", str(t), "-i", str(VIDEO),
         "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-"],
        capture_output=True, check=True,
    )
    return Image.open(BytesIO(output.stdout)).convert("RGB")


def main():
    info = json.loads(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", str(VIDEO)]
    ))
    video = next(s for s in info["streams"] if s["codec_type"] == "video")
    audio = next(s for s in info["streams"] if s["codec_type"] == "audio")
    assert (video["width"], video["height"]) == (W, H)
    assert video["avg_frame_rate"] == f"{FPS}/1"
    assert abs(float(info["format"]["duration"]) - DURATION) < .1
    assert float(audio["duration"]) >= 154.9
    assert not any(s["codec_type"] == "subtitle" for s in info["streams"])
    assert (OUT / "deemedgate-demo-v2.en.srt").exists()
    starts = [s[0] for s in SCENES]
    assert starts == sorted(set(starts))
    assert any(s[1] == "block" and s[0] < 60 for s in SCENES)
    for _, _, _, title, subtitle in SCENES:
        assert font(65, True).getlength(title) < 1740, title
        assert font(26).getlength(subtitle) < 1740, subtitle
    captions = caption_entries()
    for i, caption in enumerate(captions):
        assert 0 <= caption["start"] < caption["end"] <= DURATION
        assert font(27).getlength(caption["text"]) < 1800
        if i:
            assert captions[i - 1]["end"] <= caption["start"]
    decode = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(VIDEO), "-f", "null", "-"],
        capture_output=True, check=True,
    )
    assert not decode.stderr.strip(), decode.stderr.decode()
    loudness = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(VIDEO), "-vn",
         "-af", "loudnorm=I=-16:TP=-1.5:LRA=7:print_format=json",
         "-f", "null", "-"],
        capture_output=True, check=True,
    ).stderr.decode()
    levels, _ = json.JSONDecoder().raw_decode(loudness[loudness.rfind("{"):])
    assert -20 < float(levels["input_i"]) < -13, levels
    assert float(levels["input_tp"]) < -.4, levels
    times = [4, 19, 30, 46, 59.9, 75, 85, 96, 99.8, 112, 124, 139, 146, 152]
    sheet = Image.new("RGB", (1920, 1080), "#e8eef5")
    for i, t in enumerate(times):
        frame = video_frame(t)
        frame.save(OUT / f"encoded-{t:05.1f}.jpg", quality=94)
        thumb = frame.resize((480, 270), Image.Resampling.LANCZOS)
        ImageDraw.Draw(thumb).text((8, 5), f"{t:.1f}s", fill="#16243a", font=font(14, True))
        sheet.paste(thumb, (i % 4 * 480, i // 4 * 270))
    sheet.save(OUT / "encoded-contact-sheet.jpg", quality=95)
    # Mid-scene card region, excluding captions and the progress bar.
    a = np.asarray(video_frame(45).crop((40, 340, 1800, 830))).astype(float)
    b = np.asarray(video_frame(45.5).crop((40, 340, 1800, 830))).astype(float)
    motion = float(np.abs(a - b).mean())
    assert motion > .05, f"Expected moving UI cards, got {motion}"
    report = {
        "video": str(VIDEO.relative_to(ROOT.parent.parent)),
        "duration_seconds": float(info["format"]["duration"]),
        "width": W, "height": H, "fps": FPS,
        "file_bytes": int(info["format"]["size"]),
        "decode_errors": 0,
        "subtitle_count": len(captions),
        "caption_timeline_valid": True,
        "title_and_caption_fit": True,
        "integrated_lufs": float(levels["input_i"]),
        "true_peak_dbtp": float(levels["input_tp"]),
        "mid_scene_motion_mean_pixel_delta": motion,
        "hard_block_preview_seconds": 58.8,
        "source": "Recorded production screenshots; animated editorial walkthrough",
    }
    (OUT / "verification.json").write_text(json.dumps(report, indent=2))
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
