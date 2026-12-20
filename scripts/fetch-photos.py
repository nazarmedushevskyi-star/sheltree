#!/usr/bin/env python3
"""Download product photos into Photos/<Product>/ (project root) as PNG or JPEG.
Usage: python3 scripts/fetch-photos.py "<Product name in English>" urls.txt [--referer URL] [--min 400] [--png] [--sub Photos]
  urls.txt: one image URL per line (collect them from the page with the browser, see skill photo-download).
The 'Photos' folder is created only if it does not exist yet. Size suffixes (AliExpress _640x640.jpg_.webp, Amazon ._AC_SX679_) are stripped to get the full image.
Skips tiny icons, duplicates (hash) and non-images. WebP/AVIF are converted to JPEG (PNG with --png or when transparent)."""
import sys, os, re, hashlib, argparse, urllib.request, io

def norm(u):
    u = u.strip().split('#')[0]
    if u.startswith('//'): u = 'https:' + u
    u = re.sub(r'(\.(?:jpe?g|png|webp))_\d+x\d+[a-z0-9]*\.(?:jpe?g|png|webp)(?:_\.(?:webp|avif))?$', r'\1', u, flags=re.I)  # AliExpress thumbs
    u = re.sub(r'_\.(webp|avif)$', '', u, flags=re.I)
    u = re.sub(r'(\.(?:jpe?g|png))_\.(?:webp|avif)$', r'\1', u, flags=re.I)
    u = re.sub(r'\._[A-Z0-9,_\-]+_(\.(?:jpe?g|png))$', r'\1', u)  # Amazon ._AC_SX679_.jpg
    return u

def safe(name):
    n = re.sub(r'[\\/:*?"<>|]+', ' ', name).strip(); n = re.sub(r'\s+', ' ', n)
    return n.title() if n.islower() else n

ap = argparse.ArgumentParser(); ap.add_argument('product'); ap.add_argument('urls'); ap.add_argument('--referer', default=''); ap.add_argument('--min', type=int, default=400); ap.add_argument('--png', action='store_true'); ap.add_argument('--sub', default='', help='subfolder inside the product folder, e.g. Photos (use it when the job also has GIFs/videos)'); ap.add_argument('--root', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'Photos'))
a = ap.parse_args()
try: from PIL import Image
except ImportError: sys.exit('Pillow missing: python3 scripts/photo.py setup, then use workspace/photo-venv/bin/python')
root = a.root
if not os.path.isdir(root): os.makedirs(root); print('Created', root)
out = os.path.join(root, safe(a.product), a.sub) if a.sub else os.path.join(root, safe(a.product)); os.makedirs(out, exist_ok=True)
existing = [f for f in os.listdir(out) if re.match(r'.*\.(jpg|png)$', f)]; start = len(existing); n = 0; skipped = []
seen = set(hashlib.md5(open(os.path.join(out, f), 'rb').read()).hexdigest() for f in existing)  # re-running the same product does not save the same photo twice
for line in open(a.urls):
    if not line.strip(): continue
    u = norm(line)
    if not u.startswith('http'): skipped.append((line.strip()[:70], 'not a URL')); continue
    try:
        req = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36', 'Referer': a.referer or re.match(r'https?://[^/]+/', u).group(0), 'Accept': 'image/*'})
        data = urllib.request.urlopen(req, timeout=40).read()
    except Exception as e: skipped.append((u[:70], 'download failed: %s' % e)); continue
    h = hashlib.md5(data).hexdigest()
    if h in seen: skipped.append((u[:70], 'duplicate')); continue
    try: im = Image.open(io.BytesIO(data)); im.load()
    except Exception: skipped.append((u[:70], 'not an image')); continue
    if min(im.size) < a.min: skipped.append((u[:70], 'too small %sx%s' % im.size)); continue
    seen.add(h); n += 1; base = os.path.join(out, '%s %02d' % (safe(a.product), start + n))
    alpha = im.mode in ('RGBA', 'LA') or (im.mode == 'P' and 'transparency' in im.info)
    if a.png or alpha: im.convert('RGBA' if alpha else 'RGB').save(base + '.png', 'PNG', optimize=True)
    elif u.lower().split('?')[0].endswith(('.jpg', '.jpeg')) and im.format == 'JPEG': open(base + '.jpg', 'wb').write(data)  # original bytes, no recompression
    else: im.convert('RGB').save(base + '.jpg', 'JPEG', quality=95, subsampling=0)
print('Saved %d photos to %s' % (n, out))
for s, why in skipped: print('skipped:', why, s)
