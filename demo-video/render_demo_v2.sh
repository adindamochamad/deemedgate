#!/bin/bash
# DeemedGate Demo Video Renderer v2 — Ken Burns from screenshots + pre-rendered cards
set -euo pipefail

SCREENSHOTS="/Users/mac/Development/DeemedGate/docs/screenshots"
ASSETS="/Users/mac/Development/DeemedGate/demo-video/assets"
OUTPUT="/Users/mac/Development/DeemedGate/demo-video/final"
mkdir -p "$OUTPUT"

FPS=30

render_scene() {
  local input="$1"
  local output="$2"
  local duration="$3"
  local effect="$4"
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
        -vf "scale=2160:1215,zoompan=z='1.0':d=$frames:s=1920x1080:fps=$FPS:x='min((iw-ow)*on/$frames,iw-ow)':y='(ih-oh)/2',format=yuv420p" \
        -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p "$output" 2>/dev/null
      ;;
    pan_down)
      ffmpeg -y -loop 1 -i "$input" -t "$duration" \
        -vf "scale=2048:1152,zoompan=z='1.0':d=$frames:s=1920x1080:fps=$FPS:x='(iw-ow)/2':y='min((ih-oh)*on/$frames,ih-oh)',format=yuv420p" \
        -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p "$output" 2>/dev/null
      ;;
    static)
      ffmpeg -y -loop 1 -i "$input" -t "$duration" \
        -vf "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=#0D1117,format=yuv420p" \
        -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p "$output" 2>/dev/null
      ;;
    fade_static)
      ffmpeg -y -loop 1 -i "$input" -t "$duration" \
        -vf "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=#0D1117,fade=t=in:st=0:d=0.5,fade=t=out:st=$((duration-1)):d=0.8,format=yuv420p" \
        -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p "$output" 2>/dev/null
      ;;
  esac
  echo "  ✓ $(basename "$output") (${duration}s, $effect)"
}

echo "=== Rendering 16 scene segments ==="

# Scene order matching the demo narration script
render_scene "$ASSETS/title_card.png"                                "$ASSETS/seg00.mp4"   5  fade_static
render_scene "$ASSETS/section_legal.png"                             "$ASSETS/seg01.mp4"   5  fade_static
render_scene "$SCREENSHOTS/04-export-control-tower-kpis.png"         "$ASSETS/seg02.mp4"  13  zoom_in
render_scene "$SCREENSHOTS/01-hero-ear-clear-vs-itar-prohibited.png" "$ASSETS/seg03.mp4"   8  pan_right
render_scene "$SCREENSHOTS/01a-judge6-ear-clear.png"                 "$ASSETS/seg04.mp4"  12  zoom_in
render_scene "$SCREENSHOTS/01b-judge7-itar-prohibited.png"           "$ASSETS/seg05.mp4"  12  zoom_in
render_scene "$ASSETS/section_block.png"                             "$ASSETS/seg06.mp4"   3  fade_static
render_scene "$SCREENSHOTS/02-workflow-validator-red-block.png"       "$ASSETS/seg07.mp4"  12  zoom_in
render_scene "$ASSETS/section_remediation.png"                       "$ASSETS/seg08.mp4"   3  fade_static
render_scene "$SCREENSHOTS/07-judge7-reassign-clear.png"             "$ASSETS/seg09.mp4"  10  zoom_in
render_scene "$SCREENSHOTS/08-judge7-unblocked-in-progress.png"      "$ASSETS/seg10.mp4"   8  zoom_out
render_scene "$ASSETS/section_inheritance.png"                       "$ASSETS/seg11a.mp4"  3  fade_static
render_scene "$SCREENSHOTS/03-inheritance-chain.png"                 "$ASSETS/seg11b.mp4" 10  pan_right
render_scene "$ASSETS/section_privacy.png"                           "$ASSETS/seg12a.mp4"  3  fade_static
render_scene "$SCREENSHOTS/05-privacy-eco-vs-engineer.png"           "$ASSETS/seg12b.mp4"  8  pan_down
render_scene "$ASSETS/section_mcp.png"                               "$ASSETS/seg13a.mp4"  3  fade_static
render_scene "$SCREENSHOTS/06a-mcp-inspector.png"                    "$ASSETS/seg13b.mp4"  8  zoom_in
render_scene "$SCREENSHOTS/06b-sha256-audit-trail.png"               "$ASSETS/seg14.mp4"   8  zoom_in
render_scene "$ASSETS/closing_card.png"                              "$ASSETS/seg15.mp4"   6  fade_static

echo ""
echo "=== Concatenating all segments ==="

# Create concat list
cat > "$ASSETS/concat.txt" << 'EOF'
file 'seg00.mp4'
file 'seg01.mp4'
file 'seg02.mp4'
file 'seg03.mp4'
file 'seg04.mp4'
file 'seg05.mp4'
file 'seg06.mp4'
file 'seg07.mp4'
file 'seg08.mp4'
file 'seg09.mp4'
file 'seg10.mp4'
file 'seg11a.mp4'
file 'seg11b.mp4'
file 'seg12a.mp4'
file 'seg12b.mp4'
file 'seg13a.mp4'
file 'seg13b.mp4'
file 'seg14.mp4'
file 'seg15.mp4'
EOF

ffmpeg -y -f concat -safe 0 -i "$ASSETS/concat.txt" \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p \
  -movflags +faststart \
  "$OUTPUT/hackathon-demo-new.mp4" 2>/dev/null

FILESIZE=$(stat -f%z "$OUTPUT/hackathon-demo-new.mp4")
DURATION=$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$OUTPUT/hackathon-demo-new.mp4")

echo ""
echo "=============================="
echo "✅ VIDEO RENDERED SUCCESSFULLY"
echo "=============================="
echo "File: $OUTPUT/hackathon-demo-new.mp4"
echo "Size: $(echo "$FILESIZE / 1048576" | bc)MB ($FILESIZE bytes)"
echo "Duration: ${DURATION}s"
echo "Resolution: 1920x1080"
echo "=============================="
