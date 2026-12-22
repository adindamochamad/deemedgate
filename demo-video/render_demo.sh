#!/bin/bash
# DeemedGate Demo Video Renderer — Ken Burns style from screenshots
# Creates a cinematic 2:40 video at 1920x1080 with panning, zooming, and crossfade transitions
set -euo pipefail

SCREENSHOTS="/Users/mac/Development/DeemedGate/docs/screenshots"
OUTPUT_DIR="/Users/mac/Development/DeemedGate/demo-video/final"
ASSETS_DIR="/Users/mac/Development/DeemedGate/demo-video/assets"
mkdir -p "$OUTPUT_DIR" "$ASSETS_DIR"

# === PHASE 1: Create title + closing cards ===
echo "Creating title card..."
ffmpeg -y -f lavfi -i "color=c=#0D1117:s=1920x1080:d=1" -vframes 1 \
  -vf "drawtext=text='DeemedGate':fontcolor=white:fontsize=80:x=(w-text_w)/2:y=h/2-80:fontfile=/System/Library/Fonts/Helvetica.ttc,\
drawtext=text='Deterministic EAR & ITAR Deemed-Export Compliance for Jira':fontcolor=#8B949E:fontsize=28:x=(w-text_w)/2:y=h/2+20:fontfile=/System/Library/Fonts/Helvetica.ttc,\
drawtext=text='Runs Entirely on Atlassian • Zero External APIs • Zero Egress':fontcolor=#58A6FF:fontsize=22:x=(w-text_w)/2:y=h/2+70:fontfile=/System/Library/Fonts/Helvetica.ttc,\
drawtext=text='Codegeist 2026':fontcolor=#8B949E:fontsize=20:x=(w-text_w)/2:y=h/2+120:fontfile=/System/Library/Fonts/Helvetica.ttc" \
  "$ASSETS_DIR/title_card.png" 2>/dev/null

echo "Creating closing card..."
ffmpeg -y -f lavfi -i "color=c=#0D1117:s=1920x1080:d=1" -vframes 1 \
  -vf "drawtext=text='DeemedGate':fontcolor=white:fontsize=60:x=(w-text_w)/2:y=h/2-120:fontfile=/System/Library/Fonts/Helvetica.ttc,\
drawtext=text='Every decision writes a SHA-256 audit receipt.':fontcolor=#58A6FF:fontsize=28:x=(w-text_w)/2:y=h/2-40:fontfile=/System/Library/Fonts/Helvetica.ttc,\
drawtext=text='DeemedGate stops the illegal export before the ticket moves.':fontcolor=#F0883E:fontsize=24:x=(w-text_w)/2:y=h/2+10:fontfile=/System/Library/Fonts/Helvetica.ttc,\
drawtext=text='github.com/adindamochamad/deemedgate':fontcolor=#8B949E:fontsize=22:x=(w-text_w)/2:y=h/2+80:fontfile=/System/Library/Fonts/Helvetica.ttc,\
drawtext=text='Built with Forge • Custom UI • Rovo Agent • MCP':fontcolor=#484F58:fontsize=18:x=(w-text_w)/2:y=h/2+120:fontfile=/System/Library/Fonts/Helvetica.ttc" \
  "$ASSETS_DIR/closing_card.png" 2>/dev/null

echo "Creating section cards..."
# Section card: LEGAL CONTEXT
ffmpeg -y -f lavfi -i "color=c=#161B22:s=1920x1080:d=1" -vframes 1 \
  -vf "drawtext=text='One wrong assignment = illegal export':fontcolor=#F85149:fontsize=42:x=(w-text_w)/2:y=h/2-50:fontfile=/System/Library/Fonts/Helvetica.ttc,\
drawtext=text='Civil penalties up to $1.27M per ITAR violation':fontcolor=#8B949E:fontsize=26:x=(w-text_w)/2:y=h/2+20:fontfile=/System/Library/Fonts/Helvetica.ttc" \
  "$ASSETS_DIR/section_legal.png" 2>/dev/null

# Section card: THE HARD BLOCK
ffmpeg -y -f lavfi -i "color=c=#161B22:s=1920x1080:d=1" -vframes 1 \
  -vf "drawtext=text='The Hard Block':fontcolor=#F85149:fontsize=48:x=(w-text_w)/2:y=h/2-50:fontfile=/System/Library/Fonts/Helvetica.ttc,\
drawtext=text='DeemedGate blocks the Jira transition':fontcolor=#8B949E:fontsize=26:x=(w-text_w)/2:y=h/2+20:fontfile=/System/Library/Fonts/Helvetica.ttc" \
  "$ASSETS_DIR/section_block.png" 2>/dev/null

