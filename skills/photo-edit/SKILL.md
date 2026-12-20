---
name: photo-edit
description: Photoshop-level photo work from the command line: remove watermarks/text/objects (inpaint), add a logo (only when the owner asks), recolor a part of the photo, cut out the product and change the background, resize/crop/convert, add text, build product mockups (box, packaging, scene) with HTML/SVG rendering or an image-generation API. Use for every request to change, fix, brand or create a photo.
---

# Photo edit

## Toolbox (check once: `python3 -c "import PIL,numpy,cv2"`; if something is missing run `python3 scripts/photo.py setup` once, it builds the packages; normally `npm run setup` already installed them in `.venv`, so use `.venv/bin/python`)
`scripts/photo.py` (boxes are `x,y,w,h`; values <= 1 are fractions of the image, bigger are pixels):
- `info FILE...` size, format, weight
- `convert IN OUT` (png/jpg), `resize IN OUT --w N | --h N | --square N [--bg #fff]`, `crop IN OUT --box ...`
- `logo IN OUT LOGO --pos br|bl|tr|tl|tc|bc|c|fx,fy --scale 0.18 --margin 0.03 --opacity 1`
- `recolor IN OUT --box ... --to #1E5AC8` (or `--hue 40`, optional `--from-hue 0 --tol 30` to touch only one colour)
- `inpaint IN OUT --box ... [--box ...]` removes a watermark, text, logo, object, date stamp (OpenCV Telea; for big areas run twice with `--method ns`)
- `cutout IN OUT.png` removes the background (rembg; colour key fallback `--color #FFFFFF --tol 30`), `bg CUT.png OUT --bg #FFE9C8|image.jpg --shadow` puts the product on a new background
- `text IN OUT "words" --pos 0.5,0.9 --size 0.06 --color #fff`
- `sheet OUT.jpg FILES...` contact sheet to LOOK at many files at once.
Also available: ImageMagick (`convert` / `magick`), `ffmpeg`, Pillow in Python scripts, Playwright (render HTML/SVG/CSS/Three.js scenes to PNG) for anything the toolbox does not cover: write a short script and run it.

