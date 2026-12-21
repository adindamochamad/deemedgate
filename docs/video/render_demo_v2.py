"""Reproducible, screenshot-backed DeemedGate motion demo.

Run: python3 docs/video/render_demo_v2.py --preview
     python3 docs/video/render_demo_v2.py

Only recorded UI crops are used as evidence. Editorial cards are labelled.
The reference video, its soundtrack, and its branding are not redistributed.
"""

import argparse
import bisect
import json
import math
import subprocess
import wave
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont


ROOT = Path(__file__).resolve().parent
SHOTS = ROOT.parent / "screenshots"
OUT = ROOT / "v2"
W, H, FPS, DURATION = 1920, 1080, 30, 155
INK = "#16243a"
MUTED = "#65768b"
BLUE = "#2869e8"
GREEN = "#108466"
RED = "#d34249"
PURPLE = "#7157d8"
WHITE = "#ffffff"
FONT_DIR = Path("/System/Library/Fonts")
SCENES = [
    (0, "hook", "01 / THE RISK", "One ticket. Two outcomes.", "A deemed export can happen without crossing a border."),
    (8.8, "penalty", "01 / THE RISK", "Small action. Serious exposure.", "Illustrative maximum per violation shown in the demo dataset."),
    (14.2, "platform", "02 / THE PRODUCT", "Meet DeemedGate.", "A deterministic workflow gate, built on Atlassian Forge."),
    (24.7, "tower", "02 / THE PRODUCT", "Your program. In one view.", "Production capture • clean JUDGE project • synthetic demo roster"),
    (37.5, "ear", "03 / SAME ENGINEER", "EAR: clear to proceed.", "Dr. Wei Chen • ECCN 3E001 • demo policy result"),
    (58.8, "block", "04 / THE HARD BLOCK", "Jira says no.", "Preview of the actual production transition rejection • JUDGE-7"),
    (62.0, "itar", "04 / THE HARD BLOCK", "Same person. Different regime.", "ITAR USML-IV • PROHIBITED in this demo"),
    (79.1, "block", "04 / THE HARD BLOCK", "Stop the transition.", "Actual production transition rejection • JUDGE-7"),
    (91.6, "clear", "05 / THE RESOLUTION", "Clear the person. Unblock the work.", "Recorded reassignment result • Marcus Vance • U.S. person"),
    (98.4, "allowed", "05 / THE RESOLUTION", "And work moves forward.", "Actual Jira status after reassignment"),
    (100.5, "inherit", "06 / CONNECTED CONTEXT", "Unmarked does not mean uncontrolled.", "Inherited ECCN 3E001 • unverified contractor • blocked"),
    (115.9, "privacy", "07 / LEAST DISCLOSURE", "One decision. Two views.", "Country details stay in the ECO view; engineer payloads are redacted."),
    (129.0, "mcp", "08 / AGENT PRE-FLIGHT", "Check before context.", "Read-only MCP tools • the same deterministic backend"),
    (140.92, "audit", "09 / THE RECEIPT", "Leave a verifiable record.", "Canonical JSON + SHA-256 • recorded production audit trail"),
    (149.6, "end", "DEEMEDGATE", "Before the ticket moves.", "Deterministic decisions. Evidence you can inspect."),
]


@lru_cache(maxsize=128)
def font(size, bold=False, mono=False):
    if mono:
        return ImageFont.truetype(str(FONT_DIR / "SFNSMono.ttf"), size)
    name = "Arial Bold.ttf" if bold else "Arial.ttf"
    return ImageFont.truetype(str(FONT_DIR / "Supplemental" / name), size)


def ease(x):
    x = max(0, min(1, x))
    return 1 - (1 - x) ** 3


def text(im, xy, value, size=28, fill=INK, bold=False, mono=False):
    ImageDraw.Draw(im).text(xy, value, font=font(size, bold, mono), fill=fill)


def centered(im, y, value, size=28, fill=INK, bold=False):
    f = font(size, bold)
    width = f.getlength(value)
    ImageDraw.Draw(im).text(((W - width) / 2, y), value, font=f, fill=fill)


def pill(im, xy, label, color=BLUE, bg="#eaf1ff", size=22):
    x, y = xy
    width = int(font(size, True).getlength(label)) + 36
    ImageDraw.Draw(im).rounded_rectangle((x, y, x + width, y + 44), radius=22, fill=bg)
    text(im, (x + 18, y + 9), label, size, color, True)
    return width


