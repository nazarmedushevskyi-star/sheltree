// usage: node render.mjs stills 0,120,300  |  node render.mjs video out.mp4 [start end]
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
import ffmpeg from 'ffmpeg-static';
const root = path.dirname(new URL(import.meta.url).pathname);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
await new Promise(r => srv.listen(8765, r));
const [mode, arg, a0, a1] = process.argv.slice(2);
const samples = +(process.env.SAMPLES || 4);
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('console', m => console.log('[page]', m.text())); page.on('pageerror', e => console.log('[err]', e.message));
await page.goto(`http://localhost:8765/${process.env.PAGE || 'index.html'}?render=1&samples=${samples}&scale=${process.env.SCALE || 1}&lang=${process.env.LANG2 || 'uk'}`);
await page.waitForFunction(() => window.ready === true, null, { timeout: 120000 });
const grab = async f => { const b64 = await page.evaluate(f => { renderFrame(f); return document.querySelector('canvas').toDataURL('image/png').split(',')[1]; }, f); return Buffer.from(b64, 'base64'); };
if (mode === 'stills') {
  fs.mkdirSync(path.join(root, process.env.SD || 'stills'), { recursive: true });
  for (const f of arg.split(',').map(Number)) { const t = Date.now(); fs.writeFileSync(path.join(root, process.env.SD || 'stills', `f${String(f).padStart(4, '0')}.png`), await grab(f)); console.log('frame', f, Date.now() - t, 'ms'); }
} else {
  const start = +(a0 || 0), end = +(a1 || process.env.FRAMES || 1200);
  const ff = spawn(ffmpeg, ['-y', '-f', 'image2pipe', '-framerate', '60', '-c:v', 'png', '-i', '-', ...(process.env.LOSSLESS ? ['-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '0', '-pix_fmt', 'yuv444p'] : ['-c:v', 'libx264', '-preset', 'slow', '-crf', process.env.CRF || '16', '-pix_fmt', 'yuv420p']), '-r', '60', path.join(root, arg)], { stdio: ['pipe', 'ignore', 'inherit'] });
  const t0 = Date.now();
  for (let f = start; f < end; f++) { const buf = await grab(f); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (f % 60 === 0) console.log('frame', f, ((Date.now() - t0) / (f - start + 1)).toFixed(0), 'ms/frame'); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
}
await browser.close(); srv.close();
