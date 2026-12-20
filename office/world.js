// Office world: zoom out = the office building on a tiny planet in space; zoom in = the office from inside (and closer).
// Wheel / + - buttons / slider zoom, drag pans when zoomed in, click the tiny building to fly in. Works on top of app.js without touching it.
(() => {
'use strict';
const cv = document.getElementById('c'), wrap = document.getElementById('wrap');
if (!cv || !wrap) return;
const W = 1160, H = 700, ZMIN = 0.27, ZMAX = 3, RW = 900, PCX = 580, PCY = 640 + RW;
const DPR = Math.max(2, Math.min(3, window.devicePixelRatio || 1));

// ---------- DOM ----------
const st = document.createElement('style');
st.textContent = `
#stage{position:relative;width:100%;aspect-ratio:1160/700;overflow:hidden;border-radius:10px;background:#04060c;box-shadow:0 8px 30px rgba(0,0,0,.45);touch-action:none;user-select:none}
#stage canvas{border-radius:0;box-shadow:none;background:transparent}
#space{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
#stage #c{position:absolute;left:0;top:0;width:100%;height:100%;transform-origin:0 0;background:#10131a;will-change:transform}
#glass{position:absolute;left:0;top:0;width:100%;height:100%;transform-origin:0 0;pointer-events:none;background:linear-gradient(125deg,rgba(190,225,255,.30) 0%,rgba(150,200,255,.08) 38%,rgba(0,0,0,0) 60%);box-shadow:0 0 0 7px #3a4358,0 0 0 11px #181d29,0 0 60px 12px rgba(120,180,255,.25)}
#zhud{position:absolute;right:10px;bottom:10px;display:flex;gap:6px;align-items:center;background:rgba(10,13,20,.72);border:1px solid #2a3142;border-radius:10px;padding:5px 8px;backdrop-filter:blur(6px)}
#zhud button{flex:none;width:28px;height:28px;padding:0;border-radius:7px;font-size:17px;line-height:1}
#zhud input{width:120px;accent-color:#5b7cff}
#zlab{position:absolute;left:12px;top:10px;color:#cfd8ee;font:600 13px system-ui,sans-serif;letter-spacing:.04em;text-shadow:0 1px 6px #000;pointer-events:none;transition:opacity .3s}
#zhint{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);color:#e6ebff;font:12px system-ui,sans-serif;background:rgba(10,13,20,.7);border:1px solid #2a3142;border-radius:10px;padding:5px 10px;pointer-events:none;transition:opacity .3s}
`;
document.head.appendChild(st);
const stage = document.createElement('div'); stage.id = 'stage';
const space = document.createElement('canvas'); space.id = 'space'; space.width = W * DPR; space.height = H * DPR;
const glass = document.createElement('div'); glass.id = 'glass';
const hud = document.createElement('div'); hud.id = 'zhud';
hud.innerHTML = '<button type="button" id="zout" title="Zoom out">−</button><input id="zsl" type="range" min="0" max="1" step="0.001"><button type="button" id="zin" title="Zoom in">+</button><button type="button" id="zhome" title="Back to the office">⌂</button>';
const lab = document.createElement('div'); lab.id = 'zlab';
const hint = document.createElement('div'); hint.id = 'zhint';
wrap.insertBefore(stage, cv); stage.appendChild(space); stage.appendChild(cv); stage.appendChild(glass); stage.appendChild(lab); stage.appendChild(hint); stage.appendChild(hud);
const sc = space.getContext('2d');

// ---------- camera ----------
let z = 0.75, tz = 1, panX = 0, panY = 0, tpx = 0, tpy = 0;
const clampZ = v => Math.max(ZMIN, Math.min(ZMAX, v));
const slOf = zz => Math.log(zz / ZMIN) / Math.log(ZMAX / ZMIN), zOf = s => ZMIN * Math.pow(ZMAX / ZMIN, s);
const slider = hud.querySelector('#zsl');
function setTarget(v) { tz = clampZ(v); if (tz <= 1) { tpx = 0; tpy = 0; } }
slider.addEventListener('input', () => setTarget(zOf(+slider.value)));
hud.querySelector('#zin').onclick = () => setTarget(tz * 1.35);
hud.querySelector('#zout').onclick = () => setTarget(tz / 1.35);
hud.querySelector('#zhome').onclick = () => { setTarget(1); tpx = 0; tpy = 0; };
stage.addEventListener('wheel', e => { e.preventDefault(); setTarget(tz * Math.exp(-e.deltaY * 0.0016)); }, { passive: false });
let drag = null, moved = false;
stage.addEventListener('mousedown', e => { if (e.target.closest('#zhud')) return; drag = { x: e.clientX, y: e.clientY, px: tpx, py: tpy }; moved = false; });
window.addEventListener('mousemove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (Math.abs(dx) + Math.abs(dy) > 5) moved = true;
  if (moved && tz > 1.02) { const k = stage.clientWidth / W; tpx = drag.px - dx / (k * z); tpy = drag.py - dy / (k * z); }
});
window.addEventListener('mouseup', () => { drag = null; });
// swallow the click that ends a drag, and use a click on the tiny building as "fly in"
stage.addEventListener('click', e => {
  if (e.target.closest('#zhud')) return;
  if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; return; }
  if (tz < 0.6) { e.stopPropagation(); e.preventDefault(); setTarget(1); }
}, true);
window.addEventListener('keydown', e => {
  if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || '')) || e.ctrlKey || e.metaKey) return;
  if (e.key === '+' || e.key === '=') setTarget(tz * 1.35); else if (e.key === '-') setTarget(tz / 1.35); else if (e.key === '0') { setTarget(1); tpx = 0; tpy = 0; }
});

