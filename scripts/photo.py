#!/usr/bin/env python3
"""Photo toolkit for the photojournalist agent. Pillow + numpy; OpenCV and rembg are used when installed.
Commands: info convert resize crop logo recolor inpaint cutout bg text mask sheet footer (hero image with a features footer bar).
Run `python3 scripts/photo.py setup` once to create workspace/photo-venv with all optional packages, then use `workspace/photo-venv/bin/python scripts/photo.py ...`.
Boxes are x,y,w,h: values <= 1 are fractions of the image, larger values are pixels. Originals are never overwritten (OUT must differ from IN)."""
import sys, os, argparse, subprocess

def need_pil():
    try:
        from PIL import Image
        return Image
    except ImportError:
        sys.exit('Pillow missing: run  python3 scripts/photo.py setup')

def box_px(s, W, H):
    x, y, w, h = [float(v) for v in s.split(',')]
    f = lambda v, m: int(round(v * m)) if v <= 1 else int(v)
    return f(x, W), f(y, H), f(w, W), f(h, H)

def load(p):
    Image = need_pil(); im = Image.open(p); im.load(); return im

def save(im, out, q=95):
    ext = os.path.splitext(out)[1].lower()
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    if ext in ('.jpg', '.jpeg'):
        if im.mode in ('RGBA', 'LA', 'P'):
            Image = need_pil(); bg = Image.new('RGB', im.size, (255, 255, 255)); im = im.convert('RGBA'); bg.paste(im, mask=im.split()[-1]); im = bg
        im.convert('RGB').save(out, 'JPEG', quality=q, subsampling=0, optimize=True)
    elif ext == '.png':
        im.save(out, 'PNG', optimize=True)
    else:
        sys.exit('Output must be .png or .jpg')
    print('OK', out, im.size)

def guard(a):
    if os.path.abspath(a.input) == os.path.abspath(a.output): sys.exit('OUT must differ from IN: originals stay untouched')

def c_setup(a):
    v = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'workspace', 'photo-venv')
    subprocess.check_call([sys.executable, '-m', 'venv', v])
    subprocess.check_call([os.path.join(v, 'bin', 'python'), '-m', 'pip', 'install', '-q', 'pillow', 'numpy', 'opencv-python-headless', 'rembg', 'onnxruntime'])
    print('OK venv ready: workspace/photo-venv/bin/python scripts/photo.py ...')

