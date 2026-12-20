#!/usr/bin/env python3
"""Seamless looping GIFs from a video (ffmpeg + numpy + Pillow).
  scan VIDEO [--min 2 --max 6 --top 6]   find the best loop points (frame at start ~ frame at end, with real motion)
  make VIDEO OUT.gif --start S --dur D [--mode xfade|boomerang|plain] [--fade 0.6] [--width 720] [--fps 20] [--max-mb 20] [--crop x,y,w,h] [--clean x,y,w,h ...]
Modes: xfade = the last --fade seconds are cross-dissolved into the first ones, so the loop has no visible jump (default);
       boomerang = forward then backward; plain = cut as is (use only when scan score is very low).
--clean removes burned-in subtitles/logos/watermarks: every given box (fractions of the OUTPUT frame, e.g. 0.05,0.78,0.9,0.14 for a bottom caption band, or pixels) is inpainted in EVERY frame (OpenCV). Best for static captions over simple/blurred backgrounds; prefer --crop when the caption sits at an edge.
Size: if the GIF is over --max-mb the script lowers width, then fps, then colours until it fits (Shopify limit 20 MB; hard cap 19.5 MB). Never overwrites the source video."""
import sys, os, argparse, subprocess, tempfile, glob, shutil

def run(cmd): subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)

def frames(video, start, dur, fps, width, outdir, crop=None):
    vf = []
    if crop: vf.append('crop=%s' % ':'.join(crop.split(',')[i] for i in (2, 3, 0, 1)))
    vf += ['fps=%s' % fps, 'scale=%d:-2:flags=lanczos' % width]
    cmd = ['ffmpeg', '-v', 'error', '-y']
    if start is not None: cmd += ['-ss', str(start)]
    if dur is not None: cmd += ['-t', str(dur)]
    run(cmd + ['-i', video, '-vf', ','.join(vf), os.path.join(outdir, 'f%05d.png')])
    return sorted(glob.glob(os.path.join(outdir, 'f*.png')))

def c_scan(a):
    import numpy as np
    from PIL import Image
    d = tempfile.mkdtemp(); fps = 10
    try:
        fs = frames(a.video, None, None, fps, 160, d)
        arr = np.stack([np.asarray(Image.open(f).convert('L'), dtype=np.float32) for f in fs]); n = len(arr)
        if n < a.min * fps * 2: sys.exit('Video too short for a loop of %.1fs' % a.min)
        step = np.abs(np.diff(arr, axis=0)).mean(axis=(1, 2)); cs = np.concatenate([[0], np.cumsum(step)])  # motion between consecutive frames
        cand = []
        for L in range(int(a.min * fps), int(a.max * fps) + 1):
            idx = np.arange(0, n - L)
            jump = np.abs(arr[idx] - arr[idx + L]).mean(axis=(1, 2))                      # start frame vs end frame
            motion = (cs[idx + L] - cs[idx]) / L                                             # how lively the segment is
            for i in idx:
                if motion[i] < a.min_motion: continue                                       # static: not worth a loop
                cand.append((jump[i] / (1 + 2 * motion[i]), i / fps, L / fps, float(jump[i]), float(motion[i])))
        cand.sort(); out = []
        for sc, s, L, jump, mot in cand:
            if all(abs(s - o[0]) > a.max for o in out): out.append((s, L, jump, mot))
            if len(out) >= a.top: break
        print('Best loop points (jump = start/end frame difference 0-255, lower = more seamless; motion = how lively):')
        for s, L, jump, mot in out: print('  start %.1fs  dur %.1fs  jump %.1f  motion %.1f  %s' % (s, L, jump, mot, 'seamless as is' if jump < 4 else 'use xfade'))
        if not out: print('  no moving segment found: the video is nearly static; try a different clip or boomerang mode')
    finally: shutil.rmtree(d, ignore_errors=True)

def encode(fdir, out, fps, colors, loop=0):
    pal = os.path.join(fdir, 'pal.png')
    run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(fps), '-i', os.path.join(fdir, 'o%05d.png'), '-vf', 'palettegen=max_colors=%d:stats_mode=diff' % colors, pal])
    run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(fps), '-i', os.path.join(fdir, 'o%05d.png'), '-i', pal, '-lavfi', 'paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle', '-loop', str(loop), out])

