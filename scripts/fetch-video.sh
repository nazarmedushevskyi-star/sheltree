#!/usr/bin/env bash
# Download one product video (direct .mp4 or .m3u8 URL) and verify it.
# Usage: bash scripts/fetch-video.sh "<video-url>" <out-dir> [name]
# Example: bash scripts/fetch-video.sh "https://.../abc.mp4" workspace/uploads/my-product supplier-1
set -euo pipefail
URL="${1:-}"; OUT="${2:-}"; NAME="${3:-supplier-video}"
if [ -z "$URL" ] || [ -z "$OUT" ]; then echo "usage: fetch-video.sh <video-url> <out-dir> [name]" >&2; exit 2; fi
case "$URL" in http://*|https://*) ;; *) echo "URL must start with http(s)://" >&2; exit 2;; esac
NAME="$(printf '%s' "$NAME" | tr -c 'A-Za-z0-9._-' '_')"
mkdir -p "$OUT"
DEST="$OUT/$NAME.mp4"
UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
REF="${VIDEO_REFERER:-https://www.aliexpress.com/}"
if printf '%s' "$URL" | grep -qi '\.m3u8'; then
  command -v ffmpeg >/dev/null || { echo "ffmpeg is needed for .m3u8 streams" >&2; exit 3; }
  ffmpeg -y -loglevel error -user_agent "$UA" -headers "Referer: $REF"$'\r\n' -i "$URL" -c copy -bsf:a aac_adtstoasc "$DEST"
else
  curl -fsSL --retry 2 --connect-timeout 20 --max-time 300 -A "$UA" -e "$REF" -o "$DEST" "$URL"
fi
SIZE=$(wc -c < "$DEST" | tr -d ' ')
if [ "$SIZE" -lt 5000 ]; then echo "Downloaded file is only $SIZE bytes: probably an error page or a block, not a video." >&2; rm -f "$DEST"; exit 4; fi
if command -v ffprobe >/dev/null; then
  INFO=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height,duration -of csv=p=0 "$DEST" 2>/dev/null || true)
  [ -n "$INFO" ] || { echo "ffprobe could not read a video stream: not a valid video." >&2; rm -f "$DEST"; exit 4; }
  echo "OK $DEST  ${SIZE} bytes  (width,height,duration: $INFO)"
else
  echo "OK $DEST  ${SIZE} bytes  (ffprobe not installed, not verified)"
fi
