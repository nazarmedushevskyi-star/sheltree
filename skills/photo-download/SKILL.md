---
name: photo-download
description: Download all product photos (or one named photo) from a page link (Amazon, supplier sites such as Alibaba/1688, Shopify stores, any site) into Photos/<Product name in English>/ as PNG or JPEG at full size. Use whenever the owner gives a link and asks to export, download or save photos.
---

# Photo download

The owner's order "download the photos from this link" IS the permission to download those images. Nothing else is downloaded (no files other than images, no installers).

## Folder rule (fixed, owner's scheme)
- Root: `Photos/` (project root). Created only the first time (the script creates it if missing and never recreates it). Never put photos anywhere else unless the owner says so.
- One job = one product folder named with the product's English name: `Photos/Knife Sharpener/`. Translate a Russian name to a short English product name; if unknown, take it from the page title.
- ONLY PHOTOS requested: the photos go straight into the product folder: `Knife Sharpener/Knife Sharpener 01.jpg, 02, ...` (script without `--sub`).
- PHOTOS + GIFs (or a video) requested: the product folder gets two subfolders: `Photos/` (the photos, script with `--sub Photos`) and `GIFs/` (looping GIFs, skill `gif-maker`; a downloaded product video, if asked, goes to `Videos/`). 
- ONLY GIFs requested: `Knife Sharpener/GIFs/`.
- If a product folder already has loose photos and GIFs are now requested: create `Photos/` and MOVE those photos into it (they are your own files; write the move in `Photo log.md`), then add `GIFs/`. Never leave half the files in the root and half in subfolders.
- PNG or JPEG only (WebP/AVIF are converted; transparent images stay PNG). Numbering continues when the same product is run again; the same image is never saved twice. One requested photo: same folder, named by what it is (`Knife Sharpener main.jpg`).

## Steps
1. Memory first: `node office/cli.js notes-find photojournalist "<product or site>"` and read `knowledge/agents/photojournalist/Photo sources playbook.md` (per-site tricks that worked).
3. Collect image URLs with `browser_evaluate` (one script, return a JSON array):
   - all `img[src]`, `img[data-src]`, `img[srcset]` (take the largest), `source[srcset]`, CSS `background-image`, `<meta property="og:image">`, JSON-LD `image`;
   - Amazon: the page's `colorImages` / `ImageBlockATF` data holds `hiRes` / `large` URLs of the gallery; take those, not the thumbnails;
   - AliExpress: gallery images plus description images; URLs end with `_640x640.jpg_.webp` (the script strips it to the original);
   - Shopify stores: `/products/<handle>.json` returns all `images[].src` (try it first: `curl`), remove the `?v=` and `_800x` size parts if the original loads.
   - Keep only the product's own photos: drop logos, icons, sprites, payment badges, related-product and ad images, reviews' avatars. Reviews' customer photos only if the owner asks.
4. Write the URLs to `workspace/photo-tmp/<slug>-urls.txt` and run: `python3 scripts/fetch-photos.py "Knife Sharpener" workspace/photo-tmp/<slug>-urls.txt --referer "<page url>" [--sub Photos]` (use `workspace/photo-venv/bin/python` if the venv exists).
5. LOOK at the result: `python3 scripts/photo.py sheet workspace/photo-tmp/<slug>-sheet.jpg "<folder>"/*` then Read the sheet. Remove junk the script could not recognize (banners, size charts) by moving it to `<folder>/_rejected/`, never delete the owner's files. Report how many photos, their sizes, and what was skipped and why.
6. If the site blocks (captcha, login wall, empty gallery): one more attempt (other URL form, mobile page, a plain `curl` of the page or of `<store>/products/<handle>.json`), then set `node office/cli.js state photojournalist waiting "AliExpress CAPTCHA/login: owner must solve it once in the open agents' Chrome window, then repeat the task"` and report the same to PM. Never solve CAPTCHAs yourself, never type passwords, never use paid captcha services. If the browser tool cannot connect (port 9333), retry once: the office starts the Chrome before the run.

## Rights note
Photos from suppliers and competitors are used as references and for the owner's own store assets. Do NOT take images from stock sites' watermarked previews (Shutterstock, Getty, Adobe Stock, Alamy...) and do not strip their watermarks: report that a licensed version is needed.

## After every download: the hero image (owner, 2026-11-24)
A product download is not finished until `<Product>/Hero/` contains the hero image (the most beautiful non-white-background photo with the 4-qualities footer). Follow the HERO IMAGE section of `agents/photojournalist.md`. The product folder then holds `Photos/`, `GIFs/` (if made), `Videos/` (if any) and `Hero/`.
