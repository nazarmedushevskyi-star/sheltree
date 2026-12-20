---
name: photo-compose
description: Composite product cut-outs into new scenes that look photographed - clean cut-outs, perspective and scale, colour/light matching, contact and ambient shadows, reflections, grain, depth of field - for lifestyle images, Amazon secondary images and ad stills, without changing the real product.
---

# Photo composition

## Steps
1. **Cut-out**: `.venv/bin/python scripts/photo.py cutout <in> <out.png>` (rembg); fix edges (erode 1-2 px, feather 1 px, decontaminate colour spill with OpenCV).
2. **Scene**: real photo (own, supplier's, free-licence stock — `stock-footage-free`), a procedural studio (HTML/CSS/SVG rendered with Playwright at 2x, Pillow gradients), or a generated background (skill `browser-image-generation`, scene only).
3. **Match geometry**: camera height/angle, horizon, scale against known objects (a mug ~ 9.5 cm tall), perspective warp if needed (`magick … -distort Perspective`).
4. **Match light & colour**: light direction (shadows must agree), colour temperature and contrast (histogram/gain-gamma match per channel), highlights on glossy surfaces from the scene's light.
5. **Shadows**: contact shadow (dark, tight, blurred 2-4 px) + soft ambient/cast shadow in the light direction (blurred, 20-40% opacity). `photo.py bg … --shadow` for simple cases.
6. **Reflection** on glossy tables: flipped, faded, slightly blurred copy.
7. **Finish**: light wrap on edges, matching grain/noise, gentle depth of field on the background only, final crop to the destination size.
8. **Check**: zoom 200% on edges and shadow; compare the product to the original (shape, colour, label text identical); contact sheet; up to 3 rounds.

Save as `Photos/<Product>/<destination>/<name>_v<N>.jpg` (sRGB, quality 95) with a line in `edit-log.md` (sources, steps).
