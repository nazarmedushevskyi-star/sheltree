#!/usr/bin/env python3
"""Contact sheet of a video to LOOK at it: .venv/bin/python tools/video-kit/sheet.py video.mp4 out.jpg [--every 1.0] [--cols 6] [--width 270]"""
import argparse, subprocess
ap = argparse.ArgumentParser(); ap.add_argument('video'); ap.add_argument('out')
ap.add_argument('--every', type=float, default=1.0); ap.add_argument('--cols', type=int, default=6); ap.add_argument('--width', type=int, default=270)
a = ap.parse_args()
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', a.video], capture_output=True, text=True).stdout.strip() or 30)
n = max(1, int(dur / a.every)); rows = (n + a.cols - 1) // a.cols
vf = f"fps=1/{a.every},scale={a.width}:-1,drawtext=text='%{{pts\\:hms}}':x=6:y=6:fontsize=16:fontcolor=white:box=1:boxcolor=black@0.6,tile={a.cols}x{rows}:padding=4:color=white"
p = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', a.video, '-vf', vf, '-frames:v', '1', '-q:v', '3', a.out])
if p.returncode:  # drawtext may be missing (no freetype): retry without timestamps
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', a.video, '-vf', f"fps=1/{a.every},scale={a.width}:-1,tile={a.cols}x{rows}:padding=4:color=white", '-frames:v', '1', '-q:v', '3', a.out], check=True)
print('wrote', a.out, f'({n} frames, every {a.every}s)')