// ---------- planet scene ----------
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let q = s; q = Math.imul(q ^ (q >>> 15), q | 1); q ^= q + Math.imul(q ^ (q >>> 7), q | 61); return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }; }
const R = rng(20261124);
const stars = Array.from({ length: 520 }, () => ({ x: R() * 5200 - 2000, y: R() * 3800 - 1200, r: R() * 1.7 + 0.4, p: R() * 6.28, s: 0.6 + R() * 2 }));
const props = [];
for (let i = 0; i < 70; i++) props.push({ k: R() < 0.72 ? 'tree' : R() < 0.5 ? 'pine' : 'bush', a: R() * 6.2832, s: 0.7 + R() * 0.9, t: R() });
[['house', 0.55], ['house', 1.05], ['house', 2.4], ['house', 3.9], ['mill', 5.35], ['rock', 1.6], ['rock', 4.4], ['peak', 3.1], ['peak', 3.35], ['peak', 3.6], ['rocket', 5.95], ['lamp', 0.25], ['lamp', 6.0]].forEach(([k, a]) => props.push({ k, a, s: 1, t: R() }));
const clouds = Array.from({ length: 14 }, () => ({ a: R() * 6.2832, h: 90 + R() * 150, w: 90 + R() * 130, v: (R() * 0.4 + 0.2) * 0.018 * (R() < 0.5 ? -1 : 1) }));
const blobs = Array.from({ length: 16 }, () => ({ a: R() * 6.2832, d: R() * 0.8, w: 120 + R() * 220, c: R() < 0.5 ? 'rgba(18,86,60,.55)' : 'rgba(90,150,70,.35)' }));