# Section card: REMEDIATION
ffmpeg -y -f lavfi -i "color=c=#161B22:s=1920x1080:d=1" -vframes 1 \
  -vf "drawtext=text='1-Click Remediation':fontcolor=#3FB950:fontsize=48:x=(w-text_w)/2:y=h/2-50:fontfile=/System/Library/Fonts/Helvetica.ttc,\
drawtext=text='Reassign → Clear → Unblocked':fontcolor=#8B949E:fontsize=26:x=(w-text_w)/2:y=h/2+20:fontfile=/System/Library/Fonts/Helvetica.ttc" \
  "$ASSETS_DIR/section_remediation.png" 2>/dev/null

echo "Title/closing cards created."

# === PHASE 2: Create individual scene segments with Ken Burns effects ===
# Each segment: scale slightly larger than 1920x1080 and pan/zoom slowly

FADE=15  # 15 frames = 0.5s crossfade at 30fps

# Scene structure (image, duration_seconds, zoom_direction)
# 0. Title card — 5s
# 1. Legal context card — 5s
# 2. Control Tower KPIs — 13s (slow zoom in)
# 3. Hero: EAR CLEAR vs ITAR PROHIBITED — 8s (pan left to right)
# 4. EAR CLEAR panel detail — 10s (slow zoom in on panel)
# 5. ITAR PROHIBITED panel — 10s (zoom in on penalty)
# 6. Hard block section card — 3s
# 7. Workflow validator red block — 12s (zoom on error)
# 8. Remediation section card — 3s
# 9. Reassign → CLEAR — 10s (zoom)
# 10. Unblocked In Progress — 8s (zoom)
# 11. Inheritance chain — 12s (slow pan)
# 12. Privacy ECO vs Engineer — 10s (pan)
# 13. MCP Inspector — 10s (zoom)
# 14. SHA-256 Audit Trail — 10s (zoom)
# 15. Closing card — 5s
# Total: ~144s = 2:24

# Ken Burns filter: zoompan with slow zoom
# zoompan=z='min(zoom+0.001,1.08)':d=FRAMES:s=1920x1080:fps=30
# For panning left to right: x='iw/2-(iw/zoom/2)+10*on/FRAMES'

echo "Rendering scene segments..."

FPS=30

render_scene() {
  local input="$1"
  local output="$2"
  local duration="$3"
  local effect="$4"  # zoom_in, zoom_out, pan_right, pan_left, static
  local frames=$((duration * FPS))
  
  case "$effect" in
    zoom_in)
      ffmpeg -y -loop 1 -i "$input" -t "$duration" \
        -vf "scale=2048:1152,zoompan=z='min(zoom+0.0008,1.08)':d=$frames:s=1920x1080:fps=$FPS:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)',format=yuv420p" \
        -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p "$output" 2>/dev/null
      ;;
    zoom_out)
      ffmpeg -y -loop 1 -i "$input" -t "$duration" \
        -vf "scale=2048:1152,zoompan=z='if(eq(on,1),1.08,max(zoom-0.0008,1.0))':d=$frames:s=1920x1080:fps=$FPS:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)',format=yuv420p" \
        -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p "$output" 2>/dev/null
      ;;
    pan_right)
      ffmpeg -y -loop 1 -i "$input" -t "$duration" \
        -vf "scale=2160:1215,zoompan=z='1.0':d=$frames:s=1920x1080:fps=$FPS:x='(iw-iw/zoom)/2*on/$frames':y='(ih-ih/zoom)/4',format=yuv420p" \
        -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p "$output" 2>/dev/null
      ;;
    pan_left)
      ffmpeg -y -loop 1 -i "$input" -t "$duration" \
        -vf "scale=2160:1215,zoompan=z='1.0':d=$frames:s=1920x1080:fps=$FPS:x='(iw-iw/zoom)/2*(1-on/$frames)':y='(ih-ih/zoom)/4',format=yuv420p" \
        -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p "$output" 2>/dev/null
      ;;
    static)
      ffmpeg -y -loop 1 -i "$input" -t "$duration" \
        -vf "scale=1920:1080,format=yuv420p" \
        -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p "$output" 2>/dev/null
      ;;
  esac
  echo "  ✓ $(basename "$output") (${duration}s, $effect)"
}

