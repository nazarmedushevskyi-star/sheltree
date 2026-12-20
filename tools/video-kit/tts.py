#!/usr/bin/env python3
"""Sheltree video kit: free neural voice-over with edge-tts (no API key) + word timings for captions.

  .venv/bin/python tools/video-kit/tts.py voices [en-US]                      list voices
  .venv/bin/python tools/video-kit/tts.py samples "<one line>" <out_dir>      3-4 US voices to choose from
  .venv/bin/python tools/video-kit/tts.py say script.txt out.wav [--voice en-US-AndrewNeural --rate +0% --pitch +0Hz]
      -> out.wav (48 kHz mono) and out.words.json  [{"w": "word", "t": start_s, "d": dur_s}, ...]
"""
import asyncio, json, subprocess, sys, os, tempfile

DEFAULT_SAMPLES = ['en-US-AndrewNeural', 'en-US-AvaNeural', 'en-US-BrianNeural', 'en-US-EmmaNeural']

def need():
    try:
        import edge_tts  # noqa
        return edge_tts
    except ImportError:
        sys.exit('edge-tts is missing: run `npm run setup` (or .venv/bin/pip install edge-tts)')

async def synth(text, voice, rate, pitch, mp3_path):
    edge_tts = need()
    com = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary='WordBoundary')
    words = []
    with open(mp3_path, 'wb') as f:
        async for ch in com.stream():
            if ch['type'] == 'audio':
                f.write(ch['data'])
            elif ch['type'] == 'WordBoundary':
                words.append({'w': ch['text'], 't': round(ch['offset'] / 1e7, 3), 'd': round(ch['duration'] / 1e7, 3)})
    return words

def to_wav(mp3, wav):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', mp3, '-ar', '48000', '-ac', '1', wav], check=True)

def flag(name, default):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default

def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    cmd = sys.argv[1]
    if cmd == 'voices':
        edge_tts = need()
        loc = sys.argv[2] if len(sys.argv) > 2 else 'en-US'
        for v in asyncio.run(edge_tts.list_voices()):
            if v['Locale'].startswith(loc):
                print(v['ShortName'], v['Gender'], ','.join(v.get('VoiceTag', {}).get('VoicePersonalities', [])))
    elif cmd == 'samples':
        text, out = sys.argv[2], sys.argv[3]
        os.makedirs(out, exist_ok=True)
        for v in DEFAULT_SAMPLES:
            mp3 = os.path.join(out, v + '.mp3')
            asyncio.run(synth(text, v, '+0%', '+0Hz', mp3))
            print('sample', mp3)
    elif cmd == 'say':
        script, wav = sys.argv[2], sys.argv[3]
        text = open(script, encoding='utf-8').read().strip()
        voice = flag('--voice', 'en-US-AndrewNeural')
        with tempfile.TemporaryDirectory() as td:
            mp3 = os.path.join(td, 'vo.mp3')
            words = asyncio.run(synth(text, voice, flag('--rate', '+0%'), flag('--pitch', '+0Hz'), mp3))
            to_wav(mp3, wav)
        js = os.path.splitext(wav)[0] + '.words.json'
        json.dump({'voice': voice, 'words': words}, open(js, 'w'), indent=0)
        end = words[-1]['t'] + words[-1]['d'] if words else 0
        print(f'wrote {wav} and {js}: {len(words)} words, speech ends at {end:.2f}s')
    else:
        sys.exit(__doc__)

if __name__ == '__main__':
    main()