function polar(a, rr) { return [PCX + Math.sin(a) * rr, PCY - Math.cos(a) * rr]; }
function drawProp(c, p, rot) {
  const a = p.a + rot, [x, y] = polar(a, RW - 2), s = p.s;
  c.save(); c.translate(x, y); c.rotate(a);
  if (p.k === 'tree') { c.fillStyle = '#5a3d22'; c.fillRect(-3 * s, -16 * s, 6 * s, 18 * s); c.fillStyle = p.t < 0.5 ? '#2fae63' : '#3fc36f'; c.beginPath(); c.arc(0, -30 * s, 17 * s, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.arc(-5 * s, -35 * s, 7 * s, 0, 7); c.fill(); }
  else if (p.k === 'pine') { c.fillStyle = '#4a321c'; c.fillRect(-2.5 * s, -10 * s, 5 * s, 12 * s); [[-12, 22], [-26, 17], [-39, 11]].forEach(([yy, ww], i) => { c.fillStyle = i % 2 ? '#1f8f55' : '#27a862'; c.beginPath(); c.moveTo(-ww * s, yy * s); c.lineTo(0, (yy - 24) * s); c.lineTo(ww * s, yy * s); c.fill(); }); }
  else if (p.k === 'bush') { c.fillStyle = '#2a9f5c'; c.beginPath(); c.arc(-7 * s, -6 * s, 8 * s, 0, 7); c.arc(5 * s, -7 * s, 10 * s, 0, 7); c.fill(); }
  else if (p.k === 'house') { c.fillStyle = '#f2e6cf'; c.fillRect(-24, -34, 48, 36); c.fillStyle = '#d6573f'; c.beginPath(); c.moveTo(-30, -34); c.lineTo(0, -62); c.lineTo(30, -34); c.fill(); c.fillStyle = '#7ad0ff'; c.fillRect(-16, -26, 11, 11); c.fillStyle = '#f5c945'; c.fillRect(6, -26, 11, 11); c.fillStyle = '#6b4a2b'; c.fillRect(-4, -14, 9, 16); }
  else if (p.k === 'mill') { c.fillStyle = '#e9e4da'; c.beginPath(); c.moveTo(-14, 2); c.lineTo(-8, -64); c.lineTo(8, -64); c.lineTo(14, 2); c.fill(); c.save(); c.translate(0, -64); c.rotate(performance.now() / 1800); c.fillStyle = '#c9c2b4'; for (let i = 0; i < 4; i++) { c.rotate(1.5708); c.fillRect(-3, -2, 6, 46); } c.restore(); }
  else if (p.k === 'rock') { c.fillStyle = '#7d8795'; c.beginPath(); c.moveTo(-26, 2); c.lineTo(-14, -22); c.lineTo(8, -26); c.lineTo(28, 2); c.fill(); c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.moveTo(-14, -22); c.lineTo(8, -26); c.lineTo(2, -4); c.fill(); }
  else if (p.k === 'peak') { c.fillStyle = '#6b7a93'; c.beginPath(); c.moveTo(-70, 4); c.lineTo(-6, -118); c.lineTo(60, 4); c.fill(); c.fillStyle = '#f2f6ff'; c.beginPath(); c.moveTo(-6, -118); c.lineTo(-30, -70); c.lineTo(-14, -78); c.lineTo(-4, -64); c.lineTo(10, -78); c.lineTo(20, -72); c.fill(); }
  else if (p.k === 'rocket') { c.fillStyle = '#eef1f7'; c.beginPath(); c.moveTo(0, -96); c.quadraticCurveTo(18, -66, 14, -22); c.lineTo(-14, -22); c.quadraticCurveTo(-18, -66, 0, -96); c.fill(); c.fillStyle = '#e5483f'; c.beginPath(); c.moveTo(0, -96); c.quadraticCurveTo(10, -84, 12, -74); c.lineTo(-12, -74); c.quadraticCurveTo(-10, -84, 0, -96); c.fill(); c.fillStyle = '#4fb6ff'; c.beginPath(); c.arc(0, -52, 6, 0, 7); c.fill(); c.fillStyle = '#e5483f'; c.beginPath(); c.moveTo(-14, -22); c.lineTo(-26, 0); c.lineTo(-14, -8); c.fill(); c.beginPath(); c.moveTo(14, -22); c.lineTo(26, 0); c.lineTo(14, -8); c.fill(); }
  else if (p.k === 'lamp') { c.fillStyle = '#3b4252'; c.fillRect(-1.5, -40, 3, 42); c.fillStyle = '#ffe9a6'; c.beginPath(); c.arc(0, -42, 5, 0, 7); c.fill(); c.fillStyle = 'rgba(255,233,166,.18)'; c.beginPath(); c.arc(0, -42, 16, 0, 7); c.fill(); }
  c.restore();
}
function drawSpace(now) {
  const t = now / 1000, rot = t * 0.012;
  sc.setTransform(DPR, 0, 0, DPR, 0, 0);
  const cx = camX, cy = camY;
  // sky
  const g = sc.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#02030a'); g.addColorStop(1, '#0a1230'); sc.fillStyle = g; sc.fillRect(0, 0, W, H);
  sc.save(); sc.translate(W / 2, H / 2); sc.scale(z, z); sc.translate(-cx, -cy);
  // stars (twinkle)
  stars.forEach(s => { const a = 0.45 + 0.55 * Math.sin(t * s.s + s.p); sc.fillStyle = 'rgba(255,255,255,' + (a * 0.9).toFixed(2) + ')'; sc.fillRect(s.x, s.y, s.r / Math.max(z, 0.5) * 1.2, s.r / Math.max(z, 0.5) * 1.2); });
  // far glow behind the planet
  let rg = sc.createRadialGradient(PCX, PCY, RW * 0.9, PCX, PCY, RW * 1.7); rg.addColorStop(0, 'rgba(90,170,255,.30)'); rg.addColorStop(1, 'rgba(90,170,255,0)'); sc.fillStyle = rg; sc.beginPath(); sc.arc(PCX, PCY, RW * 1.7, 0, 7); sc.fill();
  // moon
  const ma = t * 0.05 + 1.0, mx = PCX + Math.cos(ma) * 1500, my = PCY - Math.abs(Math.sin(ma)) * 1250 - 200;
  sc.fillStyle = '#c9ced9'; sc.beginPath(); sc.arc(mx, my, 70, 0, 7); sc.fill(); sc.fillStyle = 'rgba(0,0,0,.14)'; [[-20, -12, 16], [18, 14, 11], [10, -26, 8]].forEach(([dx, dy, rr]) => { sc.beginPath(); sc.arc(mx + dx, my + dy, rr, 0, 7); sc.fill(); });
  // planet body
  sc.save(); sc.beginPath(); sc.arc(PCX, PCY, RW, 0, 7); sc.clip();
  const pg = sc.createRadialGradient(PCX - 260, PCY - RW * 0.55, RW * 0.2, PCX, PCY, RW); pg.addColorStop(0, '#4cc27c'); pg.addColorStop(0.55, '#2b9a62'); pg.addColorStop(1, '#0f4a38'); sc.fillStyle = pg; sc.fillRect(PCX - RW, PCY - RW, RW * 2, RW * 2);
  blobs.forEach(b => { const [bx, by] = polar(b.a + rot, RW * (0.45 + b.d * 0.5)); sc.fillStyle = b.c; sc.beginPath(); sc.ellipse(bx, by, b.w, b.w * 0.55, b.a + rot, 0, 7); sc.fill(); });
  // night shade on the lower right
  const sh = sc.createRadialGradient(PCX + 380, PCY - 200, RW * 0.5, PCX + 380, PCY - 200, RW * 1.5); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,10,30,.55)'); sc.fillStyle = sh; sc.fillRect(PCX - RW, PCY - RW, RW * 2, RW * 2);
  sc.restore();
  // atmosphere rim
  sc.lineWidth = 14; sc.strokeStyle = 'rgba(150,215,255,.35)'; sc.beginPath(); sc.arc(PCX, PCY, RW + 5, 0, 7); sc.stroke();
  sc.lineWidth = 34; sc.strokeStyle = 'rgba(120,190,255,.10)'; sc.beginPath(); sc.arc(PCX, PCY, RW + 20, 0, 7); sc.stroke();
  // props on the surface (only the visible half)
  props.forEach(p => { const a = ((p.a + rot) % 6.2832 + 6.2832) % 6.2832; if (a > 1.9 && a < 4.4) return; drawProp(sc, p, rot); });
  // pedestal under the office
  const pd = sc.createLinearGradient(0, 700, 0, 800); pd.addColorStop(0, '#5a6477'); pd.addColorStop(1, '#2c3342');
  sc.fillStyle = pd; sc.beginPath(); sc.moveTo(-14, 700); sc.lineTo(W + 14, 700); sc.lineTo(W - 90, 800); sc.lineTo(90, 800); sc.fill();
  sc.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 1; i < 8; i++) sc.fillRect(i * (W / 8) - 2, 700, 3, 100);
  sc.fillStyle = '#242a38'; sc.fillRect(-18, 692, W + 36, 12);
  // sign, flag and antenna on the roof line
  sc.fillStyle = '#20263a'; sc.fillRect(380, -78, 400, 70); sc.fillStyle = '#0d1018'; sc.fillRect(388, -70, 384, 54);
  sc.fillStyle = '#ffe14d'; sc.font = '700 38px system-ui,sans-serif'; sc.textAlign = 'center'; sc.fillText('SHELTREE HQ', 580, -30); sc.textAlign = 'start';
  sc.fillStyle = '#3a4358'; sc.fillRect(430, -8, 10, 8); sc.fillRect(720, -8, 10, 8);
  sc.fillStyle = '#9aa3b2'; sc.fillRect(1090, -160, 5, 160); sc.fillStyle = (Math.floor(t * 1.5) % 2) ? '#ff4d4d' : '#6a1d1d'; sc.beginPath(); sc.arc(1092, -164, 9, 0, 7); sc.fill();
  sc.fillStyle = '#9aa3b2'; sc.fillRect(90, -120, 4, 120); const wv = Math.sin(t * 3) * 6; sc.fillStyle = '#e5483f'; sc.beginPath(); sc.moveTo(94, -120); sc.quadraticCurveTo(130, -126 + wv, 160, -112); sc.quadraticCurveTo(130, -100 - wv, 94, -92); sc.fill();
  // clouds
  clouds.forEach(cl => { cl.a += cl.v * 0.016; const [qx, qy] = polar(cl.a, RW + cl.h); sc.save(); sc.translate(qx, qy); sc.rotate(cl.a); sc.fillStyle = 'rgba(255,255,255,.30)'; sc.beginPath(); sc.ellipse(0, 0, cl.w * 0.8, cl.w * 0.09, 0, 0, 7); sc.ellipse(-cl.w * 0.25, -cl.w * 0.1, cl.w * 0.4, cl.w * 0.13, 0, 0, 7); sc.ellipse(cl.w * 0.25, -cl.w * 0.08, cl.w * 0.35, cl.w * 0.12, 0, 0, 7); sc.fill(); sc.restore(); });
  // satellite
  const sa = t * 0.11, [sx, sy] = polar(sa, RW + 420); sc.save(); sc.translate(sx, sy); sc.rotate(sa); sc.fillStyle = '#cfd5e2'; sc.fillRect(-9, -6, 18, 12); sc.fillStyle = '#3d7bff'; sc.fillRect(-34, -4, 22, 8); sc.fillRect(12, -4, 22, 8); sc.fillStyle = (Math.floor(t * 2) % 2) ? '#ff4d4d' : '#552020'; sc.beginPath(); sc.arc(0, -9, 2.5, 0, 7); sc.fill(); sc.restore();
  sc.restore();
}

