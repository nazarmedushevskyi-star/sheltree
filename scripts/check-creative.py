#!/usr/bin/env python3
"""Creative quality check (skill visual-quality-guard).
Usage: python3 scripts/check-creative.py video.mp4 [more.mp4] [--size 1080x1350] [--minfps 30]
Prints PASS/FAIL lines and writes <video>.check.png (contact sheet of 12 frames)."""
import json, subprocess, sys, os, re

def run(cmd): return subprocess.run(cmd, capture_output=True, text=True)

def check(path, size, minfps):
    fails = []
    p = run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,r_frame_rate,pix_fmt:format=duration', '-of', 'json', path])
    try: j = json.loads(p.stdout)
    except Exception: print('FAIL cannot read', path); return False
    v = next((s for s in j.get('streams', []) if s.get('codec_type') == 'video'), None)
    a = next((s for s in j.get('streams', []) if s.get('codec_type') == 'audio'), None)
    dur = float(j.get('format', {}).get('duration') or 0)
    if not v: print('FAIL no video stream'); return False
    w, h = int(v['width']), int(v['height'])
    n, d = (v.get('r_frame_rate') or '0/1').split('/'); fps = float(n) / float(d or 1)
    if (w, h) != size: fails.append('size %dx%d, expected %dx%d' % (w, h, size[0], size[1]))
    if fps < minfps - 0.5: fails.append('fps %.1f < %d' % (fps, minfps))
    if v.get('codec_name') != 'h264': fails.append('codec %s, expected h264' % v.get('codec_name'))
    if v.get('pix_fmt') != 'yuv420p': fails.append('pix_fmt %s, expected yuv420p' % v.get('pix_fmt'))
    if not a: fails.append('no audio track')
    if dur < 6 or dur > 60: fails.append('duration %.1fs outside 6-60 s' % dur)
    # black / frozen segments
    bd = run(['ffmpeg', '-v', 'info', '-i', path, '-vf', 'blackdetect=d=0.4:pic_th=0.98', '-an', '-f', 'null', '-'])
    blk = re.findall(r'black_start:([0-9.]+).*black_duration:([0-9.]+)', bd.stderr)
    blk = [b for b in blk if not (float(b[0]) < 0.05 and float(b[1]) < 0.6)]
    if blk: fails.append('black segments: ' + ', '.join('%ss+%ss' % b for b in blk[:4]))
    fz = run(['ffmpeg', '-v', 'info', '-i', path, '-vf', 'freezedetect=n=-55dB:d=1.2', '-an', '-f', 'null', '-'])
    frz = re.findall(r'freeze_start: ([0-9.]+)', fz.stderr)
    if frz: fails.append('frozen frames (>1.2 s) at: ' + ', '.join(frz[:4]) + ' s')
    # loudness
    if a:
        ld = run(['ffmpeg', '-v', 'info', '-i', path, '-af', 'loudnorm=print_format=json', '-vn', '-f', 'null', '-'])
        m = re.search(r'"input_i"\s*:\s*"(-?[0-9.]+)"', ld.stderr)
        if m and not (-19 <= float(m.group(1)) <= -10): fails.append('loudness %s LUFS (target about -14)' % m.group(1))
    # contact sheet
    sheet = os.path.splitext(path)[0] + '.check.png'
    run(['ffmpeg', '-y', '-v', 'error', '-i', path, '-vf', 'fps=12/%f,scale=270:-1,tile=6x2' % max(dur, 1), '-frames:v', '1', sheet])
    print(('PASS ' if not fails else 'FAIL ') + os.path.basename(path) + ' (%dx%d, %.1f fps, %.1fs)' % (w, h, fps, dur))
    for f in fails: print('   - ' + f)
    print('   contact sheet: ' + sheet + '  <- open it and look for stretched/cut-off/blurry frames')
    return not fails

if __name__ == '__main__':
    args = sys.argv[1:]; size = (1080, 1350); minfps = 30
    if '--size' in args: i = args.index('--size'); size = tuple(int(x) for x in args[i+1].split('x')); del args[i:i+2]
    if '--minfps' in args: i = args.index('--minfps'); minfps = int(args[i+1]); del args[i:i+2]
    if not args: print(__doc__); sys.exit(2)
    ok = all([check(p, size, minfps) for p in args]); sys.exit(0 if ok else 1)
