---
name: visual-quality-guard
description: Designers - never ship stretched, squashed, cropped-off, blurry or low-resolution visuals. Aspect-ratio-safe fitting, resolution rules, safe zones, and an automatic check script before delivery.
---

# Visual quality guard (both designers; owner complaint: stretched, not fitting the screen, low quality)

## Hard rules
1. **Never change the aspect ratio of any footage or image.** No non-uniform scale (`scaleX != scaleY`), no `-vf scale=1080:1350` on a clip with another ratio. Fit modes only:
   - `cover` = scale uniformly until the frame is filled, crop the overflow (centered on the subject, not the middle blindly);
   - `contain` = scale uniformly to fit inside, fill the rest with a blurred copy of the same clip (blur 40-60 px, darkened) or a clean brand background. Never black bars unless asked.
   In ffmpeg: `scale=1080:1350:force_original_aspect_ratio=increase,crop=1080:1350` (cover) or `scale=...:force_original_aspect_ratio=decrease` + blurred background overlay (contain). In canvas/CSS: `object-fit: cover|contain`; in canvas `drawImage` always with source rect cropping, never separate w/h scaling.
2. **Everything must fit the 4:5 frame (1080x1350)**: product fully visible (not cut at the edges) in product shots; text inside the safe zone (5% side margins; keep key text out of the top 12% and bottom 15% where the Instagram/Facebook UI overlays).
3. **Resolution**: source must be at least as large as the target region after scaling. Never upscale a source more than 1.5x; if smaller, use it as a framed card (smaller area) or on a blurred background, or find a better source (other supplier video, `Photos/edited`, a higher-res listing image). Prefer video sources 720p+ for full-screen use. Upscaling tools only if they are installed and the result is checked.
4. **Sharpness**: render at 1080x1350, 30 fps minimum, H.264 CRF 16-18, `-pix_fmt yuv420p`, `-movflags +faststart`. Export frames from the HTML timeline at device scale 1 (exact 1080 px), never a scaled screenshot.
5. **Text**: min caption height 56 px at 1080 width, high contrast (white + dark shadow/box), no text over busy faces.
6. **Watermarks/burned captions** of suppliers are covered with the approved fast route from the handbook, not stretched around.

## Check script (run before delivering; fix and re-render if any FAIL)
`python3 scripts/check-creative.py <video.mp4> [more.mp4]` - verifies size 1080x1350, fps >= 30, h264/yuv420p, audio present, duration, black/frozen segments, and writes `<video>.check.png` (contact sheet of 12 frames). Then LOOK at the contact sheet with the Read tool: any stretched face/product (wrong proportions), cut-off product, blurry frame, text outside the safe zone = redo that scene.
(The script exists: `scripts/check-creative.py`. Use `--size 1080x1920` etc. if the order asks for another size.)

## Quick visual test of proportions
Round things stay round (wheels, lids, faces), people are not wide or thin, logos keep their ratio. If you doubt, overlay a circle test on the first frame.
