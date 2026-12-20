---
name: gif-maker
description: Turn a product video (for example 40 s of supplier footage) into seamless looping GIFs, each at most 19.5 MB (Shopify's limit is 20 MB), ready for the Shopify admin and product descriptions. Finds the best loop points, cross-dissolves the seam so nothing jumps, optionally boomerang. Use whenever the owner asks for GIFs from a video.
---

# GIF maker (looping GIFs from video)

Tool: `scripts/gif.py` (ffmpeg + numpy + Pillow; if Pillow/numpy are missing run `python3 scripts/photo.py setup` once and use `workspace/photo-venv/bin/python`). Output GIFs always loop forever (`loop 0`).

## Steps
1. Memory: `node office/cli.js notes-find photojournalist "gif <product>"`. Read the product note for what each moment should prove.
2. LOOK at the video first (skill `media-toolbox`: contact sheet `fps=2,scale=360:-1,tile=4x3`, then Read it). Write down the moments that show ONE clear thing each: the hook, the key function, a before/after, a close-up of the feature. Each GIF = one idea, 2-6 s. A 40 s video usually gives 4-8 GIFs.
3. Find loop points inside each moment: `python3 scripts/gif.py scan VIDEO --min 2 --max 6 --top 6` lists starts/durations whose first and last frame match (`jump` low = seamless) and that really move. Prefer a start/duration from the list that falls inside a moment you wrote down; otherwise pick your own start/dur and use `xfade`.
4. Make it: `python3 scripts/gif.py make VIDEO "<out>.gif" --start S --dur D --mode xfade --width 720`
   - `xfade` (default): the end dissolves into the start, no visible jump. Use for hand actions, pouring, cutting, spinning.
   - `boomerang`: forward then back, for a single motion that cannot repeat (a press, a lift). Do not use it for actions that look wrong in reverse (pouring, falling water, cutting).
   - `plain`: only when `scan` says `jump < 4` ("seamless as is").
   - `--crop x,y,w,h` (pixels of the video) zooms on the product; `--width 720` is the default (use 480 for tiny GIFs, 900 for hero GIFs); `--fps 20` default (10 for long ones).
   - HARD LIMIT (owner): a GIF is NEVER over 19.5 MB. The script enforces it: it compresses step by step (width, fps, colours, down to 320px / 10 fps / 32 colours) and, if it still does not fit, removes the file and tells you to shorten `--dur`. Always check the size yourself with `ls -l` before reporting; any file over 19.5 MB is a failure to fix. Aim for under 8 MB for page speed.
5. CHECK every GIF yourself: `python3 -c "from PIL import Image; im=Image.open('x.gif'); print(im.n_frames, im.info['loop'], im.size)"`, then a contact sheet of its frames (`python3 scripts/photo.py sheet check.jpg frame*.png`, or extract frames with ffmpeg) and Read it: first and last frame must look continuous, no burned-in captions or watermarks left. Supplier or other people's subtitles/logos/watermarks are removed while making the GIF: first choice `--crop` when they sit at an edge (check the product is still fully in frame), else `--clean x,y,w,h` (repeat for several boxes; fractions of the output frame) which inpaints that band in every frame. Look at the first, middle and last frame zoomed on the cleaned area: no smear, no ghost letters; if letters remain, widen the box by 20% and retry, or pick another moment where the caption is not over the product. A caption that moves, changes colour, or covers the product's key detail cannot be cleaned well: choose another moment or report it. Do not clean stock-agency watermarks or other brands' copyright marks, no flicker, colours not banded. Redo with another start/dur/mode when the seam is visible.
6. Name and place: `Photos/<Product English name>/GIFs/<Product> gif 01 <what it shows>.gif` (same product folder scheme as photos: see skill `photo-download`; when photos are also in the job they go to `Photos/`, never mixed with the GIFs; the folder is created if missing, never recreated). Keep a `GIFs/gifs.md` with, per file: source video, start, duration, mode, size, one line "what it shows" (the developer reads this to place each GIF in the right spot of the description).
7. Report in Russian: how many GIFs, their paths, sizes (MB), length, what each shows, and the ones you rejected and why.

## Rules
- Several GIFs per video: the owner wants DIFFERENT moments of the same video (for example a knife sharpener: the attachment being changed, the attachment being locked in, the blade being sharpened, the result), each one a separate looping GIF with its own start and length. Never make the same moment twice with different crops.
- The source video is never changed; work from a copy if needed. Videos come from the owner, the designer's supplier footage (`workspace/uploads/<product>/`), or a link the owner gives (download only what the owner pointed to, with `scripts/fetch-video.sh`).
- No logo on GIFs unless the owner asks for it explicitly.
- Do not make GIFs from competitors' ads or stock previews with watermarks.
- GIF is lossy and 256 colours: if a clip has gradients and bands, shorten it or lower the width rather than raise the fps.
- Shopify: GIFs go to the developer (skill `shopify-product-pages` inserts them into the description); the folder `GIFs/` and `gifs.md` are the hand-off.
