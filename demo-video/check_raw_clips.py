#!/usr/bin/env python3
"""Check the raw screen-recording clips for the DeemedGate demo video.

Usage:  python3 demo-video/check_raw_clips.py

Reports, for each expected clip: present/missing, duration, resolution, fps.
ffprobe is used when available; otherwise only presence and file size are shown.
"""

import json
import os
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "demo-video", "assets", "screen-recordings", "raw")

# (filename, target seconds, what it must show)
CLIPS = [
    ("rawA-tower.mov", 12, "Export Control Tower: KPI strip + Exposure Matrix"),
    ("rawB-ear-clear.mov", 10, "EAR ECCN 3E001 ticket -> CLEAR (Dr. Wei Chen)"),
    ("rawC-itar-prohibited.mov", 10, "ITAR USML-IV ticket -> PROHIBITED (same engineer)"),
    ("rawD-hardblock.mov", 12, "MONEY SHOT: transition blocked by red Jira validator error"),
    ("rawE-reassign.mov", 12, "Reassign to Marcus Vance -> CLEAR -> transition succeeds"),
    ("rawF-inheritance.mov", 12, "Child ticket inherits 3E001 -> UNVERIFIED fail-closed"),
    ("rawG-privacy.mov", 10, "ECO View vs Engineer View (citizenship redacted)"),
    ("rawH-mcp.mov", 12, "MCP Inspector tool run -> privacy-redacted JSON"),
    ("rawI-audit.mov", 8, "SHA-256 Audit Trail receipts"),
]

ALT_EXTS = (".mov", ".mp4", ".m4v")


def find_ffprobe():
    for cand in ("ffprobe", "/opt/homebrew/bin/ffprobe", "/usr/local/bin/ffprobe"):
        path = shutil.which(cand) if os.path.basename(cand) == cand else (cand if os.path.exists(cand) else None)
        if path:
            return path
    return None


def resolve(name):
    """Accept rawD-hardblock.mov or rawD-hardblock.mp4 etc."""
    base = os.path.splitext(name)[0]
    for ext in ALT_EXTS:
        p = os.path.join(RAW, base + ext)
        if os.path.exists(p):
            return p
    return None


def probe(ffprobe, path):
    out = subprocess.run(
        [ffprobe, "-v", "error", "-select_streams", "v:0",
         "-show_entries", "stream=width,height,avg_frame_rate",
         "-show_entries", "format=duration", "-of", "json", path],
        capture_output=True, text=True,
    )
    if out.returncode != 0:
        return None
    data = json.loads(out.stdout or "{}")
    stream = (data.get("streams") or [{}])[0]
    fmt = data.get("format") or {}
    fps = stream.get("avg_frame_rate", "0/1")
    try:
        num, den = fps.split("/")
        fps_val = round(float(num) / float(den), 1) if float(den) else 0.0
    except Exception:
        fps_val = 0.0
    return {
        "duration": float(fmt.get("duration") or 0.0),
        "width": stream.get("width"),
        "height": stream.get("height"),
        "fps": fps_val,
    }


def main():
    if not os.path.isdir(RAW):
        print(f"Raw folder missing: {RAW}")
        return 1

    ffprobe = find_ffprobe()
    if not ffprobe:
        print("! ffprobe not found - showing presence and size only (brew install ffmpeg)\n")

    ready = 0
    sizes = set()
    print(f"Raw clips in {RAW}\n")
    for name, target, what in CLIPS:
        path = resolve(name)
        if not path:
            print(f"[ ] {name:26s} MISSING   <- {what}")
            continue

        size_mb = os.path.getsize(path) / 1e6
        info = probe(ffprobe, path) if ffprobe else None
        if info:
            dim = f"{info['width']}x{info['height']}"
            sizes.add(dim)
            flags = []
            if info["duration"] < 4:
                flags.append("TOO SHORT")
            if info["duration"] > target * 2.5:
                flags.append("very long, will need trimming")
            if info["width"] and info["width"] < 1200:
                flags.append("low width, UI text may blur")
            note = ("  !! " + "; ".join(flags)) if flags else ""
            print(f"[x] {name:26s} {info['duration']:5.1f}s  {dim:10s} {info['fps']:4.0f}fps  {size_mb:6.1f}MB{note}")
        else:
            print(f"[x] {name:26s} {size_mb:6.1f}MB (install ffmpeg for duration/resolution)")
        ready += 1

    print(f"\n{ready}/{len(CLIPS)} clips present.")
    if len(sizes) > 1:
        print(f"! Capture boxes differ between clips: {sorted(sizes)}")
        print("  Same-size boxes edit together far more cleanly - re-record outliers if easy.")
    if ready == len(CLIPS):
        print('All clips present. Tell the agent: "clips ready".')
    else:
        print("Record the missing clips, then run this again.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
