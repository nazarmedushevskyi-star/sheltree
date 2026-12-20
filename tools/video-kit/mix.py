#!/usr/bin/env python3
"""Sheltree video kit: mix voice-over + licensed music with ducking, loudness to about -14 LUFS, no SFX.

  .venv/bin/python tools/video-kit/mix.py --voice vo.wav --music "Music Library/Upbeat/track.mp3" --dur 30 --out mix.wav
      [--voice-offset 0.3] [--music-start 0] [--music-gain -16] [--duck 20] [--fade-out 1.5]

Music is ducked by --duck dB under the voice (sidechain compression), faded out at the end,
and the whole mix is normalised (loudnorm I=-14, TP=-1). Prints the measured loudness.
"""
import argparse, subprocess, json, re

ap = argparse.ArgumentParser()
ap.add_argument('--voice', required=True); ap.add_argument('--music', default='')
ap.add_argument('--dur', type=float, required=True); ap.add_argument('--out', required=True)
ap.add_argument('--voice-offset', type=float, default=0.0); ap.add_argument('--music-start', type=float, default=0.0)
ap.add_argument('--music-gain', type=float, default=-16.0); ap.add_argument('--duck', type=float, default=20.0)
ap.add_argument('--fade-out', type=float, default=1.5)
a = ap.parse_args()

ms = int(a.voice_offset * 1000)
inputs = ['-i', a.voice]
if a.music:
    inputs += ['-ss', str(a.music_start), '-i', a.music]
    ratio = max(2, min(20, 10 ** (a.duck / 20)))
    fc = (f"[0:a]aresample=48000,adelay={ms}|{ms},apad,atrim=0:{a.dur},asplit=2[v][sc];"
          f"[1:a]aresample=48000,volume={a.music_gain}dB,atrim=0:{a.dur},afade=t=out:st={max(0, a.dur - a.fade_out)}:d={a.fade_out}[m];"
          f"[m][sc]sidechaincompress=threshold=0.02:ratio={ratio:.1f}:attack=20:release=350[md];"
          f"[v][md]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1:LRA=11:print_format=json[o]")
else:
    fc = f"[0:a]aresample=48000,adelay={ms}|{ms},apad,atrim=0:{a.dur},loudnorm=I=-14:TP=-1:LRA=11:print_format=json[o]"
cmd = ['ffmpeg', '-y', '-hide_banner', *inputs, '-filter_complex', fc, '-map', '[o]', '-ar', '48000', '-ac', '2', a.out]
p = subprocess.run(cmd, capture_output=True, text=True)
if p.returncode:
    print(p.stderr[-2000:]); raise SystemExit(1)
m = re.search(r'\{[^{}]*"input_i"[^{}]*\}', p.stderr, re.S)
if m:
    j = json.loads(m.group(0)); print(f"wrote {a.out}; loudness before normalise {j['input_i']} LUFS, true peak {j['input_tp']} dBTP -> target -14 LUFS")
else:
    print('wrote', a.out)