# Render each scene
render_scene "$ASSETS_DIR/title_card.png"             "$ASSETS_DIR/seg00_title.mp4"        5  static
render_scene "$ASSETS_DIR/section_legal.png"           "$ASSETS_DIR/seg01_legal.mp4"        5  static
render_scene "$SCREENSHOTS/04-export-control-tower-kpis.png" "$ASSETS_DIR/seg02_tower.mp4"  13 zoom_in
render_scene "$SCREENSHOTS/01-hero-ear-clear-vs-itar-prohibited.png" "$ASSETS_DIR/seg03_hero.mp4" 8 pan_right
render_scene "$SCREENSHOTS/01a-judge6-ear-clear.png"   "$ASSETS_DIR/seg04_ear.mp4"         10 zoom_in
render_scene "$SCREENSHOTS/01b-judge7-itar-prohibited.png" "$ASSETS_DIR/seg05_itar.mp4"    10 zoom_in
render_scene "$ASSETS_DIR/section_block.png"            "$ASSETS_DIR/seg06_blocktitle.mp4"   3 static
render_scene "$SCREENSHOTS/02-workflow-validator-red-block.png" "$ASSETS_DIR/seg07_block.mp4" 12 zoom_in
render_scene "$ASSETS_DIR/section_remediation.png"      "$ASSETS_DIR/seg08_remtitle.mp4"     3 static
render_scene "$SCREENSHOTS/07-judge7-reassign-clear.png" "$ASSETS_DIR/seg09_reassign.mp4"  10 zoom_in
render_scene "$SCREENSHOTS/08-judge7-unblocked-in-progress.png" "$ASSETS_DIR/seg10_unblock.mp4" 8 zoom_out
render_scene "$SCREENSHOTS/03-inheritance-chain.png"    "$ASSETS_DIR/seg11_inherit.mp4"     12 pan_right
render_scene "$SCREENSHOTS/05-privacy-eco-vs-engineer.png" "$ASSETS_DIR/seg12_privacy.mp4" 10 pan_left
render_scene "$SCREENSHOTS/06a-mcp-inspector.png"       "$ASSETS_DIR/seg13_mcp.mp4"        10 zoom_in
render_scene "$SCREENSHOTS/06b-sha256-audit-trail.png"  "$ASSETS_DIR/seg14_audit.mp4"      10 zoom_in
render_scene "$ASSETS_DIR/closing_card.png"             "$ASSETS_DIR/seg15_closing.mp4"      5 static

echo ""
echo "All segments rendered. Creating concat list..."

# === PHASE 3: Concatenate with crossfade transitions ===
# Create file list
cat > "$ASSETS_DIR/concat.txt" << 'EOF'
file 'seg00_title.mp4'
file 'seg01_legal.mp4'
file 'seg02_tower.mp4'
file 'seg03_hero.mp4'
file 'seg04_ear.mp4'
file 'seg05_itar.mp4'
file 'seg06_blocktitle.mp4'
file 'seg07_block.mp4'
file 'seg08_remtitle.mp4'
file 'seg09_reassign.mp4'
file 'seg10_unblock.mp4'
file 'seg11_inherit.mp4'
file 'seg12_privacy.mp4'
file 'seg13_mcp.mp4'
file 'seg14_audit.mp4'
file 'seg15_closing.mp4'
EOF

echo "Concatenating segments..."
ffmpeg -y -f concat -safe 0 -i "$ASSETS_DIR/concat.txt" \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p \
  -movflags +faststart \
  "$OUTPUT_DIR/hackathon-demo-new.mp4" 2>/dev/null

FILESIZE=$(stat -f%z "$OUTPUT_DIR/hackathon-demo-new.mp4" 2>/dev/null || echo "unknown")
DURATION=$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$OUTPUT_DIR/hackathon-demo-new.mp4" 2>/dev/null)

echo ""
echo "=============================="
echo "✅ VIDEO RENDERED SUCCESSFULLY"
echo "=============================="
echo "File: $OUTPUT_DIR/hackathon-demo-new.mp4"
echo "Size: $FILESIZE bytes"
echo "Duration: ${DURATION}s"
echo "Resolution: 1920x1080"
echo "=============================="