def c_make(a):
    import numpy as np
    from PIL import Image
    if os.path.abspath(a.video) == os.path.abspath(a.out): sys.exit('OUT must differ from the source video')
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    a.max_mb = min(a.max_mb, 19.5)  # HARD CAP: Shopify allows 20 MB, we never go above 19.5 MB
    width, fps, colors = a.width, a.fps, 256
    for attempt in range(14):
        d = tempfile.mkdtemp()
        try:
            extra = a.fade if a.mode == 'xfade' else 0
            fs = frames(a.video, a.start, a.dur + extra, fps, width, d, a.crop)
            if len(fs) < 4: sys.exit('Too few frames: check --start/--dur against the video length')
            if a.clean:
                import cv2
                im0 = Image.open(fs[0]); W, H = im0.size; mask = np.zeros((H, W), 'uint8')
                for b in a.clean:
                    x, y, w, h = [float(v) for v in b.split(',')]; f = lambda v, m: int(round(v * m)) if v <= 1 else int(v)
                    mask[f(y, H):f(y, H) + f(h, H), f(x, W):f(x, W) + f(w, W)] = 255
                mask = cv2.dilate(mask, np.ones((5, 5), 'uint8'))
                for f_ in fs:
                    bgr = cv2.imread(f_); cv2.imwrite(f_, cv2.inpaint(bgr, mask, 5, cv2.INPAINT_TELEA))
            imgs = [np.asarray(Image.open(f).convert('RGB'), dtype=np.float32) for f in fs]
            if a.mode == 'xfade':
                k = max(2, int(round(a.fade * fps))); k = min(k, len(imgs) // 2); main_end = len(imgs) - k
                seq = imgs[k:main_end] + [(imgs[main_end + j] * (1 - (j + 1) / (k + 1)) + imgs[j] * ((j + 1) / (k + 1))) for j in range(k)]
            elif a.mode == 'boomerang': seq = imgs + imgs[-2:0:-1]
            else: seq = imgs
            for i, im in enumerate(seq): Image.fromarray(np.clip(im, 0, 255).astype('uint8')).save(os.path.join(d, 'o%05d.png' % (i + 1)))
            for f in fs: os.remove(f)
            encode(d, a.out, fps, colors); mb = os.path.getsize(a.out) / 1048576
            print('try %d: %dpx %dfps %dcolors %d frames -> %.1f MB' % (attempt + 1, width, fps, colors, len(seq), mb))
            if mb <= a.max_mb: print('OK', a.out, '%.1f MB, %d frames, loops forever' % (mb, len(seq))); return
            if width > 480: width = int(width * 0.85) // 2 * 2
            elif fps > 10: fps = 10  # GIF delays are whole centiseconds: 20 and 10 fps are exact
            elif colors > 128: colors = 128
            elif width > 320: width = int(width * 0.85) // 2 * 2
            else: colors = max(32, colors // 2)
        finally: shutil.rmtree(d, ignore_errors=True)
    if os.path.exists(a.out): os.remove(a.out)
    sys.exit('Could not get under %.1f MB even at 320px / 10fps / 32 colours: shorten --dur (the file was removed, nothing over the limit is left)' % a.max_mb)

P = argparse.ArgumentParser(description=__doc__); S = P.add_subparsers(dest='cmd', required=True)
p = S.add_parser('scan'); p.set_defaults(fn=c_scan); p.add_argument('video'); p.add_argument('--min', type=float, default=2); p.add_argument('--max', type=float, default=6); p.add_argument('--top', type=int, default=6); p.add_argument('--min-motion', type=float, default=0.15, dest='min_motion')
p = S.add_parser('make'); p.set_defaults(fn=c_make); p.add_argument('video'); p.add_argument('out'); p.add_argument('--start', type=float, default=0); p.add_argument('--dur', type=float, default=4); p.add_argument('--mode', default='xfade', choices=['xfade', 'boomerang', 'plain']); p.add_argument('--fade', type=float, default=0.6); p.add_argument('--width', type=int, default=720); p.add_argument('--fps', type=int, default=20); p.add_argument('--max-mb', type=float, default=19.5, dest='max_mb'); p.add_argument('--crop'); p.add_argument('--clean', action='append')
a = P.parse_args(); a.fn(a)