// ---------- loop ----------
let camX = 580, camY = 350, last = performance.now(), prevSig = '';
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  z += (tz - z) * Math.min(1, dt * 7);
  if (Math.abs(tz - z) < 0.0004) z = tz;
  panX += (tpx - panX) * Math.min(1, dt * 9); panY += (tpy - panY) * Math.min(1, dt * 9);
  const lim = zz => ({ x: Math.max(0, W / 2 * (1 - 1 / zz)), y: Math.max(0, H / 2 * (1 - 1 / zz)) });
  const l = lim(z); const ux = Math.max(-l.x, Math.min(l.x, panX)), uy = Math.max(-l.y, Math.min(l.y, panY));
  if (tz > 1 && (ux !== panX || uy !== panY)) { tpx = Math.max(-l.x, Math.min(l.x, tpx)); tpy = Math.max(-l.y, Math.min(l.y, tpy)); }
  const f = z >= 1 ? 0 : Math.min(1, Math.log(1 / z) / Math.log(1 / ZMIN));
  camX = 580 + (z >= 1 ? ux : 0); camY = 350 + (1190 - 350) * f * f + (z >= 1 ? uy : 0);
  const k = stage.clientWidth / W;
  const tx = (W / 2 - camX * z) * k, ty = (H / 2 - camY * z) * k;
  const tr = 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px) scale(' + z.toFixed(4) + ')';
  // #c fills the stage (100% x 100%), so scale it by z only; the glass frame the same
  cv.style.transform = tr; glass.style.transform = tr;
  const gl = z >= 0.95 ? 0 : Math.min(1, (0.95 - z) / 0.35);
  glass.style.opacity = gl.toFixed(2); glass.style.display = gl > 0.01 ? 'block' : 'none';
  drawSpace(now);
  const mode = z < 0.5 ? 'planet' : z < 0.95 ? 'out' : z < 1.25 ? 'office' : 'inside';
  const text = { planet: '🪐 Sheltree HQ', out: '🏢 Sheltree HQ', office: '', inside: '' }[mode];
  if (lab.textContent !== text) lab.textContent = text;
  const h = mode === 'planet' ? 'Click the building to fly in' : mode === 'inside' ? 'Drag to look around · wheel to zoom · 0 resets' : '';
  if (hint.textContent !== h) hint.textContent = h; hint.style.opacity = h ? 1 : 0;
  const s = slOf(z); if (document.activeElement !== slider) slider.value = s.toFixed(3);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();