## Rules
1. Originals are never overwritten. Work on copies in the job folder (`Photos/<Product>/edits/` for photos from there, otherwise next to the source with a suffix `_edit`, `_logo`, `_nowm`). Tell the owner the exact paths.
2. LOOK at every result with the Read tool (zoom: crop the area first) and compare with the original. Redo until clean: no smears at the inpaint spot, no halo around cutouts, logo not blurry, colours natural. Max 3 attempts per defect, then say honestly what is left.
3. Logo (only on the owner's explicit request): use the approved logo file in `Photos/Brand/` (made with skill `logo-and-brand-kit`); prefer a transparent PNG/SVG. Never invent or redraw the logo; no other brand's logo. If no usable file exists, tell PM that the owner must supply it (and use a clearly temporary text placeholder only if the owner agreed).
4. Product fidelity: never change the product's shape, text on the packaging, ports, size or colour options unless the owner asks for exactly that. No fake certifications, awards, ratings, discount badges or before/after claims the owner did not provide.
5. Watermarks: remove the supplier's / marketplace's own marks (supplier store name, seller logo, date stamps) when asked. Do not remove marks of stock-photo agencies, photographers or other brands' copyright notices: report that licence is needed.
6. Quality: keep the original resolution or larger, save JPEG at quality 95 (subsampling 0) or PNG, sRGB. Standard sizes when asked: Shopify product 2048x2048 square, ad 1080x1350 (4:5), story 1080x1920.
7. Mockups ("a box for the product", packaging, scene): build from the real product cutout, then compose. Options in order: (a) HTML/SVG/CSS (or Three.js) scene rendered with Playwright to PNG at 2x (boxes, labels, shadows, reflections); (b) Pillow/ImageMagick composition (perspective with `convert -distort Perspective`); (c) the "ChatGPT-style edits" method below, or a free browser generator (skill `browser-image-generation`) for the scene only. No paid API in this project.
8. Anything that spends money (paid API, paid stock) needs the owner's yes first.
9. Always write the result list in the report: file, what changed, size. Add an `edit-log.md` in the job folder for jobs with several steps (command lines used, so the job can be repeated).

## ChatGPT-style edits (any change the owner can describe in words) — you do them yourself, NO API key needed
You are Claude: you SEE the photo (Read tool), plan the edit like a retoucher, and carry it out with code and the toolkit, then check the result with your own eyes. Typical requests: change the background or scene, put the product on a kitchen counter, add steam, light, a shadow or a reflection, change the colour of a part, remove an object or text, restyle, extend the canvas, merge photos, add or fix text, make a lifestyle or studio shot, a box or packaging.
Method, in this order:
1. LOOK and plan: what must change, what must stay (the product itself: shape, proportions, colours, label text, logo, buttons). Write the plan in 3-5 lines in `edit-log.md`.
2. Cut out the product cleanly (`photo.py cutout`; fix the edge by hand with Pillow/OpenCV if there is a halo: erode 1-2 px, feather, decontaminate edge colours).
3. Build the new scene, best option first:
   - a REAL photo background: find a free-licence photo (Pexels, Pixabay, Unsplash, Mixkit; no watermark; record the source and licence in `sources.md`) with the browser, e.g. a bright kitchen counter, marble, wood, a blurred kitchen; the same for hands holding objects or steam, when a real photo exists;
   - a procedural scene: HTML/CSS/SVG or Three.js rendered with Playwright at 2x (gradients, soft light, table surfaces, reflections), or Pillow/OpenCV drawing (gradients, noise, blur, vignette);
   - extend or fill the canvas: edge-aware inpainting (`photo.py inpaint`) and mirrored/blurred edge extension.
4. COMPOSE it so it looks real: match perspective and scale, colour and brightness of the background (histogram or simple gain/gamma matching), add a contact shadow under the product and a soft ambient shadow (`photo.py bg --shadow` or a blurred, offset, darkened copy of the cutout alpha), add a faint reflection for glossy surfaces, light wrap on the edges, film grain matched to the background, slight depth-of-field blur on the background only.
5. CHECK like a customer: zoom into the edges, the shadow, the label text; compare with the original (`photo.py sheet`); redo until it looks photographed, not pasted. Up to 3 rounds per image.
6. Be honest about limits. Without an image-generation model you cannot invent new photoreal content from nothing (a specific person, a new realistic object, a scene that exists in no photo). If the request needs that and no real photo or procedural scene can do it convincingly, say so in the report, deliver the best honest version (for example the product on a clean studio background with realistic shadow) and name what is missing. Never present a rough composite as perfect, never claim "AI generated".
7. Product fidelity above all: never alter the real product's look, text, logo or parts unless the owner asks for exactly that; never invent claims, certifications or text in the image.
8. Save as `<name>_edit.png/jpg` (or the requested name) next to the source or in `edited/`; the originals stay untouched; log the steps in `edit-log.md` so the edit can be repeated.

### Generated scenes without an API
When a scene cannot be built from real photos or procedurally, generate ONLY the background/scene in a free browser generator (skill `browser-image-generation`) and composite the REAL product cut-out on top (step 4). Never let a generator redraw the product itself.

## Hero image with a features footer
For Shopify heroes and Amazon infographic images: pick the most beautiful lifestyle photo (or build one with `cutout` + `bg` + shadow), then `.venv/bin/python scripts/photo.py footer <photo> "Photos/<Product>/shopify/<Product> hero.jpg" --features "A|B|C|D" --icons gear,diamond,target,shield` (4 real qualities, 1-3 words each), plus a `--ratio 1.25` version for 4:5. Look at the result and redo until clean.
