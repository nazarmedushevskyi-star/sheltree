---
name: media-toolbox
description: Inspect, understand, convert, compress, find and move product media (GIFs, videos, photos). Builds contact sheets so you can SEE what a GIF or video shows, writes media notes, shrinks files to the 20 MB Shopify limit, converts GIF/MP4/WebP/JPG, and finds free-licence replacements. Use whenever a task involves GIFs, videos or photos of a product.
---

# Media toolbox

## Tools (check once per task, then reuse)
- `ffmpeg` (the designer's pipeline uses it): `which ffmpeg`. `ffprobe` may be missing: read stream info with `ffmpeg -hide_banner -i FILE 2>&1 | grep -E "Duration|Stream"`.
- Python: `python3 -c "from PIL import Image"` (Pillow: `Image.open(f).n_frames`, `.size`); Node: `sharp` if installed. If a tool is missing, say which and use the fallback; never stop because of that.
- Work on COPIES. The owner's originals are never edited or overwritten; derived files get a suffix (`_web`, `_small`) and are listed in the report.

## 1. Inspect (always first)
`ls -l FILE` (bytes), duration, size in pixels, fps, frames. **Limits for Shopify product media: images and GIFs up to 20 MB each (keep images under about 5000 px per side), videos mp4/mov up to 1 GB.** A file over 20 MB is not uploaded as it is: report it, and (only as an extra copy) make a smaller version (section 3).

## 2. UNDERSTAND what a GIF or video shows (you must be able to "watch" it)
Make a contact sheet and LOOK at it with the Read tool (it shows images):
```
# overview: about 12 frames spread over the whole clip (N = 12 / duration in seconds)
ffmpeg -v error -y -i IN -vf "fps=2,scale=360:-1,tile=4x3" -frames:v 1 sheet.png
# only where the scene changes (long clips)
ffmpeg -v error -y -i IN -vf "select='gt(scene,0.2)',scale=360:-1,tile=4x3" -frames:v 1 -vsync vfr scenes.png
# zoom on a moment: dense strip of 3 seconds starting at 4 s
ffmpeg -v error -y -ss 4 -t 3 -i IN -vf "fps=6,scale=360:-1,tile=6x3" -frames:v 1 zoom.png
```
Two passes: overview first, then a dense strip of the interesting seconds. Then describe it in `media-notes.md` (one block per file): what happens in order (beats, e.g. "hand unscrews the attachment, takes a new one, screws it in"), which product feature or sentence of the description it proves (e.g. "replaceable attachment"), the best moment for a still/preview, whether it has burned-in text, logos, watermarks or a foreign brand (a reason not to use it), and a one-line alt text. Use the notes to ORDER the gallery by the story (hero or in-use first, then one feature per file in the order of the description, then size, specs, package) and to place each file next to the matching description section. Never guess a file's content from its name.

## 3. Convert and shrink
```
# GIF -> small GIF (try fps 12 / width 480, then 10 / 400, until under 19 MB; keep the loop)
ffmpeg -v error -y -i IN -vf "fps=12,scale=480:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer" -loop 0 OUT_small.gif
# GIF or video -> web MP4 (much smaller, same look; Shopify plays it as product video)
ffmpeg -v error -y -i IN -movflags +faststart -pix_fmt yuv420p -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" -an OUT_web.mp4
# MP4 -> GIF (short clips only, 2-6 s)
ffmpeg -v error -y -ss START -t LEN -i IN.mp4 -vf "fps=12,scale=480:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse" -loop 0 OUT.gif
# photo -> jpg / webp, longest side at most 2048 px
ffmpeg -v error -y -i IN -vf "scale='min(2048,iw)':-2" -q:v 3 OUT.jpg
# trim / extract a still
ffmpeg -v error -y -ss 2.4 -i IN -frames:v 1 still.png
```
After every conversion re-check the size with `ls -l` and look at a contact sheet of the result (colours, banding, speed).

## 4. Find media when the owner gave none (the owner allows this for the product page you are filling)

## 5. Upload and download