def panel(width, height, radius=25, color=WHITE):
    im = Image.new("RGBA", (width, height))
    ImageDraw.Draw(im).rounded_rectangle(
        (0, 0, width - 1, height - 1), radius, fill=color, outline="#d9e4f0", width=1
    )
    return im


def shadow(im):
    pad = 48
    base = Image.new("RGBA", (im.width + pad * 2, im.height + pad * 2))
    mask = Image.new("RGBA", base.size)
    ImageDraw.Draw(mask).rounded_rectangle(
        (pad + 3, pad + 14, pad + im.width - 3, pad + im.height + 5),
        26, fill=(37, 65, 98, 36),
    )
    base.alpha_composite(mask.filter(ImageFilter.GaussianBlur(20)))
    base.alpha_composite(im, (pad, pad))
    return base


@lru_cache(maxsize=48)
def crop(name, box):
    with Image.open(SHOTS / name) as image:
        return image.convert("RGB").crop(box)


def shot_card(name, box, width, label, accent=BLUE, max_height=550):
    source = crop(name, box)
    content_h = min(max_height - 82, int(source.height * (width - 36) / source.width))
    content_w = int(source.width * content_h / source.height)
    card = panel(width, content_h + 82)
    text(card, (24, 21), label, 22, INK, True)
    ImageDraw.Draw(card).ellipse((width - 36, 26, width - 25, 37), fill=accent)
    source = source.resize((content_w, content_h), Image.Resampling.LANCZOS)
    card.paste(source, ((width - content_w) // 2, 60))
    return shadow(card)


def note_card(width, height, kicker, lines, detail, accent=BLUE):
    card = panel(width, height)
    text(card, (30, 28), kicker, 21, accent, True)
    for i, line in enumerate(lines):
        text(card, (30, 88 + 67 * i), line, 54, INK, True)
    for i, line in enumerate(detail):
        text(card, (30, height - 92 + i * 31), line, 23, MUTED)
    return shadow(card)


def make_background():
    yy, xx = np.mgrid[0:H, 0:W]
    color = np.zeros((H, W, 3)) + np.array([247, 250, 254])
    for x, y, rgb, spread, opacity in [
        (1600, 200, [163, 211, 251], 800, .65),
        (350, 850, [207, 204, 254], 600, .27),
        (100, 150, [221, 247, 248], 500, .40),
    ]:
        a = (np.exp(-((xx - x) ** 2 + (yy - y) ** 2) / spread**2) * opacity)[..., None]
        color = color * (1 - a) + np.array(rgb) * a
    return Image.fromarray(color.astype("uint8")).convert("RGBA")


BACKGROUND = make_background()


@lru_cache(maxsize=24)
def layers(kind):
    """Return real UI cards and editorial annotations with stagger offsets."""
    result = []

    def add(image, x, y, delay=0, motion="float"):
        result.append((image, x, y, delay, motion))

    if kind == "hook":
        add(note_card(530, 360, "ONE ENGINEER", ["Dr. Wei", "Chen"], ["Synthetic demo identity", "Two control regimes"]), 85, 360, .15)
        add(note_card(510, 325, "EAR / 3E001", ["CLEAR"], ["Most-recent nationality rule", "Demo result: allowed"], GREEN), 680, 330, .65)
        add(note_card(510, 325, "ITAR / USML-IV", ["PROHIBITED"], ["All-nationalities rule", "Demo result: blocked"], RED), 1250, 400, 1.15)
    elif kind == "penalty":
        add(note_card(950, 410, "ITAR / DEMO DATASET", ["$1,271,078"], ["Illustrative statutory maximum; not actual losses.", "Penalties and applicable rules require current review."], RED), 110, 340, .1)
        add(shot_card("02-workflow-validator-red-block.png", (45, 865, 450, 1035), 600, "PRODUCTION EVIDENCE", RED, 365), 1180, 410, .4)
    elif kind == "platform":
        specs = [
            ("01 / FORGE", ["Runs on", "Atlassian"], ["No external app APIs", "No external LLM calls"], BLUE),
            ("02 / DETERMINISTIC", ["Rules.", "Not guesses."], ["Same inputs, same verdict", "Statutory citations in the UI"], PURPLE),
            ("03 / WORKFLOW", ["Check.", "Then move."], ["Validator + issue updates", "Privacy-redacted MCP output"], GREEN),
        ]
        for i, args in enumerate(specs):
            add(note_card(510, 410, *args), 70 + i * 595, 350 + i * 16, .15 + i * .2)
    elif kind == "tower":
        add(shot_card("04-export-control-tower-kpis.png", (320, 248, 1600, 974), 1135, "EXPORT CONTROL TOWER", max_height=480), 60, 300, .1)
        add(note_card(500, 370, "SYNTHETIC PROGRAM", ["5 tickets.", "2 blocks."], ["$1,645,552 modeled exposure", "Not measured loss prevention"]), 1280, 370, .5)
    elif kind in ("ear", "itar", "clear"):
        config = {
            "ear": ("01a-judge6-ear-clear.png", (50, 400, 1200, 800), GREEN, "EAR • JUDGE-6", ["CLEAR"], ["Dr. Wei Chen", "Demo rule result: NLR"]),
            "itar": ("01b-judge7-itar-prohibited.png", (50, 370, 1200, 740), RED, "ITAR • JUDGE-7", ["PROHIBITED"], ["Same engineer", "Different control regime"]),
            "clear": ("07-judge7-reassign-clear.png", (50, 370, 1200, 740), GREEN, "RESOLVED • JUDGE-7", ["CLEAR"], ["Marcus Vance", "Hold label removed"]),
        }
        name, box, accent, label, heading, detail = config[kind]
        add(shot_card(name, box, 1200, label, accent, max_height=440), 25, 340, .1)
        add(note_card(465, 345, "DETERMINISTIC RESULT", heading, detail, accent), 1320, 390, .5)
    elif kind == "block":
        add(shot_card("02-workflow-validator-red-block.png", (50, 370, 1200, 740), 1050, "ITAR / HARD-BLOCK ARMED", RED), 35, 340, .05)
        add(shot_card("02-workflow-validator-red-block.png", (45, 865, 450, 1035), 650, "ACTUAL JIRA ERROR", RED, 410), 1150, 400, .35)
    elif kind == "allowed":
        add(shot_card("08-judge7-unblocked-in-progress.png", (50, 370, 1200, 740), 1150, "CLEAR / MARCUS VANCE", GREEN), 40, 350, .1)
        add(shot_card("08-judge7-unblocked-in-progress.png", (1245, 85, 1440, 145), 490, "ACTUAL JIRA STATUS", GREEN, 270), 1300, 390, .45)
    elif kind == "inherit":
        add(shot_card("03-inheritance-chain.png", (50, 400, 1200, 910), 1190, "INHERITED / JUDGE-9", PURPLE, max_height=475), 35, 305, .1)
        add(note_card(460, 420, "CONTEXT FOLLOWS WORK", ["Epic", "↓ Child"], ["JUDGE-6 → JUDGE-9", "Unverified profile: blocked"], PURPLE), 1325, 340, .4)
    elif kind == "privacy":
        name = "05-privacy-eco-vs-engineer.png"
        add(shot_card(name, (23, 365, 938, 745), 850, "ECO VIEW / COUNTRY ANALYSIS", BLUE), 25, 340, .1)
        add(shot_card(name, (980, 365, 1898, 745), 850, "ENGINEER VIEW / REDACTED", PURPLE), 945, 350, .45)
    elif kind == "mcp":
        add(shot_card("06a-mcp-inspector.png", (325, 510, 1595, 1060), 1010, "RECORDED MCP INSPECTOR", max_height=465), 40, 325, .1)
        card = panel(655, 430, color="#16243a")
        text(card, (32, 30), "SKILL.md / AGENT CONTRACT", 22, "#9ac8ff", True)
        lines = [
            "check-deemed-export", "",
            "allowed: false  →  STOP",
            "find-cleared-engineers",
            "privacyRedacted: true",
        ]
        for i, line in enumerate(lines):
            text(card, (32, 102 + i * 47), line, 26, "#ffffff", mono=True)
        text(card, (32, 365), "Editorial summary of the tool contract", 19, "#a9b9ce")
        add(shadow(card), 1125, 350, .4)
    elif kind == "audit":
        add(shot_card("06b-sha256-audit-trail.png", (320, 510, 1600, 1060), 1220, "SHA-256 / AUDIT TRAIL", max_height=480), 40, 310, .1)
        add(note_card(430, 370, "TRACEABLE DECISIONS", ["Evaluate.", "Record."], ["Canonical JSON + digest", "No nationality in receipts"], PURPLE), 1350, 370, .45)
    elif kind == "end":
        add(note_card(1050, 350, "JIRA + FORGE + ROVO MCP", ["DeemedGate"], ["Explore the production app.", "Run the demo. Inspect the decision."]), 390, 350, .1)
    return result


def place_layer(im, layer, local, t, index):
    asset, x, y, delay, motion = layer
    enter = ease((local - delay) / .85)
    if enter <= 0:
        return
    # Subtle floating motion and slow push-in, not simulated product interactions.
    push = ease(max(0, local - 1.5) / 12)
    scale = .94 + .06 * enter + .025 * push
    size = (round(asset.width * scale), round(asset.height * scale))
    moving = asset.resize(size, Image.Resampling.BICUBIC)
    if enter < 1:
        moving.putalpha(moving.getchannel("A").point(lambda a: round(a * enter)))
    x += (asset.width - size[0]) / 2 + math.sin(t * .16 + index) * 5
    y += (asset.height - size[1]) / 2 + (1 - enter) * 70
    if motion == "float":
        y += math.sin(t * .48 + index * 1.3) * 5
    im.alpha_composite(moving, (round(x), round(y)))


def annotations(im, kind, local):
    """Editorial overlays explain captures without impersonating product UI."""
    messages = {
        "hook": [("Same engineer", BLUE), ("Different regimes", PURPLE), ("Different decisions", RED)],
        "platform": [("No external LLM", BLUE), ("No remote compute", BLUE), ("Forge-native", GREEN)],
        "tower": [("Exposure matrix", BLUE), ("License warnings", PURPLE), ("Audit trail", GREEN)],
        "ear": [("Most-recent nationality", BLUE), ("CA in the demo", BLUE), ("CLEAR / NLR", GREEN)],
        "itar": [("Current + prior nationalities", PURPLE), ("CA + CN in the demo", RED), ("PROHIBITED", RED)],
        "block": [("Backlog", MUTED), ("Transition rejected", RED), ("Status unchanged", RED)],
        "clear": [("Marcus Vance", BLUE), ("CLEAR", GREEN), ("Hold removed", GREEN)],
        "allowed": [("CLEAR", GREEN), ("Transition allowed", GREEN), ("In Progress", BLUE)],
        "inherit": [("JUDGE-6 / Epic", BLUE), ("ECCN 3E001 inherited", PURPLE), ("JUDGE-9 / blocked", RED)],
        "privacy": [("ECO detail", BLUE), ("Backend redaction", PURPLE), ("Verdict preserved", GREEN)],
        "mcp": [("Check", BLUE), ("Stop if blocked", RED), ("Find cleared engineers", GREEN)],
        "audit": [("Decision", BLUE), ("Canonical JSON", PURPLE), ("SHA-256 digest", GREEN)],
    }
    if kind not in messages:
        return
    entries = messages[kind]
    widths = [int(font(22, True).getlength(s)) + 36 for s, _ in entries]
    x = (W - sum(widths) - 100) // 2
    for i, ((label, color), width) in enumerate(zip(entries, widths)):
        progress = ease((local - .9 - i * .65) / .5)
        if progress > 0:
            overlay = Image.new("RGBA", (W, H))
            pill(overlay, (x, 849 + round(12 * (1 - progress))), label, color, "#ffffff")
            overlay.putalpha(overlay.getchannel("A").point(lambda a: round(a * progress)))
            im.alpha_composite(overlay)
        x += width
        if i < 2:
            if local > 1.55 + i * .65:
                text(im, (x + 14, 856), "→", 24, MUTED)
            x += 50


def caption_entries():
    """Curated transcript: ASR timing, script-corrected regulatory spelling."""
    data = json.loads((ROOT / "captions_v2.json").read_text())
    return [{"start": start, "end": end, "text": value} for start, end, value in data]


def timecode(t):
    ms = round(t * 1000)
    return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}"


def write_captions(captions):
    result = []
    for i, entry in enumerate(captions):
        end = min(entry["end"], captions[i + 1]["start"]) if i + 1 < len(captions) else entry["end"]
        result.append(f"{i + 1}\n{timecode(entry['start'])} --> {timecode(end)}\n{entry['text']}\n")
    (OUT / "deemedgate-demo-v2.en.srt").write_text("\n".join(result))


def draw_scene(index, t):
    start, kind, section, title, subtitle = SCENES[index]
    local = max(0, t - start)
    im = Image.new("RGBA", (W, H))
    text(im, (90, 146), section, 21, BLUE, True)
    shift = round((1 - ease(local / .6)) * 18)
    text(im, (86, 190 + shift), title, 65, INK, True)
    text(im, (90, 277), subtitle, 26, MUTED)
    if kind in ("ear", "itar", "clear", "tower", "audit", "inherit"):
        # A restrained stack motif inspired by the reference's layered cards.
        draw = ImageDraw.Draw(im)
        p = ease(local / .8)
        draw.rounded_rectangle(
            (155, 338 + 22 * p, 1185, 720 + 22 * p),
            25, fill=(255, 255, 255, 125), outline="#dbe7f3",
        )
        draw.rounded_rectangle(
            (125, 348 + 12 * p, 1210, 735 + 12 * p),
            25, fill=(255, 255, 255, 180), outline="#dbe7f3",
        )
    for i, layer in enumerate(layers(kind)):
        place_layer(im, layer, local, t, i)
    annotations(im, kind, local)
    if kind == "end":
        centered(im, 820, "Prototype compliance aid • not a legal determination", 24, MUTED)
    return im


def frame(t, captions):
    im = BACKGROUND.copy()
    d = ImageDraw.Draw(im)
    # Gentle orbital line, carried through every scene.
    dx = math.sin(t * .13) * 50
    d.arc((1150 + dx, -420, 2300 + dx, 740), 15, 310, fill="#d3e6f8", width=2)
    d.rounded_rectangle((88, 52, 126, 90), 11, fill=BLUE)
    text(im, (98, 56), "D", 25, WHITE, True)
    text(im, (141, 54), "DeemedGate", 30, INK, True)
    text(im, (345, 61), "/  Product demo", 22, MUTED)
    pill(im, (1450, 52), "FORGE / PRODUCTION", BLUE)
    index = bisect.bisect_right([s[0] for s in SCENES], t) - 1
    local = t - SCENES[index][0]
    current = draw_scene(index, t)
    if index and local < .6:
        prev = draw_scene(index - 1, t)
        progress = ease(local / .6)
        prev.putalpha(prev.getchannel("A").point(lambda a: round(a * (1 - progress))))
        im.alpha_composite(prev, (round(-100 * progress), 0))
        current.putalpha(current.getchannel("A").point(lambda a: round(a * progress)))
        im.alpha_composite(current, (round(150 * (1 - progress)), 0))
    else:
        im.alpha_composite(current)
    d = ImageDraw.Draw(im)
    text(im, (90, 928), "PRODUCTION CAPTURES  /  SYNTHETIC DEMO  /  EDITED MOTION WALKTHROUGH", 17, MUTED)
    text(im, (1680, 928), f"{int(t)//60:02}:{int(t)%60:02} / 02:35", 20, MUTED, mono=True)
    d.rounded_rectangle((90, 965, 1830, 969), 2, fill="#d7e3ef")
    d.rounded_rectangle((90, 965, 90 + max(4, 1740 * t / DURATION), 969), 2, fill=BLUE)
    entry = next((c for c in captions if c["start"] <= t < c["end"]), None)
    if entry:
        width = font(27).getlength(entry["text"]) + 44
        x = (W - width) / 2
        d.rounded_rectangle((x, 992, x + width, 1045), 14, fill="#17283e")
        centered(im, 1003, entry["text"], 27, WHITE)
    return im.convert("RGB")


def soundtrack():
    """Original, quiet synthesized pad; no borrowed soundtrack or samples."""
    sr = 44100
    audio = np.zeros(round(DURATION * sr), dtype=np.float32)
    notes = [(146.83, 220, 293.66), (130.81, 196, 261.63),
             (164.81, 246.94, 329.63), (146.83, 220, 293.66)]
    for n, start in enumerate(range(0, DURATION, 10)):
        count = min(12 * sr, len(audio) - start * sr)
        t = np.arange(count, dtype=np.float32) / sr
        envelope = np.minimum(t / 2, 1) * np.minimum((count / sr - t) / 3, 1)
        tone = sum(np.sin(2 * np.pi * freq * t) for freq in notes[n % len(notes)])
        audio[start * sr:start * sr + count] += tone * envelope * .012
    # Short, low-level original accents at chapter transitions.
    for start, *_ in SCENES[1:]:
        begin = round(start * sr)
        count = min(round(.25 * sr), len(audio) - begin)
        t = np.arange(count, dtype=np.float32) / sr
        audio[begin:begin + count] += np.sin(2 * np.pi * 660 * t) * np.exp(-t * 26) * .007
    audio *= np.minimum(np.arange(len(audio)) / sr / 3, 1)
    audio *= np.minimum((len(audio) - np.arange(len(audio))) / sr / 4, 1)
    with wave.open(str(OUT / "original-ambient.wav"), "wb") as file:
        file.setnchannels(1)
        file.setsampwidth(2)
        file.setframerate(sr)
        file.writeframes((audio * 32767).astype("<i2").tobytes())


def preview(captions):
    times = [4, 11, 19, 30, 46, 60, 75, 85, 96, 102, 112, 127, 139, 146, 152]
    sheet = Image.new("RGB", (1920, 1080), "#e8eef5")
    for i, t in enumerate(times):
        shot = frame(t, captions)
        shot.save(OUT / f"preview-{t:03}.jpg", quality=94)
        thumb = shot.resize((480, 270), Image.Resampling.LANCZOS)
        sheet.paste(thumb, ((i % 4) * 480, (i // 4) * 270))
    sheet.save(OUT / "storyboard.jpg", quality=94)


def render(captions):
    soundtrack()
    cmd = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "warning",
        "-f", "rawvideo", "-vcodec", "rawvideo", "-pix_fmt", "rgb24",
        "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-i", str(ROOT / "narration.mp3"),
        "-i", str(OUT / "original-ambient.wav"),
        "-filter_complex",
        "[1:a]loudnorm=I=-16:TP=-1.5:LRA=7,apad,atrim=0:155[voice];"
        "[2:a]volume=0.8[bed];"
        "[voice][bed]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.79:level=false[a]",
        "-map", "0:v", "-map", "[a]",
        "-c:v", "libx264", "-preset", "fast", "-crf", "18",
        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
        "-metadata", "title=DeemedGate | Before the ticket moves",
        "-metadata", "comment=Edited motion walkthrough using recorded production UI and synthetic demo identities",
        "-t", str(DURATION), "-movflags", "+faststart",
        str(ROOT / "deemedgate-demo-v2.mp4"),
    ]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as encoder:
        try:
            for n in range(DURATION * FPS):
                encoder.stdin.write(frame(n / FPS, captions).tobytes())
                if n % (FPS * 10) == 0:
                    print(f"Rendered {n // FPS:3}s / {DURATION}s", flush=True)
        finally:
            encoder.stdin.close()
        if encoder.wait() != 0:
            raise RuntimeError("ffmpeg failed")


def finalize():
    """Finalize audio headroom and avoid double subtitles in players."""
    destination = ROOT / "deemedgate-demo-v2.mp4"
    temporary = OUT / "finalized.mp4"
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(destination),
         "-map", "0:v", "-map", "0:a", "-c:v", "copy",
         "-af", "loudnorm=I=-16:TP=-2:LRA=7,alimiter=limit=0.79:level=false",
         "-c:a", "aac", "-b:a", "192k",
         "-movflags", "+faststart", str(temporary)], check=True,
    )
    temporary.replace(destination)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--preview", action="store_true")
    parser.add_argument("--finalize", action="store_true")
    args = parser.parse_args()
    OUT.mkdir(exist_ok=True)
    if args.finalize:
        finalize()
        return
    captions = caption_entries()
    write_captions(captions)
    (OUT / "timeline.json").write_text(json.dumps(SCENES, indent=2))
    preview(captions)
    if not args.preview:
        render(captions)


if __name__ == "__main__":
    main()
