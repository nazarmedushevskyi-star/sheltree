---
name: video-production-kit
description: How to use the project's video tools in tools/video-kit - render.mjs (HTML/JS timeline to MP4 via Playwright + ffmpeg), tts.py (free edge-tts voices with word timings), mix.py (music ducking + loudness), sheet.py (contact sheets), the template with captions and Shop Now button, and the reference project.
---

# Video production kit (`tools/video-kit/`)

Installed by `npm run setup` (playwright-core, ffmpeg via Homebrew on Mac, Python venv with edge-tts/numpy/scipy/pillow).

## Files
- `render.mjs` — `node tools/video-kit/render.mjs <dir> stills 0,30,90` · `node tools/video-kit/render.mjs <dir> video out.mp4 --w 1080 --h 1350 --fps 30 --frames 900 --scale 2 --crf 15 --audio mix.wav`. The page must set `window.ready = true` and define `renderFrame(frame)` (deterministic; may be async, e.g. to seek a video). Captures the first `<canvas>` (fast) or the viewport. Renders at `--scale 2` and downsamples with lanczos for crisp text. Output: H.264 High, yuv420p, BT.709, SAR 1:1, faststart, AAC 256k.
- `tts.py` — `.venv/bin/python tools/video-kit/tts.py samples "<line>" <dir>` (4 US voices), `say script.txt vo.wav --voice en-US-AndrewNeural [--rate +5%]` → `vo.wav` + `vo.words.json` (word timings for captions). `voices en-US` lists all.
- `mix.py` — `.venv/bin/python tools/video-kit/mix.py --voice vo.wav --music "<track>" --dur 30 --out mix.wav [--voice-offset 0.3 --music-gain -16 --duck 20]`: sidechain ducking, fade-out, loudnorm -14 LUFS / -1 dBTP; prints measured loudness.
- `sheet.py` — `.venv/bin/python tools/video-kit/sheet.py video.mp4 sheet.jpg --every 1` → look at it with the Read tool.
- `template/index.html` — canvas timeline with word captions (highlighted current word, safe position ~80% height) and an animated Shop Now pill button; replace the background with footage.
- `reference/` — the owner's proven project (3D product camera moves, audio build). Read, don't modify.

## Footage in the timeline
Pre-extract frames for exact sync: `ffmpeg -i clip.mp4 -vf "fps=30,scale=1080:-2" _work/v1/clipA/%05d.jpg`, then draw `img[frame - sceneStart]` in `renderFrame`. Or use `<video>` and `await` a `seeked` event in `renderFrame` (slower but fine).

## Checks
`python3 scripts/check-creative.py <mp4>`; `ffprobe -v error -show_streams <mp4>`; loudness `ffmpeg -i <mp4> -af loudnorm=print_format=summary -f null -`.

## Speed tips
Test with `--scale 1` and stills; final with `--scale 2`. Unchanging layers drawn once to an offscreen canvas. Long renders: run in background and check the log.