def c_info(a):
    for p in a.files:
        try:
            im = load(p); print(p, im.format, im.size, im.mode, os.path.getsize(p) // 1024, 'KB')
        except Exception as e: print(p, 'UNREADABLE', e)

def c_convert(a):
    guard(a); save(load(a.input), a.output, a.quality)

def c_resize(a):
    Image = need_pil(); guard(a); im = load(a.input).convert('RGBA'); W, H = im.size
    if a.square:
        s = a.square; k = min(s / W, s / H); nw, nh = int(W * k), int(H * k)
        im = im.resize((nw, nh), Image.LANCZOS); bg = Image.new('RGBA', (s, s), a.bg + 'FF' if len(a.bg) == 7 else a.bg)
        bg.paste(im, ((s - nw) // 2, (s - nh) // 2), im); im = bg
    elif a.w or a.h:
        k = (a.w / W) if a.w and not a.h else (a.h / H) if a.h and not a.w else min(a.w / W, a.h / H)
        im = im.resize((max(1, int(W * k)), max(1, int(H * k))), Image.LANCZOS)
    save(im, a.output, a.quality)

def c_crop(a):
    guard(a); im = load(a.input); x, y, w, h = box_px(a.box, *im.size); save(im.crop((x, y, x + w, y + h)), a.output, a.quality)

def c_logo(a):
    Image = need_pil(); guard(a); im = load(a.input).convert('RGBA'); lg = load(a.logo).convert('RGBA'); W, H = im.size
    k = a.scale * W / lg.size[0]; lg = lg.resize((max(1, int(lg.size[0] * k)), max(1, int(lg.size[1] * k))), Image.LANCZOS)
    if a.opacity < 1: lg.putalpha(lg.split()[-1].point(lambda v: int(v * a.opacity)))
    m = int(a.margin * W)
    if ',' in a.pos:
        fx, fy = [float(v) for v in a.pos.split(',')]; x, y = int(fx * W - lg.size[0] / 2), int(fy * H - lg.size[1] / 2)
    else:
        x = {'l': m, 'r': W - lg.size[0] - m, 'c': (W - lg.size[0]) // 2}[a.pos[-1] if a.pos[-1] in 'lrc' else 'c']
        y = {'t': m, 'b': H - lg.size[1] - m, 'c': (H - lg.size[1]) // 2}[a.pos[0] if a.pos[0] in 'tbc' else 'c']
        if a.pos == 'c': x, y = (W - lg.size[0]) // 2, (H - lg.size[1]) // 2
    im.alpha_composite(lg, (x, y)); save(im, a.output, a.quality)

def c_recolor(a):
    import numpy as np
    Image = need_pil(); guard(a); im = load(a.input).convert('RGBA'); W, H = im.size
    x, y, w, h = box_px(a.box, W, H) if a.box else (0, 0, W, H)
    reg = im.crop((x, y, x + w, y + h)); alpha = reg.split()[-1]; hsv = np.array(reg.convert('RGB').convert('HSV')).astype(np.int32)
    sat_min = int(a.min_sat * 255); mask = hsv[..., 1] >= sat_min
    if a.from_hue is not None:
        d = np.abs(hsv[..., 0] - int(a.from_hue / 360 * 255)); d = np.minimum(d, 255 - d); mask &= d <= int(a.tol / 360 * 255)
    if a.to:
        t = a.to.lstrip('#'); r, g, b = int(t[0:2], 16), int(t[2:4], 16), int(t[4:6], 16)
        th = np.array(Image.new('RGB', (1, 1), (r, g, b)).convert('HSV'))[0, 0]; hsv[..., 0] = np.where(mask, th[0], hsv[..., 0])
        hsv[..., 1] = np.where(mask, np.maximum(hsv[..., 1], int(th[1] * 0.8)), hsv[..., 1])
    else:
        hsv[..., 0] = np.where(mask, (hsv[..., 0] + int(a.hue / 360 * 255)) % 256, hsv[..., 0])
    out = Image.fromarray(hsv.astype('uint8'), 'HSV').convert('RGB').convert('RGBA'); out.putalpha(alpha); im.paste(out, (x, y)); save(im, a.output, a.quality)

def c_inpaint(a):
    """Remove an object, text, logo or watermark inside --box (several boxes: repeat --box)."""
    import numpy as np
    Image = need_pil(); guard(a); im = load(a.input).convert('RGB'); W, H = im.size; mask = np.zeros((H, W), 'uint8')
    for b in a.box:
        x, y, w, h = box_px(b, W, H); mask[max(0, y):y + h, max(0, x):x + w] = 255
    try:
        import cv2
        arr = cv2.cvtColor(np.array(im), cv2.COLOR_RGB2BGR); mask = cv2.dilate(mask, np.ones((5, 5), 'uint8'))
        res = cv2.inpaint(arr, mask, a.radius, cv2.INPAINT_TELEA if a.method == 'telea' else cv2.INPAINT_NS)
        out = Image.fromarray(cv2.cvtColor(res, cv2.COLOR_BGR2RGB))
    except ImportError:
        from PIL import ImageFilter
        print('NOTE: OpenCV missing, using a blur fallback (worse). Run: python3 scripts/photo.py setup')
        blur = im.filter(ImageFilter.GaussianBlur(max(6, min(W, H) // 40))); out = im.copy(); out.paste(blur, mask=Image.fromarray(mask))
    save(out, a.output, a.quality)

def c_cutout(a):
    """Cut the product out of its background. rembg if installed, else colour key (a.color) with feathered edge."""
    import numpy as np
    Image = need_pil(); guard(a); im = load(a.input).convert('RGBA')
    try:
        from rembg import remove
        out = remove(im)
    except ImportError:
        arr = np.array(im).astype(int); t = a.color.lstrip('#'); ref = np.array([int(t[i:i + 2], 16) for i in (0, 2, 4)])
        dist = np.sqrt(((arr[..., :3] - ref) ** 2).sum(-1)); al = np.clip((dist - a.tol) / 25 * 255, 0, 255).astype('uint8')
        arr = arr.astype('uint8'); arr[..., 3] = np.minimum(arr[..., 3], al); out = Image.fromarray(arr, 'RGBA')
        print('NOTE: rembg missing, used colour key on', a.color)
    save(out, a.output if a.output.lower().endswith('.png') else a.output + '.png', a.quality)

def c_bg(a):
    """Put a cutout (PNG with alpha) on a solid colour or an image background, optional soft shadow."""
    Image = need_pil(); guard(a); fg = load(a.input).convert('RGBA'); W, H = fg.size
    if os.path.exists(a.bg): bg = load(a.bg).convert('RGBA').resize((W, H), Image.LANCZOS)
    else: bg = Image.new('RGBA', (W, H), a.bg + 'FF' if len(a.bg) == 7 else a.bg)
    if a.shadow:
        from PIL import ImageFilter
        sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); a_ch = fg.split()[-1].point(lambda v: int(v * 0.35)); sh.putalpha(a_ch)
        sh = sh.filter(ImageFilter.GaussianBlur(max(4, W // 60))); bg.alpha_composite(sh, (0, int(H * 0.015)))
    bg.alpha_composite(fg); save(bg, a.output, a.quality)

def c_mask(a):
    """Mask PNG for AI edits: the --box areas are TRANSPARENT (to be changed), everything else opaque."""
    Image = need_pil(); im = load(a.input); W, H = im.size; m = Image.new('RGBA', (W, H), (0, 0, 0, 255))
    for b in a.box:
        x, y, w, h = box_px(b, W, H); m.paste((0, 0, 0, 0), (x, y, x + w, y + h))
    save(m, a.output)

def c_sheet(a):
    """Contact sheet of many images so you can LOOK at them with the Read tool."""
    Image = need_pil(); cols = a.cols; t = a.thumb; ims = [load(p).convert('RGB') for p in a.files]; rows = (len(ims) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * t, rows * t), (255, 255, 255))
    for i, im in enumerate(ims):
        im.thumbnail((t - 6, t - 6)); sheet.paste(im, ((i % cols) * t + 3, (i // cols) * t + 3))
    save(sheet, a.output, 88)

def c_text(a):
    from PIL import ImageDraw, ImageFont
    guard(a); im = load(a.input).convert('RGBA'); W, H = im.size; d = ImageDraw.Draw(im)
    size = int(a.size * W)
    f = None
    for p in (a.font, '/System/Library/Fonts/Supplemental/Arial Bold.ttf', '/System/Library/Fonts/Helvetica.ttc', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'):
        if p and os.path.exists(p):
            f = ImageFont.truetype(p, size); break
    f = f or ImageFont.load_default()
    fx, fy = [float(v) for v in a.pos.split(',')]; d.text((int(fx * W), int(fy * H)), a.text, font=f, fill=a.color, anchor='mm')
    save(im, a.output, a.quality)

# ---------- features footer (hero image) ----------
FOOTER_ICONS = ['gear', 'diamond', 'target', 'shield', 'bolt', 'drop', 'star', 'heart', 'clock', 'leaf', 'check', 'flame', 'snow', 'wave']

def _icon(d, name, cx, cy, r, col, w, ring=True):
    """Line icons drawn with Pillow primitives (called on a 4x canvas). r = outer circle radius, w = stroke width."""
    import math
    if ring: d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=col, width=w)
    k = r * 0.52
    P = lambda pts: [(cx + x * k, cy + y * k) for x, y in pts]
    L = lambda pts, close=False: d.line(P(pts) + ([P(pts)[0]] if close else []), fill=col, width=w, joint='curve')
    if name == 'diamond':
        L([(-1, -0.35), (-0.55, -1), (0.55, -1), (1, -0.35), (0, 1)], True); L([(-1, -0.35), (1, -0.35)]); L([(-0.35, -0.35), (0, 1), (0.35, -0.35)])
    elif name == 'target':
        for q in (1.0, 0.55): d.ellipse([cx - k * q, cy - k * q, cx + k * q, cy + k * q], outline=col, width=w)
        d.ellipse([cx - w, cy - w, cx + w, cy + w], fill=col); L([(0, -1.35), (0, -0.8)]); L([(0, 0.8), (0, 1.35)]); L([(-1.35, 0), (-0.8, 0)]); L([(0.8, 0), (1.35, 0)])
    elif name == 'shield':
        L([(0, -1.1), (0.95, -0.7), (0.85, 0.35), (0, 1.15), (-0.85, 0.35), (-0.95, -0.7)], True); L([(-0.4, 0), (-0.1, 0.35), (0.45, -0.3)])
    elif name == 'bolt':
        L([(0.25, -1.1), (-0.6, 0.15), (0, 0.15), (-0.25, 1.1), (0.6, -0.2), (0, -0.2)], True)
    elif name == 'drop':
        L([(0, -1.1), (0.7, 0.1), (0.55, 0.75), (0, 1.05), (-0.55, 0.75), (-0.7, 0.1)], True)
    elif name == 'star':
        pts = []
        for i in range(10):
            a = -math.pi / 2 + i * math.pi / 5; rr = 1.15 if i % 2 == 0 else 0.5; pts.append((rr * math.cos(a), rr * math.sin(a)))
        L(pts, True)
    elif name == 'heart':
        pts = [(0, 0.95)] + [(1.05 * math.sin(t) ** 3, -(0.85 * math.cos(t) - 0.35 * math.cos(2 * t) - 0.13 * math.cos(3 * t) - 0.06 * math.cos(4 * t))) for t in [i * math.pi / 20 for i in range(-20, 21)]]
        L([(x * 0.95, y * 0.95 - 0.1) for x, y in pts[1:]], True)
    elif name == 'clock':
        d.ellipse([cx - k * 1.05, cy - k * 1.05, cx + k * 1.05, cy + k * 1.05], outline=col, width=w); L([(0, -0.6), (0, 0), (0.45, 0.3)])
    elif name == 'leaf':
        L([(-0.9, 0.9), (-0.7, -0.2), (0.1, -0.95), (0.95, -0.95), (0.9, -0.1), (0.2, 0.7), (-0.9, 0.9)]); L([(-0.9, 0.9), (0.3, -0.3)])
    elif name == 'check':
        L([(-0.8, 0.05), (-0.25, 0.65), (0.85, -0.7)])
    elif name == 'flame':
        L([(0, -1.15), (0.55, -0.3), (0.75, 0.4), (0.35, 1.0), (-0.35, 1.0), (-0.75, 0.4), (-0.45, -0.25), (-0.15, 0.1)], True)
    elif name == 'snow':
        for a in (0, 60, 120):
            ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a)); L([(-1.05 * ca, -1.05 * sa), (1.05 * ca, 1.05 * sa)])
    elif name == 'wave':
        pts = [(-1.1 + i * 0.11, 0.35 * math.sin(i * 0.9)) for i in range(21)]; L(pts); L([(x, y + 0.6) for x, y in pts])
    else:  # gear (default)
        n = 8; pts = []
        for i in range(n * 2):
            a = i * math.pi / n; rr = 1.1 if i % 2 == 0 else 0.8; pts.append((rr * math.cos(a), rr * math.sin(a)))
        L(pts, True); d.ellipse([cx - k * 0.35, cy - k * 0.35, cx + k * 0.35, cy + k * 0.35], outline=col, width=w)

def _icon_centered(d, name, cx, cy, ir, col, sw):
    """Ring of radius ir around (cx, cy) with the glyph scaled to ~62% of the radius and its bounding box exactly centred inside."""
    from PIL import Image, ImageDraw
    d.ellipse([cx - ir, cy - ir, cx + ir, cy + ir], outline=col, width=sw)
    size = int(ir * 6); c = size // 2
    def bbox_at(r):
        t = Image.new('L', (size, size), 0)
        _icon(ImageDraw.Draw(t), name, c, c, r, 255, sw, ring=False)
        return t.getbbox()
    bb = bbox_at(ir)
    if not bb: return
    half = max(bb[2] - bb[0], bb[3] - bb[1]) / 2 or 1
    r2 = ir * (0.62 * ir) / half
    bb2 = bbox_at(r2)
    dx = (bb2[0] + bb2[2]) / 2 - c; dy = (bb2[1] + bb2[3]) / 2 - c
    _icon(d, name, cx - dx, cy - dy, r2, col, sw, ring=False)

def _auto_footer_color(im):
    """A deep, calm tone taken from the photo: the dominant saturated hue darkened; neutral photos get the brand-ish deep green."""
    import colorsys
    small = im.convert('RGB').resize((48, 48)); px = list(small.getdata()); best = None; acc = {}
    for r, g, b in px:
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        if s > 0.25 and 0.15 < v < 0.95: acc.setdefault(int(h * 12), []).append((h, s, v))
    if acc:
        k = max(acc, key=lambda x: len(acc[x])); hs = acc[k]; h = sum(x[0] for x in hs) / len(hs); r, g, b = colorsys.hsv_to_rgb(h, 0.55, 0.30)
        return '#%02X%02X%02X' % (int(r * 255), int(g * 255), int(b * 255))
    return '#2F4A34'

def c_footer(a):
    """Hero image: the photo with a deep-colour footer bar that highlights the 4 main qualities (line icon + short label each)."""
    from PIL import Image, ImageDraw, ImageFont
    guard(a); im = load(a.input).convert('RGB')
    feats = [f.strip() for f in a.features.split('|') if f.strip()][:4]
    if len(feats) < 2: sys.exit('--features needs 2-4 labels separated by |')
    icons = [i.strip() for i in (a.icons or '').split(',') if i.strip()]
    icons = (icons + [FOOTER_ICONS[i % len(FOOTER_ICONS)] for i in range(len(feats))])[:len(feats)] if len(icons) < len(feats) else icons[:len(feats)]
    col = a.color if a.color and a.color != 'auto' else _auto_footer_color(im)
    S = a.size or 2048; Wc, Hc = S, int(round(S * (a.ratio or 1.0)))
    bar = int(round(Hc * a.height)); ph = Hc - bar
    # photo fills the area above the bar (cover crop, anchored by --focus x,y fractions)
    fx, fy = [float(v) for v in (a.focus or '0.5,0.5').split(',')]
    sc = max(Wc / im.width, ph / im.height); nw, nh = int(im.width * sc + 0.5), int(im.height * sc + 0.5)
    r = im.resize((nw, nh), Image.LANCZOS); ox = int((nw - Wc) * fx); oy = int((nh - ph) * fy)
    canvas = Image.new('RGB', (Wc, Hc), col); canvas.paste(r.crop((ox, oy, ox + Wc, oy + ph)), (0, 0))
    # bar
    layer = Image.new('RGBA', (Wc * 2, bar * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
    f = None
    for p in (a.font, '/System/Library/Fonts/Supplemental/Arial Bold.ttf', '/System/Library/Fonts/Helvetica.ttc', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'):
        if p and os.path.exists(p): f = p; break
    n = len(feats); cw = Wc * 2 // n; fs = int(bar * 2 * (a.text or 0.15))
    font = ImageFont.truetype(f, fs) if f else ImageFont.load_default()
    ir = int(bar * 2 * (a.icon or 0.29)); sw = max(3, int(ir * 0.07)); white = (255, 255, 255, 255)
    for i, (txt, ic) in enumerate(zip(feats, icons)):
        x0 = i * cw
        if i: d.line([(x0, bar * 2 * 0.22), (x0, bar * 2 * 0.78)], fill=(255, 255, 255, 90), width=max(2, sw // 2))
        icx = x0 + int(cw * 0.20); icy = bar
        _icon_centered(d, ic, icx, icy, ir, white, sw)
        words = txt.upper().split(); lines = []; cur = ''
        maxw = int(cw * 0.50)
        for w_ in words:
            t = (cur + ' ' + w_).strip()
            if d.textlength(t, font=font) <= maxw or not cur: cur = t
            else: lines.append(cur); cur = w_
        lines.append(cur); lines = lines[:3]
        lh = int(fs * 1.18); ty = icy - lh * len(lines) // 2; tx = x0 + int(cw * 0.20) + ir + int(cw * 0.05)
        for j, ln in enumerate(lines): d.text((tx, ty + j * lh), ln, font=font, fill=white)
    layer = layer.resize((Wc, bar), Image.LANCZOS); canvas.paste(layer, (0, ph), layer)
    save(canvas, a.output, a.quality)
    print('footer colour', col, 'icons', ','.join(icons))

P = argparse.ArgumentParser(description=__doc__); S = P.add_subparsers(dest='cmd', required=True)
def sp(name, fn, io=True):
    p = S.add_parser(name); p.set_defaults(fn=fn)
    if io: p.add_argument('input'); p.add_argument('output'); p.add_argument('--quality', type=int, default=95)
    return p
sp('setup', c_setup, False)
sp('info', c_info, False).add_argument('files', nargs='+')
sp('convert', c_convert)
p = sp('resize', c_resize); p.add_argument('--w', type=int); p.add_argument('--h', type=int); p.add_argument('--square', type=int); p.add_argument('--bg', default='#FFFFFF')
sp('crop', c_crop).add_argument('--box', required=True)
p = sp('logo', c_logo); p.add_argument('logo'); p.add_argument('--pos', default='br', help='tl tr bl br tc bc c, or fx,fy centre fractions'); p.add_argument('--scale', type=float, default=0.18); p.add_argument('--margin', type=float, default=0.03); p.add_argument('--opacity', type=float, default=1.0)
p = sp('recolor', c_recolor); p.add_argument('--box'); p.add_argument('--to', help='target colour #RRGGBB'); p.add_argument('--hue', type=float, default=0, help='hue shift in degrees'); p.add_argument('--from-hue', type=float, dest='from_hue', help='only recolour this hue (degrees)'); p.add_argument('--tol', type=float, default=30); p.add_argument('--min-sat', type=float, default=0.15, dest='min_sat')
p = sp('inpaint', c_inpaint); p.add_argument('--box', action='append', required=True); p.add_argument('--radius', type=int, default=5); p.add_argument('--method', default='telea', choices=['telea', 'ns'])
p = sp('cutout', c_cutout); p.add_argument('--color', default='#FFFFFF'); p.add_argument('--tol', type=int, default=30)
p = sp('bg', c_bg); p.add_argument('--bg', default='#FFFFFF'); p.add_argument('--shadow', action='store_true')
p = sp('text', c_text); p.add_argument('text'); p.add_argument('--pos', default='0.5,0.9'); p.add_argument('--size', type=float, default=0.06); p.add_argument('--color', default='#FFFFFF'); p.add_argument('--font')
p = sp('footer', c_footer); p.add_argument('--text', type=float, default=None, help='label size as a fraction of the bar (default 0.15)'); p.add_argument('--icon', type=float, default=None, help='icon radius as a fraction of the bar (default 0.29)'); p.add_argument('--features', required=True, help='2-4 short labels separated by |'); p.add_argument('--icons', help='comma list: ' + ','.join(FOOTER_ICONS)); p.add_argument('--color', default='#2F4A34', help='#RRGGBB (default: a deep green #2F4A34 for every product; auto = tone from the photo)'); p.add_argument('--size', type=int, default=2048, help='canvas width in px'); p.add_argument('--ratio', type=float, default=1.0, help='canvas height / width (1.0 square, 1.25 for 4:5)'); p.add_argument('--height', type=float, default=0.13, help='footer height as a fraction of the canvas'); p.add_argument('--focus', default='0.5,0.4', help='crop anchor x,y fractions'); p.add_argument('--font')
p = sp('mask', c_mask); p.add_argument('--box', action='append', required=True)
p = S.add_parser('sheet'); p.set_defaults(fn=c_sheet); p.add_argument('output'); p.add_argument('files', nargs='+'); p.add_argument('--cols', type=int, default=4); p.add_argument('--thumb', type=int, default=360)
a = P.parse_args(); a.fn(a)
