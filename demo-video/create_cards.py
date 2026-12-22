#!/usr/bin/env python3
"""Create title/section/closing cards for DeemedGate demo video."""
from PIL import Image, ImageDraw, ImageFont
import os

ASSETS = "/Users/mac/Development/DeemedGate/demo-video/assets"
os.makedirs(ASSETS, exist_ok=True)

W, H = 1920, 1080

# Try to find a good font
FONT_PATHS = [
    "/System/Library/Fonts/Helvetica.ttc",
    "/System/Library/Fonts/HelveticaNeue.ttc",
    "/System/Library/Fonts/Supplemental/Arial.ttf",
    "/System/Library/Fonts/SFCompact.ttf",
]

def get_font(size):
    for fp in FONT_PATHS:
        try:
            return ImageFont.truetype(fp, size)
        except:
            continue
    return ImageFont.load_default()

def get_bold_font(size):
    bold_paths = [
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
        "/System/Library/Fonts/Helvetica.ttc",
    ]
    for fp in bold_paths:
        try:
            return ImageFont.truetype(fp, size)
        except:
            continue
    return get_font(size)

def center_text(draw, text, y, font, fill):
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    x = (W - tw) // 2
    draw.text((x, y), text, font=font, fill=fill)

def make_card(filename, bg_color, lines):
    """lines: list of (text, font_size, color, y_offset_from_center)"""
    img = Image.new("RGB", (W, H), bg_color)
    draw = ImageDraw.Draw(img)
    cy = H // 2
    for text, size, color, y_off, bold in lines:
        font = get_bold_font(size) if bold else get_font(size)
        center_text(draw, text, cy + y_off, font, color)
    path = os.path.join(ASSETS, filename)
    img.save(path, "PNG")
    print(f"  ✓ {filename}")

# === Title Card ===
make_card("title_card.png", "#0D1117", [
    ("DeemedGate", 80, "#FFFFFF", -100, True),
    ("Deterministic EAR & ITAR Deemed-Export", 30, "#8B949E", 0, False),
    ("Compliance for Jira", 30, "#8B949E", 40, False),
    ("Runs Entirely on Atlassian • Zero External APIs", 22, "#58A6FF", 100, False),
    ("Codegeist 2026", 20, "#484F58", 150, False),
])

# === Legal Context Card ===
make_card("section_legal.png", "#161B22", [
    ("One wrong assignment = illegal export", 44, "#F85149", -60, True),
    ("Civil penalties up to $1.27M per ITAR violation", 26, "#8B949E", 20, False),
    ("22 CFR §120.50 • 15 CFR §734.13", 20, "#484F58", 70, False),
])

# === The Hard Block Card ===
make_card("section_block.png", "#161B22", [
    ("⚠ The Hard Block", 48, "#F85149", -50, True),
    ("DeemedGate blocks the Jira transition", 26, "#8B949E", 20, False),
])

# === Remediation Card ===
make_card("section_remediation.png", "#161B22", [
    ("✓ 1-Click Remediation", 48, "#3FB950", -50, True),
    ("Reassign → Clear → Unblocked", 26, "#8B949E", 20, False),
])

# === Inheritance Card ===
make_card("section_inheritance.png", "#161B22", [
    ("Transitive Inheritance", 48, "#F0883E", -50, True),
    ("Control classifications flow through the work graph", 26, "#8B949E", 20, False),
])

# === Privacy Card ===
make_card("section_privacy.png", "#161B22", [
    ("§1324b Privacy Compliance", 48, "#58A6FF", -50, True),
    ("Citizenship data is redacted for non-ECO viewers", 26, "#8B949E", 20, False),
])

# === MCP & Audit Card ===
make_card("section_mcp.png", "#161B22", [
    ("MCP Tools & Audit Trail", 48, "#A371F7", -50, True),
    ("Every decision cryptographically sealed", 26, "#8B949E", 20, False),
])

# === Closing Card ===
make_card("closing_card.png", "#0D1117", [
    ("DeemedGate", 60, "#FFFFFF", -130, True),
    ("Every decision writes a SHA-256 audit receipt.", 28, "#58A6FF", -40, False),
    ("DeemedGate stops the illegal export", 24, "#F0883E", 10, False),
    ("before the ticket moves.", 24, "#F0883E", 42, False),
    ("github.com/adindamochamad/deemedgate", 22, "#8B949E", 100, False),
    ("Built with Forge • Custom UI • Rovo Agent • MCP", 18, "#484F58", 140, False),
])

print("\nAll cards created!")
