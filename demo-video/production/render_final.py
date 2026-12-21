"""Final English hackathon demo: cinematic support + real product evidence.

Reuses the verified v2 motion renderer for product scenes. Cinematic clips are
supporting footage only; all product UI is recorded production screenshots.
Run: python3 demo-video/production/render_final.py
"""
import importlib.util
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
V2_PATH = ROOT / "docs/video/render_demo_v2.py"
spec = importlib.util.spec_from_file_location("render_demo_v2", V2_PATH)
v2 = importlib.util.module_from_spec(spec)
spec.loader.exec_module(v2)

OUT = ROOT / "demo-video"
CLIPS = OUT / "assets/cinematic-clips"
FRAMES = OUT / "assets/cinematic-frames"
DURATION = 151
v2.DURATION = DURATION
CAPTIONS = v2.caption_entries()


def extract_frames(name, seconds):
    dest = FRAMES / name
    dest.mkdir(parents=True, exist_ok=True)
    if len(list(dest.glob("*.jpg"))) < int(seconds * 30) - 5:
        subprocess.run([
            "ffmpeg", "-y", "-v", "error", "-i", str(CLIPS / f"{name}.mp4"),
            "-vf", "fps=30,scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080",
            "-frames:v", str(int(seconds * 30)), str(dest / "%04d.jpg"),
        ], check=True)
    return sorted(dest.glob("*.jpg"))


C1 = extract_frames("c1-hook-office", 8.0)
C2 = extract_frames("c2-problem-hands", 6.2)
C3 = extract_frames("c3-closing-office", 6.0)


def clip_frame(files, local):
    idx = min(len(files) - 1, max(0, int(local * 30)))
    return Image.open(files[idx]).convert("RGBA")


def gradient(im):
    overlay = Image.new("RGBA", im.size)
    d = ImageDraw.Draw(overlay)
    for y in range(650, 1080):
        a = int(150 * (y - 650) / 430)
        d.line([(0, y), (1920, y)], fill=(8, 20, 38, a))
    im.alpha_composite(overlay)


def caption(im, t):
    entry = next((c for c in CAPTIONS if c["start"] <= t < c["end"]), None)
    if not entry:
        return
    width = v2.font(27).getlength(entry["text"]) + 44
    x = (1920 - width) / 2
    ImageDraw.Draw(im).rounded_rectangle((x, 992, x + width, 1045), 14, fill="#17283e")
    v2.centered(im, 1003, entry["text"], 27, "#ffffff")


def cinematic(t):
    if t < 8.0:
        im = clip_frame(C1, t)
        gradient(im)
        v2.text(im, (90, 760), "One ticket. One wrong assignment.", 56, "#ffffff", True)
        v2.text(im, (90, 835), "An illegal export — without anything leaving the office.", 28, "#d7e6f5")
    elif t < 14.2:
        im = clip_frame(C2, t - 8.0)
        gradient(im)
        v2.text(im, (90, 760), "Deemed export, explained plainly.", 56, "#ffffff", True)
        v2.text(im, (90, 835), "Releasing controlled technology to a foreign person inside the U.S.", 28, "#d7e6f5")
    else:
        im = clip_frame(C3, t - 144.0)
        gradient(im)
        # Cover model-generated signage with the real project lockup.
        d = ImageDraw.Draw(im)
        d.rounded_rectangle((545, 82, 1375, 268), 24, fill=(255, 255, 255))
        d.rounded_rectangle((585, 112, 645, 172), 14, fill=v2.BLUE)
        v2.text(im, (598, 118), "D", 38, "#ffffff", True)
        v2.text(im, (665, 118), "DeemedGate", 44, v2.INK, True)
        v2.text(im, (667, 178), "Deterministic EAR & ITAR gate for Jira", 24, v2.MUTED)
        v2.text(im, (90, 790), "Before the ticket moves.", 56, "#ffffff", True)
        v2.centered(im, 900, "Prototype compliance aid — not a legal determination", 22, "#d7e6f5")
    v2.text(im, (90, 54), "DEEMEDGATE  /  HACKATHON DEMO", 20, "#ffffff", True)
    caption(im, t)
    return im.convert("RGB")


def blend(a, b, p):
    return Image.blend(a.convert("RGB"), b.convert("RGB"), p)


def frame(t):
    if t < 13.7:
        return cinematic(t)
    if t < 14.7:
        return blend(cinematic(t), v2.frame(t, CAPTIONS), (t - 13.7) / 1.0)
    if t < 143.5:
        return v2.frame(t, CAPTIONS)
    if t < 144.5:
        return blend(v2.frame(t, CAPTIONS), cinematic(t), (t - 143.5) / 1.0)
    return cinematic(t)


def write_srt():
    lines = []
    for i, c in enumerate(CAPTIONS):
        lines.append(f"{i+1}\n{v2.timecode(c['start'])} --> {v2.timecode(c['end'])}\n{c['text']}\n")
    (OUT / "scripts/subtitles.srt").write_text("\n".join(lines))
    (OUT / "scripts/subtitles.en.srt").write_text("\n".join(lines))


def main():
    write_srt()
    ambient = ROOT / "docs/video/v2/original-ambient.wav"
    if not ambient.exists():
        v2.soundtrack()
    final = OUT / "final/hackathon-demo.mp4"
    cmd = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "warning",
        "-f", "rawvideo", "-vcodec", "rawvideo", "-pix_fmt", "rgb24",
        "-s", "1920x1080", "-r", "30", "-i", "-",
        "-i", str(ROOT / "docs/video/narration.mp3"), "-i", str(ambient),
        "-filter_complex",
        "[1:a]loudnorm=I=-16:TP=-2:LRA=7,apad,atrim=0:151[voice];"
        "[2:a]volume=0.8[bed];"
        "[voice][bed]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.79:level=false[a]",
        "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-preset", "fast", "-crf", "18",
        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
        "-metadata", "title=DeemedGate | Before the ticket moves",
        "-metadata", "comment=Cinematic support clips plus recorded production UI; synthetic demo identities",
        "-t", str(DURATION), "-movflags", "+faststart", str(final),
    ]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as enc:
        try:
            for n in range(DURATION * 30):
                enc.stdin.write(frame(n / 30).tobytes())
                if n % 300 == 0:
                    print(f"Rendered {n//30:3}s / {DURATION}s", flush=True)
        finally:
            enc.stdin.close()
        if enc.wait() != 0:
            raise RuntimeError("ffmpeg failed")
    print(final)


if __name__ == "__main__":
    main()
