#!/usr/bin/env node
// Sheltree video kit: render an HTML/JS timeline frame by frame with headless Chrome (Playwright) into an MP4.
// The page must define window.ready = true when loaded and a global renderFrame(frame) that draws frame N
// (deterministic: no Date.now(), no requestAnimationFrame timing). It can draw into a <canvas> or the DOM.
//
//   node tools/video-kit/render.mjs <creative-dir> stills 0,30,90          -> <dir>/stills/f0000.png ...
//   node tools/video-kit/render.mjs <creative-dir> video out.mp4 [--w 1080 --h 1350 --fps 30 --frames 900 --scale 2 --crf 15 --audio mix.wav]
//
// Page file: <creative-dir>/index.html (or --page other.html). Frames are captured from the first <canvas>
// if present (fast), otherwise as a viewport screenshot (DOM/CSS timelines).
// Browser: $CHROME, else the installed Google Chrome, else Playwright's bundled chromium.
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn, spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
if (args.length < 2) { console.error('usage: render.mjs <dir> stills <f,f,f> | video <out.mp4> [--w --h --fps --frames --scale --crf --audio --page]'); process.exit(2); }
const [dirArg, mode, target] = args;
const opt = (k, d) => { const i = args.indexOf('--' + k); return i > 0 ? args[i + 1] : d; };
const root = path.resolve(dirArg);
const W = +opt('w', 1080), H = +opt('h', 1350), FPS = +opt('fps', 30), SCALE = +opt('scale', 2), CRF = opt('crf', '15');
const PAGE = opt('page', 'index.html'), AUDIO = opt('audio', '');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.glb': 'model/gltf-binary', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => {
  const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!p.startsWith(root)) { r.writeHead(403); r.end(); return; }
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(p).toLowerCase()] || 'application/octet-stream' }); r.end(d); });
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const port = srv.address().port;

function chromePath() {
  if (process.env.CHROME && fs.existsSync(process.env.CHROME)) return process.env.CHROME;
  for (const c of ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'])
    if (fs.existsSync(c)) return c;
  return undefined; // Playwright's own chromium (npx playwright install chromium)
}
const browser = await chromium.launch({ executablePath: chromePath(), headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE });
page.on('console', m => console.log('[page]', m.text())); page.on('pageerror', e => console.log('[page error]', e.message));
await page.goto(`http://127.0.0.1:${port}/${PAGE}?render=1&w=${W}&h=${H}&fps=${FPS}&scale=${SCALE}`);
await page.waitForFunction(() => window.ready === true && typeof window.renderFrame === 'function', null, { timeout: 180000 });
const hasCanvas = await page.evaluate(() => !!document.querySelector('canvas'));
const grab = async f => {
  if (hasCanvas) {
    const b64 = await page.evaluate(async f => { await renderFrame(f); return document.querySelector('canvas').toDataURL('image/png').split(',')[1]; }, f);
    return Buffer.from(b64, 'base64');
  }
  await page.evaluate(async f => { await renderFrame(f); }, f);
  return page.screenshot({ type: 'png' });
};

if (mode === 'stills') {
  const out = path.join(root, 'stills'); fs.mkdirSync(out, { recursive: true });
  for (const f of String(target).split(',').map(Number)) { fs.writeFileSync(path.join(out, `f${String(f).padStart(4, '0')}.png`), await grab(f)); console.log('still', f); }
} else if (mode === 'video') {
  const frames = +opt('frames', await page.evaluate(() => window.FRAMES || 0)) || FPS * 30;
  const outFile = path.resolve(root, target);
  const ff = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-'];
  if (AUDIO) ff.push('-i', path.resolve(root, AUDIO));
  ff.push('-vf', `scale=${W}:${H}:flags=lanczos,setsar=1`, '-c:v', 'libx264', '-preset', 'slow', '-crf', CRF, '-profile:v', 'high', '-pix_fmt', 'yuv420p',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-r', String(FPS), '-movflags', '+faststart');
  if (AUDIO) ff.push('-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-shortest');
  ff.push(outFile);
  const proc = spawn(process.env.FFMPEG || 'ffmpeg', ff, { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = 0; f < frames; f++) {
    const buf = await grab(f);
    if (!proc.stdin.write(buf)) await new Promise(r => proc.stdin.once('drain', r));
    if (f % FPS === 0) console.log(`frame ${f}/${frames}  ${((Date.now() - t0) / (f + 1)).toFixed(0)} ms/frame`);
  }
  proc.stdin.end(); const code = await new Promise(r => proc.on('close', r));
  if (code !== 0) { console.error('ffmpeg failed'); process.exitCode = 1; }
  else { const p = spawnSync(process.env.FFPROBE || 'ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,sample_aspect_ratio:format=duration', '-of', 'compact', outFile], { encoding: 'utf8' }); console.log(p.stdout.trim()); console.log('wrote', outFile); }
} else { console.error('mode must be stills or video'); process.exitCode = 2; }
await browser.close(); srv.close();
