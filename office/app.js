(() => {
'use strict';
const W = 1160, H = 700, S = 1.4, OX = 440, OY = 112, ZF = 0.84;
const DPR = Math.min(2, window.devicePixelRatio || 1);
const cv = document.getElementById('c');
cv.width = W * DPR; cv.height = H * DPR;
const ctx = cv.getContext('2d');
const bg = document.createElement('canvas');
bg.width = W * DPR; bg.height = H * DPR;
const bgc = bg.getContext('2d');

// ---------- projection and primitives ----------
function P(x, y, z) { z = z || 0; return [OX + (x - y) * 0.5 * S, OY + (x + y) * 0.25 * S - z * ZF]; }
function poly(c, pts, fill, stroke) {
  c.beginPath();
  pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1; c.stroke(); }
}
function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function shade(h, f) {
  const [r, g, b] = hex(h);
  const k = v => Math.max(0, Math.min(255, Math.round(f < 1 ? v * f : v + (255 - v) * (f - 1))));
  return 'rgb(' + k(r) + ',' + k(g) + ',' + k(b) + ')';
}
function noise(i, j) { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }
function rr(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function box(c, x, y, w, d, h, col, z0) {
  z0 = z0 || 0; const z1 = z0 + h;
  poly(c, [P(x + w, y, z0), P(x + w, y + d, z0), P(x + w, y + d, z1), P(x + w, y, z1)], shade(col, 0.7), 'rgba(0,0,0,.2)');
  poly(c, [P(x, y + d, z0), P(x + w, y + d, z0), P(x + w, y + d, z1), P(x, y + d, z1)], shade(col, 0.92), 'rgba(0,0,0,.2)');
  poly(c, [P(x, y, z1), P(x + w, y, z1), P(x + w, y + d, z1), P(x, y + d, z1)], shade(col, 1.16), 'rgba(255,255,255,.14)');
}
function faceY(c, x, y, w, z0, z1, fill, stroke) { poly(c, [P(x, y, z0), P(x + w, y, z0), P(x + w, y, z1), P(x, y, z1)], fill, stroke); }
function faceX(c, x, y, d, z0, z1, fill, stroke) { poly(c, [P(x, y, z0), P(x, y + d, z0), P(x, y + d, z1), P(x, y, z1)], fill, stroke); }
function disc(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); }

// ---------- floor plan ----------
const ROOMS = [
  { id: 'office',  x: 0,   y: 0,   w: 600, h: 560, name: 'OFFICE' },
  { id: 'kitchen', x: 600, y: 0,   w: 360, h: 230, name: 'KITCHEN' },
  { id: 'lounge',  x: 600, y: 230, w: 360, h: 330, name: 'LOUNGE' },
];
const DOORS = { kitchen: 115, lounge: 395 };
const SPOTS = {
  kitchen: [[700, 70], [868, 68], [760, 76], [800, 205], [690, 195], [905, 205]],
  lounge:  [[715, 285], [830, 285], [885, 322], [770, 372], [660, 440], [900, 440]],
};
const COOK = { x: 800, y: 58 };
const SAFE = { x: 496, y: 492, w: 58, d: 46, h: 62 };
let vault = { state: 'none', count: null };
function drawSafe(c, t) {
  const x = SAFE.x, y = SAFE.y, w = SAFE.w, d = SAFE.d, h = SAFE.h, fy = y + d;
  box(c, x, y, w, d, h, '#59606d');
  faceY(c, x + 6, fy, w - 12, 8, h - 8, '#7d8696', 'rgba(0,0,0,.35)');
  faceY(c, x + 10, fy, w - 20, 12, h - 12, '#6b7384', 'rgba(0,0,0,.25)');
  const hp = P(x + w * 0.42, fy, h * 0.5);
  c.strokeStyle = '#d7dbe3'; c.lineWidth = 2.2; c.beginPath(); c.arc(hp[0], hp[1], 7, 0, 6.283); c.stroke();
  for (let i = 0; i < 3; i++) { const q = Math.PI * 2 / 3 * i + 0.5; c.beginPath(); c.moveTo(hp[0], hp[1]); c.lineTo(hp[0] + Math.cos(q) * 10, hp[1] + Math.sin(q) * 10); c.stroke(); }
  const kp = P(x + w * 0.8, fy, h * 0.62);
  c.fillStyle = '#1b1f27'; c.fillRect(kp[0] - 5, kp[1] - 7, 10, 14);
  const on = vault.state === 'open', col = on ? '#3ddc84' : vault.state === 'locked' ? '#e5483f' : '#f5b642';
  disc(c, kp[0], kp[1] - 3, 2.4 + (on ? 0 : 0.6 * Math.sin(t / 300)), col);
  disc(c, kp[0], kp[1] + 3, 1.4, '#555c68');
  const lp = P(x + w / 2, fy, h + 10);
  c.font = '600 10px system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = 'rgba(15,18,25,.8)'; rr(c, lp[0] - 22, lp[1] - 10, 44, 14, 6); c.fill();
  c.fillStyle = '#e6ebff'; c.fillText('SAFE', lp[0], lp[1]);
}
function hitSafe(mx, my) {
  const xs = [], ys = [];
  [[SAFE.x, SAFE.y], [SAFE.x + SAFE.w, SAFE.y], [SAFE.x, SAFE.y + SAFE.d], [SAFE.x + SAFE.w, SAFE.y + SAFE.d]].forEach(p => [0, SAFE.h + 14].forEach(z => { const q = P(p[0], p[1], z); xs.push(q[0]); ys.push(q[1]); }));
  return mx >= Math.min.apply(null, xs) && mx <= Math.max.apply(null, xs) && my >= Math.min.apply(null, ys) && my <= Math.max.apply(null, ys);
}
const ROOM_RU = { office: 'in the office', kitchen: 'in the kitchen', lounge: 'in the lounge' };
const STATUS_RU = { working: 'working', idle: 'resting', waiting: 'waiting' };
const STATUS_COLOR = { working: '#3ddc84', idle: '#9aa3b2', waiting: '#f5b642' };
const PALETTE = ['#e5483f', '#f2a900', '#2f9bff', '#2fbf71', '#a066e8', '#17b8b8', '#ff7a45', '#c9d23c'];
const HAIR = ['#2b1d12', '#6b4423', '#151515', '#8a6a1f', '#5a2a22', '#3a2a1a'];
const MINDIST = 40;

function roomOf(x, y) { if (x < 598) return 'office'; if (y < 230) return 'kitchen'; return 'lounge'; }
function route(from, to, tx, ty, lane, ay, ax) {
  lane = lane || 0; const p = [];
  if (from !== to) {
    if (from !== 'office') {
      const y = DOORS[from] + lane;
      if (ax != null && ax > 668) p.push({ x: 650, y, gate: from, act: 'take' }, { x: 622, y }); else p.push({ x: 622, y, gate: from, act: 'take' });
      p.push({ x: 572, y, gate: from, act: 'free' });
    }
    if (to !== 'office') {
      const fromY = from !== 'office' ? DOORS[from] : (ay == null ? DOORS[to] + 100 : ay), sg = fromY >= DOORS[to] ? 1 : -1, y = DOORS[to] + lane;
      if (from !== 'office' || Math.abs(fromY - DOORS[to]) >= 56) p.push({ x: 572, y: DOORS[to] + sg * 48, gate: to, act: 'take' }, { x: 572, y }); else p.push({ x: 572, y, gate: to, act: 'take' });
      p.push({ x: 622, y, gate: to, act: 'free' });
    }
  }
  p.push({ x: tx, y: ty });
  return p;
}

// ---------- pool table ----------
const PLAY = [[770, 515], [920, 515], [845, 468]];
const POOL_C = { x: 845, y: 520 };
const POOL = { x0: 800, y0: 500, x1: 890, y1: 540, r: 2.7, balls: [], st: 'idle', t0: 0, turn: 0, ang: 0, power: 150, shooter: null, cueOut: 0, rackAt: 0, sunk: 0, players: 0,
  pockets: [[800, 500, 6.4], [890, 500, 6.4], [800, 540, 6.4], [890, 540, 6.4], [845, 499, 5.4], [845, 541, 5.4]] };
function poolRack() {
  const cols = ['#e5483f', '#f2d21a', '#2f9bff', '#22a06b', '#a066e8', '#ff7a45'];
  POOL.balls = [{ x: 822, y: 520, vx: 0, vy: 0, c: '#ffffff', cue: true }];
  let n = 0;
  for (let i = 0; i < 3; i++) for (let j = 0; j <= i; j++) POOL.balls.push({ x: 858 + i * 4.8, y: 520 + (j - i / 2) * 5.7, vx: 0, vy: 0, c: cols[n++ % cols.length] });
  POOL.st = 'idle'; POOL.rackAt = 0;
}
poolRack();
function isPlaying(a) {
  if (!a.placed || a.path.length || a.waiting) return false;
  if (!(a.mode === 'play' || (a.mode === 'ov' && a.ov && a.ov.play))) return false;
  return Math.hypot(a.x - POOL_C.x, a.y - POOL_C.y) < 120;
}
function poolUpdate(dt, now) {
  const Q = POOL, R = Q.r, steps = 4, h = dt / steps;
  let moving = false;
  for (let s = 0; s < steps; s++) {
    for (const b of Q.balls) {
      if (!b.vx && !b.vy) continue;
      b.x += b.vx * h; b.y += b.vy * h;
      const sp = Math.hypot(b.vx, b.vy), nsp = Math.max(0, sp - (sp * 0.55 + 14) * h);
      if (nsp < 2.5) { b.vx = 0; b.vy = 0; } else { b.vx *= nsp / sp; b.vy *= nsp / sp; }
      if (b.x < Q.x0 + R) { b.x = Q.x0 + R; b.vx = Math.abs(b.vx) * 0.86; }
      if (b.x > Q.x1 - R) { b.x = Q.x1 - R; b.vx = -Math.abs(b.vx) * 0.86; }
      if (b.y < Q.y0 + R) { b.y = Q.y0 + R; b.vy = Math.abs(b.vy) * 0.86; }
      if (b.y > Q.y1 - R) { b.y = Q.y1 - R; b.vy = -Math.abs(b.vy) * 0.86; }
    }
    for (let i = 0; i < Q.balls.length; i++) for (let j = i + 1; j < Q.balls.length; j++) {
      const A = Q.balls[i], B = Q.balls[j];
      let dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy);
      if (d >= 2 * R || d < 0.001) continue;
      const nx = dx / d, ny = dy / d, vn = (A.vx - B.vx) * nx + (A.vy - B.vy) * ny;
      if (vn > 0) { A.vx -= vn * nx; A.vy -= vn * ny; B.vx += vn * nx; B.vy += vn * ny; }
      const o = (2 * R - d) / 2; A.x -= nx * o; A.y -= ny * o; B.x += nx * o; B.y += ny * o;
    }
    Q.balls = Q.balls.filter(b => {
      for (const k of Q.pockets) if (Math.hypot(b.x - k[0], b.y - k[1]) < k[2]) { if (b.cue) Q.cueOut = now; else Q.sunk++; return false; }
      return true;
    });
  }
  Q.balls.forEach(b => { if (b.vx || b.vy) moving = true; });
  const pl = []; agents.forEach(a => { if (isPlaying(a)) pl.push(a); });
  Q.players = pl.length;
  if (!pl.length) { Q.st = Q.st === 'roll' ? 'roll' : 'idle'; if (Q.st === 'idle') Q.shooter = null; return; }
  const cue = Q.balls.find(b => b.cue), col = Q.balls.filter(b => !b.cue);
  if (!cue) { if (!moving && now - Q.cueOut > 1300) Q.balls.push({ x: 822, y: 520, vx: 0, vy: 0, c: '#ffffff', cue: true }); return; }
  if (!col.length) { if (!Q.rackAt) Q.rackAt = now; if (now - Q.rackAt > 2600 && !moving) poolRack(); return; }
  if (Q.st === 'idle') { Q.st = 'aim'; Q.t0 = now; poolAim(pl); }
  else if (Q.st === 'aim') { if (now - Q.t0 > 1500) { Q.st = 'strike'; Q.t0 = now; } }
  else if (Q.st === 'strike') {
    if (now - Q.t0 > 140) { cue.vx = Math.cos(Q.ang) * Q.power; cue.vy = Math.sin(Q.ang) * Q.power; Q.st = 'roll'; Q.t0 = now; }
  } else if (Q.st === 'roll') {
    if ((!moving && now - Q.t0 > 700) || now - Q.t0 > 9000) { Q.st = 'aim'; Q.t0 = now; Q.turn++; poolAim(pl); }
  }
}
function poolAim(pl) {
  const cue = POOL.balls.find(b => b.cue), col = POOL.balls.filter(b => !b.cue);
  if (!cue || !col.length) return;
  const t = col[Math.floor(Math.random() * col.length)];
  POOL.ang = Math.atan2(t.y - cue.y, t.x - cue.x) + (Math.random() - 0.5) * 0.1;
  POOL.power = 120 + Math.min(110, Math.hypot(t.x - cue.x, t.y - cue.y) * 1.2) * (0.7 + Math.random() * 0.5);
  POOL.shooter = pl[POOL.turn % pl.length].id;
}
function drawPool(c, t) {
  const Q = POOL;
  [[792, 492], [894, 492], [792, 544], [894, 544]].forEach(p => box(c, p[0], p[1], 6, 6, 12, '#2b1c10'));
  box(c, 790, 490, 110, 60, 10, '#4a2f1b', 12);
  box(c, 790, 490, 110, 4, 0.01, '#7a5230', 22); // top of the rail (light edge)
  poly(c, [P(790, 490, 22), P(900, 490, 22), P(900, 550, 22), P(790, 550, 22)], '#6b4526');
  poly(c, [P(796, 496, 22.3), P(894, 496, 22.3), P(894, 544, 22.3), P(796, 544, 22.3)], '#2f7d4f');
  poly(c, [P(796, 496, 22.3), P(845, 496, 22.3), P(845, 544, 22.3), P(796, 544, 22.3)], 'rgba(255,255,255,.035)');
  box(c, 796, 496, 98, 4, 1.8, '#256b42', 22); box(c, 796, 540, 98, 4, 1.8, '#256b42', 22);
  box(c, 796, 496, 4, 48, 1.8, '#256b42', 22); box(c, 890, 496, 4, 48, 1.8, '#256b42', 22);
  Q.pockets.forEach(k => { const p = P(k[0], k[1], 22.6); c.fillStyle = '#07080b'; c.beginPath(); c.ellipse(p[0], p[1], k[2] * 0.82, k[2] * 0.42, 0, 0, 6.283); c.fill(); c.strokeStyle = '#2a1a0f'; c.lineWidth = 1.2; c.stroke(); });
  // 'head spot' mark
  const hs = P(822, 520, 22.4); disc(c, hs[0], hs[1], 0.9, 'rgba(255,255,255,.35)');
  Q.balls.slice().sort((a, b) => (a.x + a.y) - (b.x + b.y)).forEach(b => {
    const f = P(b.x, b.y, 22.4), p = P(b.x, b.y, 22.4 + Q.r);
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(f[0] + 0.8, f[1] + 0.6, 3.1, 1.5, 0, 0, 6.283); c.fill();
    disc(c, p[0], p[1], 3.1, b.c); disc(c, p[0] - 1, p[1] - 1.1, 1, 'rgba(255,255,255,.75)');
  });
  const cue = Q.balls.find(b => b.cue);
  if (cue && Q.players && (Q.st === 'aim' || Q.st === 'strike')) {
    const now = Date.now(), dx = Math.cos(Q.ang), dy = Math.sin(Q.ang);
    let gap;
    if (Q.st === 'aim') { const p = Math.min(1, (now - Q.t0) / 1500), e = p * p * (3 - 2 * p); gap = 3 + 15 * e + Math.sin(now / 90) * 0.6; }
    else gap = 18 - 16.5 * Math.min(1, (now - Q.t0) / 140);
    const tip = [cue.x - dx * (Q.r + gap), cue.y - dy * (Q.r + gap)], mid = [tip[0] - dx * 38, tip[1] - dy * 38], butt = [tip[0] - dx * 66, tip[1] - dy * 66], z = 22.4 + Q.r;
    c.lineCap = 'round';
    const a = P(tip[0], tip[1], z), m = P(mid[0], mid[1], z), e = P(butt[0], butt[1], z);
    c.strokeStyle = '#2a1a0f'; c.lineWidth = 3.6; c.beginPath(); c.moveTo(m[0], m[1]); c.lineTo(e[0], e[1]); c.stroke();
    c.strokeStyle = '#6b4a2a'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(m[0], m[1]); c.lineTo(e[0], e[1]); c.stroke();
    c.strokeStyle = '#e8d3a2'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(m[0], m[1]); c.stroke();
    c.strokeStyle = '#7fb8ff'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[0] + (m[0] - a[0]) * 0.05, a[1] + (m[1] - a[1]) * 0.05); c.stroke();
  }
}

// ---------- navigation: obstacle grid + A* ----------
const NAV = { cell: 6, cols: 160, rows: 94, blocked: null };
let navRects = [];
function navAdd(x, y, w, d, pad) { navRects.push([x - pad, y - pad, x + w + pad, y + d + pad]); }
function navBuild() {
  const g = new Uint8Array(NAV.cols * NAV.rows);
  for (let j = 0; j < NAV.rows; j++) for (let i = 0; i < NAV.cols; i++) {
    const x = i * NAV.cell + 3, y = j * NAV.cell + 3;
    let b = x < 10 || y < 10 || x > 950 || y > 553;
    if (!b) for (let k = 0; k < navRects.length; k++) { const r = navRects[k]; if (x > r[0] && x < r[2] && y > r[1] && y < r[3]) { b = true; break; } }
    g[j * NAV.cols + i] = b ? 1 : 0;
  }
  NAV.blocked = g;
}
function navBlocked(x, y) {
  const g = NAV.blocked; if (!g) return false;
  const i = Math.floor(x / NAV.cell), j = Math.floor(y / NAV.cell);
  if (i < 0 || j < 0 || i >= NAV.cols || j >= NAV.rows) return true;
  return g[j * NAV.cols + i] === 1;
}
function navLos(x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3);
  for (let k = 1; k < n; k++) { const q = k / n; if (navBlocked(x0 + (x1 - x0) * q, y0 + (y1 - y0) * q)) return false; }
  return true;
}
function navPath(x0, y0, x1, y1) {
  const g = NAV.blocked; if (!g) return null;
  if (navLos(x0, y0, x1, y1)) return [];
  const C = NAV.cols, R = NAV.rows, cs = NAV.cell, N = C * R;
  const cell = (x, y) => Math.max(0, Math.min(R - 1, Math.floor(y / cs))) * C + Math.max(0, Math.min(C - 1, Math.floor(x / cs)));
  const near = s => {
    if (!g[s]) return s;
    const q = [s], seen = new Set([s]);
    for (let h = 0; h < q.length && h < 3000; h++) {
      const c = q[h]; if (!g[c]) return c;
      const cx = c % C, cy = (c / C) | 0;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(d => { const nx = cx + d[0], ny = cy + d[1]; if (nx < 0 || ny < 0 || nx >= C || ny >= R) return; const n = ny * C + nx; if (!seen.has(n)) { seen.add(n); q.push(n); } });
    }
    return s;
  };
  const s = near(cell(x0, y0)), t = near(cell(x1, y1));
  const gs = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), done = new Uint8Array(N), heap = [];
  const push = (f, i) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; const tmp = heap[p]; heap[p] = heap[k]; heap[k] = tmp; k = p; } };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; const tmp = heap[m]; heap[m] = heap[k]; heap[k] = tmp; k = m; } }
    return top;
  };
  const tx = t % C, ty = (t / C) | 0, hh = i => Math.hypot((i % C) - tx, ((i / C) | 0) - ty);
  gs[s] = 0; push(hh(s), s);
  const D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  let found = false;
  while (heap.length) {
    const c = pop()[1]; if (done[c]) continue; done[c] = 1;
    if (c === t) { found = true; break; }
    const cx = c % C, cy = (c / C) | 0;
    for (const d of D8) {
      const nx = cx + d[0], ny = cy + d[1]; if (nx < 0 || ny < 0 || nx >= C || ny >= R) continue;
      const n = ny * C + nx; if (g[n] || done[n]) continue;
      if (d[2] > 1 && (g[cy * C + nx] || g[ny * C + cx])) continue;
      const ng = gs[c] + d[2]; if (ng < gs[n]) { gs[n] = ng; from[n] = c; push(ng + hh(n), n); }
    }
  }
  if (!found) return null;
  const cells = []; for (let c = t; c !== -1; c = from[c]) cells.push(c); cells.reverse();
  const pts = [{ x: x0, y: y0 }].concat(cells.map(c => ({ x: (c % C) * cs + cs / 2, y: ((c / C) | 0) * cs + cs / 2 })), [{ x: x1, y: y1 }]);
  const out = []; let i = 0;
  while (i < pts.length - 1) { let j = pts.length - 1; while (j > i + 1 && !navLos(pts[i].x, pts[i].y, pts[j].x, pts[j].y)) j--; if (j < pts.length - 1) out.push(pts[j]); i = j; }
  return out;
}
function expandPath(wps, sx, sy) {
  const out = []; let px = sx, py = sy;
  wps.forEach(w => {
    const seg = navPath(px, py, w.x, w.y);
    if (seg) seg.forEach(q => out.push({ x: q.x, y: q.y }));
    out.push(w); px = w.x; py = w.y;
  });
  return out;
}

// ---------- map: named places (regexes are Russian: voice commands stay Russian) ----------
const LMK = {
  safe:    { re: /сейф/, label: 'to the safe', at: [525, 515], pts: [[460, 500], [460, 540], [515, 552], [565, 552]] },
  fridge:  { re: /холодильн/, label: 'to the fridge', at: [635, 27], pts: [[635, 70], [690, 70]] },
  stove:   { re: /(плит|варочн|духовк)/, label: 'to the stove', at: [812, 22], pts: [[812, 62], [770, 62], [854, 62]] },
  island:  { re: /(барн|стойк|остров)/, label: 'to the bar counter', at: [760, 128], pts: [[706, 188], [760, 192], [816, 188]] },
  ktable:  { re: /(обеденн|кухонн\S* стол|стол\S* на кухн|стол\S* в кухн)/, label: 'to the kitchen table', at: [895, 165], pts: [[895, 212], [840, 118], [960, 165]] },
  tv:      { re: /(телевиз|телик|телек| тв )/, label: 'to the TV', at: [785, 243], pts: [[735, 300], [785, 300], [835, 300], [760, 336], [810, 336]] },
  sofa:    { re: /(диван|софа)/, label: 'to the sofa', at: [765, 420], pts: [[715, 384], [765, 384], [815, 384]] },
  books:   { re: /(книжн|шкаф|полк|книг)/, label: 'to the bookshelf', at: [888, 246], pts: [[888, 292], [850, 292], [926, 292]] },
  pool:    { re: /(бильярд|бильярт|билья)/, label: 'to the pool table', at: [845, 520], pts: PLAY },
  printer: { re: /(принтер|ксерокс|копир)/, label: 'to the printer', at: [525, 37], pts: [[525, 80], [478, 72], [572, 80]] },
  board:   { re: /(доск|стикер|канбан)/, label: 'to the board', at: [550, 2], pts: [[550, 48], [505, 48], [594, 48]] },
  rug:     { re: /(ковер|ковр)/, label: 'onto the rug', at: [785, 327], pts: [[750, 327], [820, 327], [785, 300], [785, 355]] },
  center:  { re: /(центр|середин)/, label: 'to the office center', at: [300, 262], pts: [[300, 262], [250, 262], [350, 262], [300, 305], [300, 220]] },
};
const LMK_ORDER = ['safe', 'fridge', 'stove', 'island', 'ktable', 'tv', 'sofa', 'books', 'pool', 'printer', 'board', 'rug', 'center'];
const WIN = [
  { at: [0, 375], pts: [[40, 352], [40, 398]] },
  { at: [0, 155], pts: [[40, 130], [40, 180]] },
  { at: [115, 0], pts: [[85, 40], [145, 40]] },
  { at: [295, 0], pts: [[265, 40], [325, 40]] },
  { at: [475, 0], pts: [[445, 40], [505, 40]] },
];
const WIN_K = { at: [910, 0], pts: [[912, 66], [870, 66]] };
const WIN_WORD = ['left', 'second from left', 'center', 'second from right', 'right'];
function resolvePlace(pl) {
  if (!pl) return null;
  if (pl.t === 'agent') { const t = agents.get(pl.id); if (!t || !t.seat) return null; return { at: { x: t.seat.x, y: t.seat.y }, pts: [[t.seat.x + 46, t.seat.y + 6], [t.seat.x - 46, t.seat.y + 6]] }; }
  if (pl.t === 'win') { const w = pl.idx === 'k' ? WIN_K : WIN[pl.idx]; return { at: { x: w.at[0], y: w.at[1] }, pts: w.pts }; }
  if (pl.t === 'lm') { const L = LMK[pl.id]; return { at: { x: L.at[0], y: L.at[1] }, pts: L.pts, play: !!pl.play }; }
  return null;
}
function gatherSpots(r, n) {
  const roomAt = roomOf(r.at.x, r.at.y), cand = [];
  (r.pts || []).forEach(p => cand.push({ x: p[0], y: p[1], pri: 0 }));
  [46, 62, 80, 100, 122, 146].forEach(rad => { for (let k = 0; k < 20; k++) { const an = k / 20 * 6.283 + rad; cand.push({ x: r.at.x + Math.cos(an) * rad, y: r.at.y + Math.sin(an) * rad * 0.9, pri: rad }); } });
  const ok = cand.filter(p => p.x > 14 && p.x < 946 && p.y > 14 && p.y < 548 && !navBlocked(p.x, p.y) && roomOf(p.x, p.y) === roomAt);
  ok.sort((p, q) => (p.pri - q.pri) || (Math.hypot(p.x - r.at.x, p.y - r.at.y) - Math.hypot(q.x - r.at.x, q.y - r.at.y)));
  const out = [];
  [52, 44, 36].forEach(gap => { for (const p of ok) { if (out.length >= n) break; if (out.includes(p)) continue; if (out.every(o => Math.hypot(o.x - p.x, o.y - p.y) >= gap)) out.push(p); } });
  return out;
}
function placeAgents(pl, ags, now) {
  ags = ags.filter(a => a.placed); if (!ags.length) return null;
  const r = resolvePlace(pl); if (!r) return null;
  const spots = gatherSpots(r, ags.length), left = ags.slice();
  if (!spots.length) spots.push({ x: r.at.x, y: r.at.y });
  const give = (a, sp) => { a.ov = { k: 'spot', x: sp.x, y: sp.y, look: { x: r.at.x, y: r.at.y }, play: !!r.play, until: now + 150000 }; a.ovGo = false; a.mode = 'ov'; };
  spots.forEach(sp => {
    if (!left.length) return;
    let bi = 0, bd = 1e9; left.forEach((a, i) => { const d = Math.hypot(a.x - sp.x, a.y - sp.y); if (d < bd) { bd = d; bi = i; } });
    give(left.splice(bi, 1)[0], sp);
  });
  left.forEach((a, i) => { const sp = spots[i % spots.length]; give(a, { x: sp.x + (Math.random() - 0.5) * 40, y: sp.y + (Math.random() - 0.5) * 30 }); });
  return spots;
}

// ---------- monitor screens (looped animations) ----------
const KIND_OF = { developer: 'code', pm: 'jira', designer_organic: 'video', designer_meta: 'figma', photojournalist: 'figma', meta_ads: 'fb', smm: 'fb', researcher: 'shop', critic: 'jira', scaler: 'shop' };
const KINDS = ['code', 'jira', 'figma', 'fb', 'shop', 'video'];
function kindFor(a) { return KIND_OF[a.id] || KINDS[[...a.id].reduce((s, ch) => s + ch.charCodeAt(0), 0) % KINDS.length]; }
const CODE_COL = ['#7ee787', '#79c0ff', '#ff7b72', '#d2a8ff', '#e6edf3', '#ffa657'];
const SCREENS = {
  code(c, t, R) {
    R(0, 0, 1, 1, '#0d1117'); R(0, 0.9, 1, 1, '#1b2230'); R(0.03, 0.915, 0.27, 0.99, '#0d1117'); R(0.3, 0.93, 0.5, 0.985, '#2a3345'); R(0, 0, 0.09, 0.9, '#131a25');
    const sc = t / 380, L0 = Math.floor(sc), fr = sc - L0;
    R(0.09, 0.82 - (4 - fr) * 0.085 - 0.03, 1, 0.82 - (4 - fr) * 0.085 + 0.03, 'rgba(255,255,255,.07)');
    for (let i = 0; i < 11; i++) {
      const L = L0 + i, v = 0.82 - (i - fr) * 0.085;
      if (v < 0.02 || v > 0.89) continue;
      R(0.025, v - 0.02, 0.065, v + 0.015, '#3b4658');
      if (noise(L, 9) < 0.15) continue;
      let u = 0.13 + [0, 0.05, 0.05, 0.1, 0.1, 0.05, 0, 0.1][Math.floor(noise(L, 1) * 8)];
      const nt = 2 + Math.floor(noise(L, 2) * 3);
      for (let k = 0; k < nt; k++) { const w = 0.05 + noise(L, 10 + k) * 0.17; R(u, v - 0.026, Math.min(0.97, u + w), v + 0.02, CODE_COL[Math.floor(noise(L, 20 + k) * 6)]); u += w + 0.03; }
    }
    if (Math.floor(t / 450) % 2) R(0.5, 0.82 - (4 - fr) * 0.085 - 0.03, 0.515, 0.82 - (4 - fr) * 0.085 + 0.03, '#ffffff');
  },
  jira(c, t, R) {
    R(0, 0, 1, 1, '#f4f5f7'); R(0, 0.88, 1, 1, '#0052cc'); R(0.03, 0.91, 0.09, 0.97, '#fff'); R(0.14, 0.92, 0.4, 0.96, 'rgba(255,255,255,.6)'); R(0.8, 0.91, 0.97, 0.97, 'rgba(255,255,255,.35)');
    const cols = [[0.03, 0.33], [0.355, 0.655], [0.68, 0.98]], tcol = ['#4bade8', '#f5b642', '#36b37e', '#ff5630'];
    cols.forEach(cl => { R(cl[0], 0.03, cl[1], 0.83, '#ebecf0'); R(cl[0] + 0.02, 0.77, cl[0] + 0.12, 0.8, '#6b778c'); });
    const card = (cl, v, i, a) => { c.globalAlpha = a == null ? 1 : a; R(cl[0] + 0.02, v, cl[1] - 0.02, v + 0.16, '#fff'); R(cl[0] + 0.02, v, cl[0] + 0.04, v + 0.16, tcol[i % 4]); R(cl[0] + 0.06, v + 0.1, cl[1] - 0.06, v + 0.13, '#c1c7d0'); R(cl[0] + 0.06, v + 0.04, cl[0] + 0.18, v + 0.07, '#dfe1e6'); c.globalAlpha = 1; };
    [[0, 1], [0, 2], [1, 1], [2, 1], [2, 2]].forEach((p, i) => card(cols[p[0]], 0.6 - p[1] * 0.2, i));
    const T = (t / 1000) % 6, ez = f => f * f * (3 - 2 * f);
    let k = T < 1 ? 0 : T < 1.8 ? ez((T - 1) / 0.8) : T < 3 ? 1 : T < 3.8 ? 1 + ez((T - 3) / 0.8) : 2;
    const x0 = cols[0][0] + (cols[1][0] - cols[0][0]) * Math.min(k, 1) + (cols[2][0] - cols[1][0]) * Math.max(0, k - 1), a = T > 5.5 ? (6 - T) / 0.5 : T < 0.4 ? T / 0.4 : 1;
    R(x0 + 0.01, 0.57, x0 + 0.31, 0.78, 'rgba(0,82,204,.25)'); card([x0, x0 + 0.3], 0.6, 2, a);
  },
  figma(c, t, R, sp, circ) {
    R(0, 0, 1, 1, '#1e1e1e'); R(0, 0.9, 1, 1, '#2c2c2c'); [0.04, 0.1, 0.16].forEach(u => R(u, 0.925, u + 0.03, 0.975, '#6b6b6b')); R(0.82, 0.93, 0.96, 0.97, '#0d99ff');
    R(0, 0, 0.17, 0.9, '#2c2c2c'); R(0.83, 0, 1, 0.9, '#2c2c2c');
    const sel = Math.floor(t / 1700) % 4;
    for (let i = 0; i < 5; i++) { R(0.02, 0.78 - i * 0.12, 0.15, 0.84 - i * 0.12, i === sel ? 'rgba(13,153,255,.55)' : '#3a3a3a'); R(0.04, 0.795 - i * 0.12, 0.05 + 0.05 * ((i * 3) % 3), 0.82 - i * 0.12, '#8a8a8a'); }
    const hue = (t / 25) % 360;
    for (let i = 0; i < 4; i++) { R(0.85, 0.8 - i * 0.11, 0.98, 0.85 - i * 0.11, '#3d3d3d'); }
    circ(0.89, 0.58, 2.2, 'hsl(' + hue + ',85%,62%)'); R(0.93, 0.565, 0.98, 0.595, '#555');
    R(0.22, 0.12, 0.5, 0.82, '#f5f5f5'); R(0.22, 0.64, 0.5, 0.82, 'hsl(' + ((hue + 200) % 360) + ',70%,60%)');
    R(0.25, 0.46, 0.47, 0.6, '#d9d9d9'); R(0.25, 0.28, 0.47, 0.42, '#d9d9d9'); circ(0.36, 0.2, 2.6, 'hsl(' + hue + ',85%,62%)');
    R(0.55, 0.12, 0.8, 0.82, '#ffffff'); R(0.58, 0.68, 0.77, 0.78, '#111'); R(0.58, 0.55, 0.77, 0.64, '#e6e6e6');
    const sl = 0.58 + 0.19 * (0.5 + 0.5 * Math.sin(t / 700)); R(0.58, 0.36, 0.77, 0.4, '#ddd'); R(0.58, 0.36, sl, 0.4, '#a259ff'); circ(sl, 0.38, 1.8, '#fff');
    R(0.58, 0.16, 0.77, 0.26, 'hsl(' + ((hue + 120) % 360) + ',80%,58%)');
    const ph = (t / 3800) % 1, cu = 0.3 + 0.38 * (0.5 + 0.5 * Math.sin(ph * 6.283)), cv = 0.7 - 0.45 * (0.5 + 0.5 * Math.sin(ph * 6.283 * 2 + 1));
    const bx0 = cu - 0.09, bx1 = cu + 0.09, by0 = cv - 0.07, by1 = cv + 0.07;
    [[bx0, by0, bx1, by0 + 0.012], [bx0, by1 - 0.012, bx1, by1], [bx0, by0, bx0 + 0.012, by1], [bx1 - 0.012, by0, bx1, by1]].forEach(r => R(r[0], r[1], r[2], r[3], '#0d99ff'));
    [[bx0, by0], [bx1, by0], [bx0, by1], [bx1, by1]].forEach(p => R(p[0] - 0.014, p[1] - 0.02, p[0] + 0.014, p[1] + 0.02, '#fff'));
    poly(c, [sp(bx1 + 0.01, by0 - 0.01), sp(bx1 + 0.06, by0 - 0.07), sp(bx1 + 0.028, by0 - 0.075)], '#fff'); R(bx1 + 0.05, by0 - 0.12, bx1 + 0.16, by0 - 0.07, '#a259ff');
  },
  fb(c, t, R, sp, circ) {
    R(0, 0, 1, 1, '#f0f2f5'); R(0, 0.88, 1, 1, '#ffffff'); circ(0.07, 0.94, 3.2, '#1877f2'); R(0.04, 0.9, 0.1, 0.915, '#fff'); R(0.14, 0.91, 0.4, 0.97, '#f0f2f5'); [0.5, 0.6, 0.7].forEach((u, i) => R(u, 0.91, u + 0.06, 0.97, i === 0 ? '#1877f2' : '#dcdfe4'));
    for (let i = 0; i < 5; i++) R(0.02, 0.78 - i * 0.15, 0.15, 0.86 - i * 0.15, '#e4e6eb');
    for (let i = 0; i < 3; i++) { R(0.84, 0.76 - i * 0.24, 0.98, 0.84 - i * 0.24, '#fff'); R(0.855, 0.62 - i * 0.24 + 0.09, 0.965, 0.62 - i * 0.24 + 0.16, 'hsl(' + (i * 90 + 20) + ',70%,60%)'); }
    const H = 0.64, sc = ((t / 4200) % 1) * H;
    for (let k = -1; k < 2; k++) {
      const b = 0.86 - k * H + sc, id = Math.floor(t / 4200) - k;
      R(0.18, b - 0.6, 0.8, b - 0.02, '#fff'); circ(0.24, b - 0.1, 2.6, 'hsl(' + ((id * 67) % 360) + ',60%,55%)'); R(0.3, b - 0.1, 0.5, b - 0.065, '#050505'); R(0.3, b - 0.15, 0.42, b - 0.125, '#8a8d91');
      R(0.2, b - 0.19, 0.78, b - 0.16, '#d8dadf'); R(0.2, b - 0.26, 0.64, b - 0.23, '#d8dadf');
      R(0.18, b - 0.52, 0.8, b - 0.3, 'hsl(' + ((id * 67 + 30) % 360) + ',65%,62%)'); circ(0.49, b - 0.41, 4.2, 'rgba(255,255,255,.75)'); R(0.2, b - 0.585, 0.78, b - 0.57, '#e4e6eb');
    }
    const q = (t / 1300) % 1; c.globalAlpha = 1 - q; circ(0.7, 0.3 + q * 0.5, 2.4, q < 0.5 ? '#1877f2' : '#f33e58'); c.globalAlpha = 1;
  },
  shop(c, t, R, sp, circ) {
    R(0, 0, 1, 1, '#ffffff'); R(0, 0.86, 0.497, 1, '#232f3e'); R(0.03, 0.9, 0.18, 0.96, '#fff'); R(0.03, 0.875, 0.18, 0.9, '#ff9900'); R(0.22, 0.9, 0.4, 0.96, '#fff'); R(0.4, 0.9, 0.46, 0.96, '#febd69');
    R(0.503, 0.86, 1, 1, '#e62e04'); R(0.53, 0.9, 0.7, 0.96, '#fff'); R(0.74, 0.9, 0.95, 0.96, '#ffd2c8'); R(0.497, 0, 0.503, 1, '#9aa0a6');
    const side = (u0, u1, spd, pc, pal) => {
      const s = t / spd, L0 = Math.floor(s), fr = s - L0, mid = (u0 + u1) / 2;
      for (let r = -1; r < 4; r++) {
        const L = L0 + r, v = 0.84 - (r - fr) * 0.36;
        [[u0 + 0.015, mid - 0.008], [mid + 0.008, u1 - 0.015]].forEach((cl, ci) => {
          const h = Math.floor(noise(L, ci + 5) * 360);
          R(cl[0], v - 0.33, cl[1], v - 0.02, '#f7f7f7'); R(cl[0] + 0.01, v - 0.22, cl[1] - 0.01, v - 0.03, 'hsl(' + h + ',' + pal + '%,70%)'); circ((cl[0] + cl[1]) / 2, v - 0.125, 3, 'hsl(' + ((h + 40) % 360) + ',65%,45%)');
          R(cl[0] + 0.01, v - 0.3, cl[0] + 0.08, v - 0.255, pc); R(cl[0] + 0.1, v - 0.295, cl[0] + 0.15, v - 0.265, '#ffa41c');
        });
      }
    };
    side(0, 0.497, 1500, '#b12704', 55); side(0.503, 1, 1900, '#e62e04', 70);
    R(0, 0.84, 1, 0.86, 'rgba(0,0,0,.08)');
  },
  video(c, t, R, sp, circ) {
    R(0, 0, 1, 1, '#16161d');
    const h = (t / 40) % 360; R(0.04, 0.36, 0.96, 0.96, 'hsl(' + h + ',55%,32%)'); R(0.04, 0.36, 0.96, 0.62, 'hsl(' + ((h + 40) % 360) + ',60%,22%)');
    const cx = 0.5 + 0.2 * Math.sin(t / 1700);
    R(cx - 0.09, 0.46, cx + 0.09, 0.8, '#f4f4f8'); R(cx - 0.09, 0.46, cx - 0.03, 0.8, '#dcdce8'); R(cx - 0.045, 0.8, cx + 0.045, 0.88, '#d94f4f'); R(cx - 0.07, 0.56, cx + 0.07, 0.68, '#ff4d6d'); R(cx - 0.04, 0.6, cx + 0.04, 0.63, '#fff');
    for (let k = 0; k < 4; k++) { const q = (t / 900 + k * 0.27) % 1; c.globalAlpha = 1 - q; circ(0.18 + k * 0.22, 0.45 + q * 0.4, 1.3, '#fff'); c.globalAlpha = 1; }
    R(0.22, 0.385, 0.78, 0.425, 'rgba(0,0,0,.55)'); R(0.26, 0.395, 0.26 + 0.48 * (0.5 + 0.5 * Math.sin(t / 420)), 0.415, '#fff');
    R(0, 0, 1, 0.32, '#1f1f29'); [[0.03, 0.4, '#4b8df8'], [0.42, 0.7, '#e5483f'], [0.72, 0.97, '#3ddc84']].forEach(p => R(p[0], 0.19, p[1], 0.28, p[2]));
    [[0.03, 0.3, '#a066e8'], [0.32, 0.78, '#f5b642']].forEach(p => R(p[0], 0.07, p[1], 0.16, p[2]));
    const px = 0.03 + 0.94 * ((t / 9000) % 1); R(px - 0.006, 0.02, px + 0.006, 0.34, '#ff3b5c'); circ(px, 0.34, 1.4, '#ff3b5c');
  },
};
function monitor(c, x, y, on, t, kind, dim) {
  box(c, x + 50, y + 8, 8, 6, 8, '#262b35', 28);
  box(c, x + 31, y + 8, 46, 4, 30, '#161a22', 34);
  const yy = y + 12, X0 = x + 34, XW = 40, Z0 = 37, ZH = 24;
  const sp = (u, v) => P(X0 + XW * u, yy, Z0 + ZH * v);
  const scr = [sp(0, 0), sp(1, 0), sp(1, 1), sp(0, 1)];
  if (!on) { poly(c, scr, '#10141c'); poly(c, [sp(0, 1), sp(0.45, 1), sp(0.22, 0), sp(0, 0)], 'rgba(255,255,255,.04)'); return; }
  const R = (u0, v0, u1, v1, col) => poly(c, [sp(u0, v0), sp(u1, v0), sp(u1, v1), sp(u0, v1)], col);
  const circ = (cu, cv, rw, col) => { const pts = []; for (let k = 0; k < 12; k++) { const an = k / 12 * 6.283; pts.push(sp(cu + Math.cos(an) * rw / XW, cv + Math.sin(an) * rw / ZH)); } poly(c, pts, col); };
  c.save(); c.beginPath(); scr.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.clip();
  (SCREENS[kind] || SCREENS.code)(c, t, R, sp, circ);
  if (dim) R(0, 0, 1, 1, 'rgba(8,10,16,.3)');
  poly(c, [sp(0, 1), sp(0.45, 1), sp(0.22, 0), sp(0, 0)], 'rgba(255,255,255,.07)');
  c.restore();
}

// ---------- company name on the floor (graffiti) ----------
let brand = 'SHELTREE', brandStyle = 0;
try { const b = localStorage.getItem('brandText'); if (b != null) brand = b; brandStyle = Number(localStorage.getItem('brandStyle')) || 0; } catch (e) {}
const BRAND_PAL = [['#ff2d95', '#ff9f1a', '#ffe14d'], ['#2d7bff', '#19d3ff', '#c9f6ff'], ['#7a3dff', '#d65bff', '#ffc2ff'], ['#0fb36b', '#7cff4d', '#f4ff9a']];
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let q = s; q = Math.imul(q ^ (q >>> 15), q | 1); q ^= q + Math.imul(q ^ (q >>> 7), q | 61); return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }; }
function drawBrand(c) {
  const text = (brand || '').trim(); if (!text) return;
  const pal = BRAND_PAL[brandStyle % BRAND_PAL.length];
  let seed = 7; for (const ch of text) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0;
  const rnd = rng(seed), FONT = '"Marker Felt","Chalkduster","Bradley Hand","Segoe Print","Comic Sans MS",Impact,sans-serif';
  c.save();
  c.setTransform(DPR * 0.5 * S, DPR * 0.25 * S, -DPR * 0.5 * S, DPR * 0.25 * S, DPR * OX, DPR * OY);
  c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.lineCap = 'round';
  c.font = 'italic 800 100px ' + FONT;
  const w100 = c.measureText(text).width || 1, size = Math.max(22, Math.min(96, 470 / w100 * 100));
  c.font = 'italic 800 ' + size + 'px ' + FONT;
  const tw = c.measureText(text).width, cx = 300, base = 262 + size * 0.35, x0 = cx - tw / 2, DK = '#120a1c';
  for (let k = 0; k < 160; k++) { c.globalAlpha = 0.25 + rnd() * 0.4; c.fillStyle = pal[Math.floor(rnd() * 3)]; c.beginPath(); c.arc(x0 - 20 + rnd() * (tw + 40), base - size * 0.95 + rnd() * size * 1.5, 0.5 + rnd() * 1.5, 0, 6.283); c.fill(); }
  c.globalAlpha = 1;
  c.fillStyle = 'rgba(8,6,14,.4)'; c.fillText(text, cx + size * 0.06, base + size * 0.08);
  c.strokeStyle = DK; c.lineWidth = size * 0.2; c.strokeText(text, cx, base);
  c.strokeStyle = '#fffaf0'; c.lineWidth = size * 0.095; c.strokeText(text, cx, base);
  const g = c.createLinearGradient(0, base - size * 0.78, 0, base + size * 0.04); g.addColorStop(0, pal[2]); g.addColorStop(0.5, pal[1]); g.addColorStop(1, pal[0]);
  c.fillStyle = g; c.fillText(text, cx, base);
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = Math.max(0.8, size * 0.016); c.strokeText(text, cx - size * 0.012, base - size * 0.02);
  const nd = Math.max(3, Math.round(tw / 55));
  for (let i = 0; i < nd; i++) {
    const dx = x0 + tw * (0.06 + 0.88 * (i + rnd() * 0.6) / nd), len = size * (0.1 + rnd() * 0.3), wd = size * (0.035 + rnd() * 0.03), y0 = base - size * 0.02;
    [[DK, wd + size * 0.05], [pal[0], wd]].forEach(s => { c.strokeStyle = s[0]; c.fillStyle = s[0]; c.lineWidth = s[1]; c.beginPath(); c.moveTo(dx, y0); c.lineTo(dx, y0 + len); c.stroke(); c.beginPath(); c.arc(dx, y0 + len + wd * 0.5, s[1] * 0.62, 0, 6.283); c.fill(); });
  }
  const sw = (col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0 + tw * 0.04, base + size * 0.3); c.quadraticCurveTo(cx, base + size * 0.44, x0 + tw * 0.96, base + size * 0.24); c.stroke(); };
  sw(DK, size * 0.075); sw(pal[1], size * 0.04);
  [[x0 + tw * 0.96, base - size * 0.8, size * 0.1], [x0 + tw * 0.03, base - size * 0.7, size * 0.07], [x0 + tw * 0.5, base - size * 0.95, size * 0.06]].forEach(s => { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(s[0], s[1] - s[2]); c.quadraticCurveTo(s[0], s[1], s[0] + s[2], s[1]); c.quadraticCurveTo(s[0], s[1], s[0], s[1] + s[2]); c.quadraticCurveTo(s[0], s[1], s[0] - s[2], s[1]); c.quadraticCurveTo(s[0], s[1], s[0], s[1] - s[2]); c.fill(); });
  c.restore();
}

// ---------- arms with elbows ----------
function arm(c, sh, hd, side, col) {
  const L = 10.5;
  let dx = hd[0] - sh[0], dy = hd[1] - sh[1], d = Math.hypot(dx, dy) || 0.01;
  if (d > 2 * L - 0.5) { const k = (2 * L - 0.5) / d; hd = [sh[0] + dx * k, sh[1] + dy * k]; dx = hd[0] - sh[0]; dy = hd[1] - sh[1]; d = 2 * L - 0.5; }
  const hgt = Math.sqrt(Math.max(0, L * L - (d / 2) * (d / 2))), mx = sh[0] + dx / 2, my = sh[1] + dy / 2, nx = -dy / d, ny = dx / d;
  const e1 = [mx + nx * hgt, my + ny * hgt], e2 = [mx - nx * hgt, my - ny * hgt];
  const score = e => e[1] * 0.6 + side * (e[0] - sh[0]) * 0.9, e = score(e1) >= score(e2) ? e1 : e2;
  limb(c, [sh, e, hd], col, 4.8);
  return hd;
}

// ---------- state ----------
const agents = new Map();
let order = [], events = [], chats = {}, pendingSet = new Set(), runningInfo = {};
let seenEv = new Set(), seenMsg = new Set(), first = true, selected = null, lastCount = -1;
let objs = [], shadows = [], cook = null, voiceHold = false;
window.__office = { agents, get gates() { return gates; }, get cook() { return cook; }, select: id => select(id), parseVoice, applyCommand, placeAgents, navPath, gatherSpots, resolvePlace, get pool() { return POOL; }, get nav() { return NAV; }, kindFor, LMK, WIN, get hold() { return voiceHold; }, setHold: v => { voiceHold = v; }, startSlap, parseFun };

// ---------- cooking (funny kitchen scene) ----------
const COOK_PH = [['egg', 2400], ['derp', 1500], ['flip', 2100], ['burn', 2500], ['take', 1700], ['derp2', 1600]];
function cookInfo(wall) {
  if (!cook || !cook.t0) return null;
  let e = wall - cook.t0;
  for (let i = 0; i < COOK_PH.length; i++) { if (e < COOK_PH[i][1]) return { name: COOK_PH[i][0], p: e / COOK_PH[i][1], i }; e -= COOK_PH[i][1]; }
  return null;
}
function drawPan(c, px, py, egg) {
  c.strokeStyle = '#1c1f26'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(px + 13, py + 2); c.lineTo(px + 30, py + 9); c.stroke();
  c.fillStyle = '#1c1f26'; c.beginPath(); c.ellipse(px, py, 15, 6.5, 0, 0, 6.283); c.fill();
  c.fillStyle = '#3d424e'; c.beginPath(); c.ellipse(px, py - 0.8, 12.5, 5, 0, 0, 6.283); c.fill();
  if (egg === 'raw' || egg === 'burnt') {
    c.fillStyle = egg === 'burnt' ? '#3a3328' : '#fdfdfb'; c.beginPath(); c.ellipse(px, py - 0.8, 8.5, 3.5, 0, 0, 6.283); c.fill();
    disc(c, px, py - 1.4, 3, egg === 'burnt' ? '#1a1712' : '#f6b81a');
  }
}
function drawStoveProps(c, wall) {
  const ci = cookInfo(wall), [px, py] = P(812, 22, 41);
  const panOnStove = !(ci && ((ci.name === 'take' && ci.p > 0.15) || ci.name === 'derp2'));
  const air = ci && ci.name === 'flip' && ci.p > 0.25 && ci.p < 0.75;
  let egg = null;
  if (ci && panOnStove) {
    if ((ci.name === 'egg' && ci.p > 0.55) || ci.name === 'derp' || (ci.name === 'flip' && !air)) egg = 'raw';
    if (ci.name === 'burn') egg = ci.p > 0.3 ? 'burnt' : 'raw';
  }
  if (panOnStove) drawPan(c, px, py, egg);
  if (air) {
    const q = (ci.p - 0.25) / 0.5, ex = px + Math.sin(q * 6.283) * 3, ey = py - Math.sin(q * Math.PI) * 44 - 4;
    c.fillStyle = '#fdfdfb'; c.beginPath(); c.ellipse(ex, ey, 6, 3, q * 6, 0, 6.283); c.fill(); disc(c, ex, ey, 2.2, '#f6b81a');
  }
  if (ci && ci.name === 'burn' && ci.p > 0.2) {
    for (let k = 0; k < 6; k++) {
      const age = ((wall / 650) + k / 6) % 1, sx = px + Math.sin(age * 6 + k) * 8, sy = py - 8 - age * 50;
      c.globalAlpha = 0.55 * (1 - age); disc(c, sx, sy, 4 + age * 8, '#4a4a4a');
    }
    c.globalAlpha = 1;
  }
}

// ---------- scene ----------
function add(k, draw) { objs.push({ k, draw }); }
function addBox(x, y, w, d, h, col, z0) { navAdd(x, y, w, d, 8); add(x + w / 2 + y + d / 2, c => box(c, x, y, w, d, h, col, z0)); shadows.push([x, y, w, d]); }
function wallSeg(x, y, w, d, h, col) {
  navAdd(x, y, w, d, 6);
  const along = w >= d ? 'x' : 'y', len = along === 'x' ? w : d;
  for (let o = 0; o < len; o += 60) {
    const l = Math.min(60, len - o);
    if (along === 'x') add(x + o + l / 2 + y + d / 2, c => box(c, x + o, y, l, d, h, col)); else add(x + w / 2 + y + o + l / 2, c => box(c, x, y + o, w, l, h, col));
  }
}
function addPlant(x, y, sc) {
  sc = sc || 1; shadows.push([x, y, 14, 14]); navAdd(x, y, 14, 14, 8);
  add(x + y + 14, c => {
    box(c, x, y, 14, 14, 11, '#9a6b45');
    const [px, py] = P(x + 7, y + 7, 11);
    [['#2c6e3e', -5, -6, 10], ['#3f9a58', 5, -12, 10], ['#2f7d46', -2, -20, 9], ['#4aa862', 3, -27, 7]].forEach(a => disc(c, px + a[1] * sc, py + a[2] * sc, a[3] * sc, a[0]));
  });
}
function tvP(u, v) { return P(743 + 84 * u, 243, 25 + 39 * v); }
function tvRect(c, u0, v0, u1, v1, col) { poly(c, [tvP(u0, v0), tvP(u1, v0), tvP(u1, v1), tvP(u0, v1)], col); }
function tvDisc(c, cu, cv, R, col) { const ru = R / 58.8, rv = R / 32.8, pts = []; for (let k = 0; k < 18; k++) { const an = k / 18 * 6.283; pts.push(tvP(cu + Math.cos(an) * ru, cv + Math.sin(an) * rv)); } poly(c, pts, col); }
function tri(x) { return Math.abs((x % 2 + 2) % 2 - 1) * 2 - 1; }
function drawTV(c, t) {
  const sc = Math.floor(t / 4500) % 3;
  faceY(c, 746, 250, 38, 4, 19, 'rgba(255,255,255,.04)', 'rgba(0,0,0,.32)'); faceY(c, 788, 250, 38, 4, 19, 'rgba(255,255,255,.04)', 'rgba(0,0,0,.32)');
  faceY(c, 762, 250, 4, 10, 13, '#c9ced6'); faceY(c, 806, 250, 4, 10, 13, '#c9ced6');
  poly(c, [P(738, 247), P(832, 247), P(872, 330), P(698, 330)], 'rgba(120,180,255,' + (0.06 + 0.03 * Math.sin(t / 260)) + ')');
  box(c, 740, 238, 90, 5, 46, '#14171d', 22);
  if (sc === 0) {
    tvRect(c, 0, 0, 1, 1, '#69c4ff'); tvRect(c, 0, 0, 1, 0.26, '#3fa34d');
    const cx = ((t / 9000) % 1.4) - 0.2; tvDisc(c, cx, 0.78, 6, '#fff'); tvDisc(c, cx + 0.08, 0.76, 5, '#fff');
    const bu = 0.14 + 0.72 * (tri(t / 2600) + 1) / 2, bv = 0.3 + 0.42 * Math.abs(Math.sin(t / 420));
    tvDisc(c, bu, 0.15, 5, 'rgba(0,0,0,.25)'); tvDisc(c, bu, bv, 6.5, '#e5483f'); tvDisc(c, bu - 0.02, bv + 0.05, 2, '#fff');
  } else if (sc === 1) {
    tvRect(c, 0, 0, 1, 1, '#1a1030');
    for (let i = 0; i < 12; i++) { const h = 0.12 + 0.74 * Math.abs(Math.sin(t / 280 + i * 0.8) * Math.cos(t / 530 + i)); tvRect(c, 0.06 + i * 0.075, 0.06, 0.06 + i * 0.075 + 0.055, 0.06 + h * 0.88, 'hsl(' + (310 - i * 22) + ',90%,60%)'); }
  } else {
    tvRect(c, 0, 0, 1, 1, '#0a1224');
    for (let k = 0; k < 8; k++) tvRect(c, 0.488, 0.06 + k * 0.12, 0.512, 0.12 + k * 0.12, '#3a4a6a');
    const bu = 0.5 + 0.42 * tri(t / 1500), bv = 0.5 + 0.36 * tri(t / 970);
    tvRect(c, 0.04, Math.max(0.02, Math.min(0.78, bv - 0.1)), 0.07, Math.max(0.02, Math.min(0.78, bv - 0.1)) + 0.2, '#e8eef8');
    tvRect(c, 0.93, Math.max(0.02, Math.min(0.78, bv - 0.08 + 0.05 * Math.sin(t / 700))), 0.96, Math.max(0.02, Math.min(0.78, bv - 0.08 + 0.05 * Math.sin(t / 700))) + 0.2, '#e8eef8');
    tvDisc(c, bu, bv, 3.6, '#ffffff');
  }
  poly(c, [tvP(0, 1), tvP(0.55, 1), tvP(0.3, 0), tvP(0, 0)], 'rgba(255,255,255,.06)');
}
function rebuildScene() {
  objs = []; shadows = []; navRects = [];
  const WC = '#dfe3ea';
  [[0, 89], [141, 369], [421, 560]].forEach(s => wallSeg(596, s[0], 8, s[1] - s[0], 18, WC));
  wallSeg(600, 226, 360, 8, 18, WC);
  Object.keys(DOORS).forEach(k => { const y = DOORS[k]; addBox(596, y - 29, 8, 3, 46, '#6b5538'); addBox(596, y + 26, 8, 3, 46, '#6b5538'); });

  // ----- kitchen (600..960 x 0..230)
  addBox(618, 10, 34, 34, 84, '#dfe4ea'); add(652 + 44 + 8, c => box(c, 640, 44, 3, 2, 26, '#8d949e', 30));
  addBox(660, 8, 200, 30, 36, '#8a6f55');
  add(790, (c, t) => {
    for (let i = 0; i < 6; i++) { const fx = 662 + i * 33; faceY(c, fx, 38, 31, 3, 31, 'rgba(255,255,255,.035)', 'rgba(0,0,0,.3)'); faceY(c, fx + 13, 38, 5, 19, 24, '#c9ced6'); }
    box(c, 660, 8, 200, 30, 3, '#ebe5da', 36);
    box(c, 722, 14, 40, 18, 1, '#aeb8c4', 39);
    box(c, 792, 12, 40, 20, 1, '#2b2f38', 39);
    [[800, 18], [824, 18], [800, 28], [824, 28]].forEach(b => { const p = P(b[0], b[1], 40.5); c.strokeStyle = '#555c68'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(p[0], p[1], 5, 2.2, 0, 0, 6.283); c.stroke(); });
    box(c, 846, 12, 18, 16, 22, '#2a3039', 39);
    drawStoveProps(c, Date.now());
  });
  add(560, c => box(c, 660, 0, 200, 16, 36, '#6f573f', 58));
  addBox(700, 110, 120, 36, 36, '#8a6f55'); add(700 + 60 + 110 + 18 + 0.5, c => box(c, 700, 110, 120, 36, 3, '#ebe5da', 36));
  [[716, 158], [762, 158], [808, 158]].forEach(p => add(p[0] + p[1] + 16, c => { box(c, p[0] + 5, p[1] + 5, 4, 4, 18, '#333'); box(c, p[0], p[1], 14, 14, 4, '#c75b4a', 18); }));
  addBox(860, 140, 70, 50, 4, '#a07c55', 26);
  add(1058, c => { [[864, 144], [921, 144], [864, 181], [921, 181]].forEach(p => box(c, p[0], p[1], 5, 5, 26, '#3a3f4a')); });
  [[840, 146], [840, 176], [938, 146], [938, 176]].forEach(p => add(p[0] + p[1] + 16, c => { box(c, p[0] + 5, p[1] + 5, 4, 4, 16, '#333'); box(c, p[0], p[1], 14, 14, 4, '#4f7fc4', 16); }));
  addBox(905, 14, 22, 22, 44, '#a9cbe8'); addPlant(930, 100, 1); addPlant(622, 190, 1);
  [[716, 158], [762, 158], [808, 158], [840, 146], [840, 176], [938, 146], [938, 176]].forEach(p => navAdd(p[0], p[1], 14, 14, 4));

  // ----- lounge (600..960 x 230..560)
  shadows.push([742, 236, 88, 14]); navAdd(742, 236, 88, 14, 8);
  add(1074, c => box(c, 742, 236, 88, 14, 22, '#5a4330'));
  add(1075, (c, t) => drawTV(c, t));
  addBox(860, 238, 56, 16, 74, '#6b4f35');
  add(888 + 254, c => { const cols = ['#c75b4a', '#3b82f6', '#e0a030', '#22a06b', '#8e6bd8']; for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) faceY(c, 863 + i * 8.6, 254, 6.5, 12 + r * 22, 28 + r * 22, cols[(i + r) % 5]); });
  addBox(745, 310, 50, 26, 10, '#6e5c46');
  addBox(700, 400, 130, 44, 16, '#8a4f64');
  add(765 + 422.5, c => { [743.3, 786.6].forEach(x => { const a = P(x, 400, 16), b = P(x, 438, 16); c.strokeStyle = 'rgba(40,10,25,.45)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }); [[705, 404, 36], [748, 404, 36], [791, 404, 34]].forEach(q => poly(c, [P(q[0], q[1], 16), P(q[0] + q[2], q[1], 16), P(q[0] + q[2], q[1] + 32, 16), P(q[0], q[1] + 32, 16)], 'rgba(255,255,255,.06)')); });
  add(765 + 444, c => box(c, 700, 438, 130, 10, 38, '#a2627b'));
  addBox(905, 360, 36, 36, 18, '#4f6d8a'); add(925 + 396, c => box(c, 905, 390, 36, 6, 36, '#5f7f9f'));
  shadows.push([790, 490, 110, 60]); navAdd(790, 490, 110, 60, 8);
  add(845 + 520 + 0.5, (c, t) => drawPool(c, t));
    addPlant(930, 520, 1); addPlant(620, 520, 1); addPlant(622, 262, 1);

  // ----- office
  addPlant(24, 24, 1); addPlant(560, 26, 1);
  shadows.push([SAFE.x, SAFE.y, SAFE.w, SAFE.d]); navAdd(SAFE.x, SAFE.y, SAFE.w, SAFE.d, 8);
  add(SAFE.x + SAFE.w / 2 + SAFE.y + SAFE.d / 2, (c, t) => drawSafe(c, t));
  addBox(500, 22, 50, 30, 26, '#cdd2da'); add(525 + 37, c => box(c, 506, 28, 38, 22, 12, '#eceff4', 26));
  order.forEach(id => {
    const a = agents.get(id), x = a.desk.x, y = a.desk.y;
    shadows.push([x, y, 90, 36]); navAdd(x, y, 90, 36, 8);
    add(x + 45 + y + 18, (c, t) => {
      box(c, x + 2, y + 2, 5, 32, 24, '#59606d'); box(c, x + 83, y + 2, 5, 32, 24, '#59606d');
      box(c, x, y, 90, 36, 4, '#caa574', 24);
      for (let k = 0; k < 5; k++) { const g0 = P(x + 3, y + 5 + k * 6.5, 28), g1 = P(x + 40 + noise(k, x) * 46, y + 5 + k * 6.5, 28); c.strokeStyle = 'rgba(110,70,30,.28)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(g0[0], g0[1]); c.lineTo(g1[0], g1[1]); c.stroke(); }
      box(c, x + 41, y + 22, 26, 9, 2, '#2a2f3a', 28);
      box(c, x + 8, y + 20, 6, 6, 7, '#eeeeee', 28);
      box(c, x + 74, y + 24, 5, 7, 2, '#2a2f3a', 28);
      monitor(c, x, y, isSit(a), t, kindFor(a), a.status !== 'working');
    });
    const sx = a.seat.x, sy = a.seat.y;
    add(sx + sy - 0.5, c => { box(c, sx - 10, sy - 10, 20, 20, 2, '#1b1f27', 0); box(c, sx - 2, sy - 2, 4, 4, 14, '#1b1f27', 2); box(c, sx - 9, sy - 9, 18, 18, 5, '#2d3340', 14); });
  });
  navBuild();
  buildStatic();
}

function drawFloor(c, r) {
  if (r.id === 'lounge') {
    const pw = 22, pl = 90;
    for (let j = 0; j * pw < r.h; j++) {
      const y = r.y + j * pw, d = Math.min(pw, r.h - j * pw), sh = noise(j, 3.3) * pl;
      for (let tx = -sh; tx < r.w; tx += pl) {
        const x0 = Math.max(0, tx), x1 = Math.min(r.w, tx + pl); if (x1 - x0 < 1) continue;
        const n = noise(tx / pl + 7, j), x = r.x + x0, w = x1 - x0;
        poly(c, [P(x, y), P(x + w, y), P(x + w, y + d), P(x, y + d)], shade('#a8794d', 0.86 + n * 0.26), 'rgba(40,20,5,.3)');
        c.strokeStyle = 'rgba(70,35,10,.17)'; c.lineWidth = 0.8;
        for (let k = 1; k <= 3; k++) { const yy = y + d * k / 4 + (noise(j + k, tx) - 0.5) * 2, a = P(x + w * 0.05, yy), b = P(x + w * (0.5 + noise(k, tx) * 0.45), yy); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
        poly(c, [P(x, y), P(x + w, y), P(x + w, y + d * 0.28), P(x, y + d * 0.28)], 'rgba(255,255,255,.04)');
      }
    }
    return;
  }
  const sw = r.id === 'office' ? 40 : 30, base = r.id === 'office' ? '#74839a' : '#e6dfd1';
  for (let ty = 0; ty < r.h; ty += sw) for (let tx = 0; tx < r.w; tx += sw) {
    const x = r.x + tx, y = r.y + ty, w = Math.min(sw, r.w - tx), d = Math.min(sw, r.h - ty);
    const n = noise(tx / sw + r.x, ty / sw + r.y);
    const col = (((tx / sw + ty / sw) | 0) % 2 ? shade(base, 0.95 + n * 0.04) : shade(base, 1.02 + n * 0.04));
    poly(c, [P(x, y), P(x + w, y), P(x + w, y + d), P(x, y + d)], col, r.id === 'office' ? 'rgba(10,18,34,.2)' : 'rgba(90,70,40,.22)');
    const a = P(x, y), b = P(x + w, y), e = P(x, y + d);
    c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 1; c.beginPath(); c.moveTo(e[0] + 0.5, e[1]); c.lineTo(a[0] + 0.5, a[1] + 0.5); c.lineTo(b[0], b[1] + 0.5); c.stroke();
    if (r.id === 'office') for (let k = 0; k < 4; k++) { const q = P(x + noise(tx + k, ty) * w, y + noise(ty, tx + k * 3) * d); c.fillStyle = k % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.08)'; c.fillRect(q[0], q[1], 1.3, 1); }
    else if (noise(tx, ty + 4) > 0.55) poly(c, [P(x + w * 0.1, y + d * 0.2), P(x + w * 0.6, y + d * 0.2), P(x + w * 0.4, y + d * 0.55), P(x + w * 0.05, y + d * 0.55)], 'rgba(255,255,255,.07)');
  }
}
function pill(c, text, x, y) {
  c.font = '600 11px system-ui, sans-serif'; const w = c.measureText(text).width + 16;
  rr(c, x - w / 2, y - 9, w, 18, 9); c.fillStyle = 'rgba(14,16,22,.62)'; c.fill();
  c.fillStyle = 'rgba(255,255,255,.8)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y + 0.5);
}
function buildStatic() {
  const c = bgc;
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  c.clearRect(0, 0, W, H);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a1f2b'); g.addColorStop(1, '#0e1016');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  poly(c, [P(960, 0, 0), P(960, 560, 0), P(960, 560, -12), P(960, 0, -12)], '#161a25');
  poly(c, [P(0, 560, 0), P(960, 560, 0), P(960, 560, -12), P(0, 560, -12)], '#1d2230');
  ROOMS.forEach(r => drawFloor(c, r));
  for (let y = 272; y < 384; y += 5) { [[684, 690], [880, 886]].forEach(q => { const a = P(q[0], y), b = P(q[1], y + 1); c.strokeStyle = 'rgba(224,206,170,.8)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }); }
  poly(c, [P(690, 268), P(880, 268), P(880, 386), P(690, 386)], '#3a5a82', 'rgba(255,255,255,.18)');
  poly(c, [P(700, 278), P(870, 278), P(870, 376), P(700, 376)], '#456a98', '#d8b86a');
  poly(c, [P(705, 283), P(865, 283), P(865, 371), P(705, 371)], null, 'rgba(216,184,106,.55)');
  for (let i = 0; i < 7; i++) { const cx = 722 + i * 22, cy = 327; poly(c, [P(cx, cy - 9), P(cx + 8, cy), P(cx, cy + 9), P(cx - 8, cy)], i % 2 ? '#5a82b3' : '#335681'); }
  poly(c, [P(785, 295), P(820, 327), P(785, 359), P(750, 327)], '#2f4d73', '#d8b86a'); poly(c, [P(785, 307), P(806, 327), P(785, 347), P(764, 327)], '#d8b86a'); poly(c, [P(785, 315), P(797, 327), P(785, 339), P(773, 327)], '#c5483f');

  Object.keys(DOORS).forEach(k => { const y = DOORS[k]; poly(c, [P(606, y - 20), P(640, y - 20), P(640, y + 20), P(606, y + 20)], '#5a4a36'); poly(c, [P(560, y - 20), P(594, y - 20), P(594, y + 20), P(560, y + 20)], '#5a4a36'); });
  shadows.forEach(s => poly(c, [P(s[0] + 3, s[1] + 3), P(s[0] + s[2] + 9, s[1] + 3), P(s[0] + s[2] + 9, s[1] + s[3] + 9), P(s[0] + 3, s[1] + s[3] + 9)], 'rgba(0,0,0,.2)'));
  [[70, 90], [250, 90], [430, 90]].forEach(w => poly(c, [P(w[0], 0), P(w[0] + w[1], 0), P(w[0] + w[1] + 70, 150), P(w[0] + 70, 150)], 'rgba(255,255,255,.07)'));
  box(c, 0, -8, 600, 8, 92, '#a3afc2'); box(c, 600, -8, 360, 8, 92, '#cdbb9f'); box(c, -8, 0, 8, 560, 92, '#95a2b8');
  [[70, 90], [250, 90], [430, 90]].forEach(w => {
    faceY(c, w[0], 0, w[1], 30, 76, '#5b4a35');
    const sky = c.createLinearGradient(0, P(w[0], 0, 76)[1], 0, P(w[0], 0, 30)[1]); sky.addColorStop(0, '#8fc8ff'); sky.addColorStop(1, '#e6f4ff');
    faceY(c, w[0] + 4, 0, w[1] - 8, 34, 72, sky); faceY(c, w[0] + w[1] / 2 - 1, 0, 2, 34, 72, '#5b4a35');
  });
  [[110, 90], [330, 90]].forEach(w => {
    faceX(c, 0, w[0], w[1], 30, 76, '#5b4a35');
    const sky = c.createLinearGradient(0, P(0, w[0], 76)[1], 0, P(0, w[0], 30)[1]); sky.addColorStop(0, '#8fc8ff'); sky.addColorStop(1, '#e6f4ff');
    faceX(c, 0, w[0] + 4, w[1] - 8, 34, 72, sky);
  });
  faceY(c, 520, 0, 60, 30, 74, '#e9ecef', '#555'); ['#f5b642', '#3ddc84', '#4b8df8', '#d9689a', '#f5b642', '#3ddc84'].forEach((col, i) => faceY(c, 526 + (i % 3) * 18, 0, 13, 58 - ((i / 3) | 0) * 18, 68 - ((i / 3) | 0) * 18, col));
  faceY(c, 880, 0, 60, 40, 72, '#c7b79c', 'rgba(0,0,0,.2)');
}

// ---------- agents ----------
const SPEED = 95;
let lastCookEnd = 0;
function endCook() { cook = null; lastCookEnd = Date.now(); }
function layoutDesks() {
  // up to 12 agents: 2 rows (original look); more: 3-4 rows so 20 desks still fit
  const n = order.length, rows = n <= 12 ? 2 : n <= 15 ? 3 : 4, cols = Math.max(1, Math.ceil(n / rows)), colW = 600 / cols, rowH = rows === 2 ? 240 : Math.floor(480 / (rows - 1));
  order.forEach((id, i) => {
    const a = agents.get(id), col = i % cols, row = Math.floor(i / cols);
    const dx = Math.round(colW * col + colW / 2 - 45), dy = 110 + row * rowH;
    a.desk = { x: dx, y: dy }; a.seat = { x: dx + 54, y: dy + 50 };
  });
}
function newAgent(s, i) {
  return { id: s.id, role: s.role, status: s.status, task: s.task, stage: s.stage, color: PALETTE[i % PALETTE.length], hair: HAIR[i % HAIR.length], kind: i % 3, lane: ((i % 5) - 2) * 6, waiting: false,
           x: 0, y: 0, tx: null, ty: null, path: [], mode: null, timer: 0, talk: null, bubble: null, delayed: null, turnTo: null, face: 1, look: 0, placed: false };
}
function isSit(a) { return a.mode === 'desk' && !a.path.length; }
const gates = {};
function releaseGates(a) { Object.keys(gates).forEach(g => { if (gates[g] && gates[g].id === a.id) gates[g] = null; }); }
function tryLock(g, a) {
  const h = gates[g];
  if (h && h.id !== a.id) {
    const o = agents.get(h.id), alive = o && o.path.some(w => w.gate === g) && Date.now() - h.t < 9000;
    if (alive) return false;
  }
  gates[g] = { id: a.id, t: Date.now() };
  return true;
}
function goto(a, tx, ty) { releaseGates(a); a.waiting = false; a.turnTo = null; a.tx = tx; a.ty = ty; a.path = expandPath(route(roomOf(a.x, a.y), roomOf(tx, ty), tx, ty, a.lane, a.y, a.x), a.x, a.y); }
function spotFree(a, x, y) {
  for (const b of agents.values()) {
    if (b === a || !b.placed) continue;
    const bx = b.tx != null ? b.tx : b.x, by = b.ty != null ? b.ty : b.y;
    if (Math.hypot(bx - x, by - y) < MINDIST + 10 || Math.hypot(b.x - x, b.y - y) < MINDIST + 10) return false;
  }
  return true;
}
function pickSpot(a) {
  if (!cook && Date.now() - lastCookEnd > 25000 && spotFree(a, COOK.x, COOK.y) && Math.random() < 0.3) {
    cook = { id: a.id, t0: 0 }; a.mode = 'cook'; goto(a, COOK.x, COOK.y); return;
  }
  if (Math.random() < 0.4) {
    const fp = PLAY.filter(p => spotFree(a, p[0], p[1]));
    if (fp.length) { const p = fp[Math.floor(Math.random() * fp.length)]; a.mode = 'play'; goto(a, p[0], p[1]); a.timer = 16 + Math.random() * 14; return; }
  }
  const keys = Object.keys(SPOTS); let s = null;
  for (let tries = 0; tries < 14; tries++) {
    const r = keys[Math.floor(Math.random() * keys.length)], p = SPOTS[r][Math.floor(Math.random() * SPOTS[r].length)];
    if (Math.hypot(p[0] - a.x, p[1] - a.y) < 40 || !spotFree(a, p[0], p[1])) continue;
    s = p; break;
  }
  a.mode = 'wander';
  if (!s) { a.tx = a.x; a.ty = a.y; a.timer = 3 + Math.random() * 3; return; }
  goto(a, s[0], s[1]); a.timer = 6 + Math.random() * 8;
}
function triggerTalk(e) {
  const a = agents.get(e.from), b = agents.get(e.to);
  if (!a || !b || !b.seat) return;
  if (cook && cook.id === a.id) endCook();
  a.talk = { text: e.text, reply: e.reply || '', to: e.to, until: null };
  a.mode = 'talk';
  goto(a, b.seat.x + 46, b.seat.y + 6);
}
function separate(a, dt) {
  if (isSit(a) || a.fireRole) return;
  agents.forEach(b => {
    if (b === a || !b.placed) return;
    let dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy);
    if (d >= MINDIST) return;
    if (d < 0.01) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d = Math.hypot(dx, dy); }
    const push = (MINDIST - d) * 8 * dt * (isSit(b) ? 1 : 0.5);
    a.x += dx / d * push; a.y += dy / d * push;
  });
  a.x = Math.max(8, Math.min(952, a.x)); a.y = Math.max(8, Math.min(552, a.y));
}
// ---------- joke: the slap ('chapalakh') ----------
// An agent walks up to another and comically slaps the back of their head: wind-up, hit, stars, 'Ouch!', laughter.
const SLAP_RE = /(чапал|чаплах|шлеп|подзатыл|лещ|затыл|хлопни|хлопок)/;
const SLAP_OUCH = ['Ouch!', 'Hey!', 'What for?!', 'My hair!', 'Oi!'];
function slapSpot(a, v) {
  const offs = [[-30, 4], [30, 4], [4, -30], [4, 30], [-26, -26], [26, 26], [-26, 26], [26, -26]];
  let best = null, bd = 1e9;
  offs.forEach(o => { const x = v.x + o[0], y = v.y + o[1]; if (navBlocked(x, y)) return; const d = Math.hypot(a.x - x, a.y - y); if (d < bd) { bd = d; best = { x, y }; } });
  return best || { x: v.x + 24, y: v.y };
}
function startSlap(ai, vi) {
  const a = agents.get(ai), v = agents.get(vi), now = Date.now();
  if (!a || !v || a === v || !a.placed || !v.placed) return false;
  if (cook && (cook.id === a.id)) endCook();
  a.talk = null; a.turnTo = null; a.ov = null; a.mode = 'ov'; a.ovGo = true; a.path = [];
  a.slap = { victim: vi, ph: 'go', t0: now, dest: null };
  a.bubble = { text: 'On my way!', until: now + 1500, kind: 'chat' };
  return true;
}
function slapStep(a, now) {
  const s = a.slap, v = agents.get(s.victim);
  if (!v) { a.slap = null; a.mode = null; return false; }
  a.mode = 'ov';
  if (s.ph === 'go') {
    if (!s.dest) { s.dest = slapSpot(a, v); goto(a, s.dest.x, s.dest.y); s.t0 = now; }
    if (Math.hypot(v.x - s.dest.x, v.y - s.dest.y) > 70 && now - s.t0 > 1500) { s.dest = null; return true; }
    if (!a.path.length) { s.ph = 'wind'; s.t0 = now; }
    else if (now - s.t0 > 25000) { a.slap = null; a.mode = null; a.bubble = { text: 'Cannot get there…', until: now + 2000, kind: 'chat' }; return false; }
    return true;
  }
  a.turnTo = { x: v.x, y: v.y };
  if (s.ph === 'wind') {
    if (Math.hypot(a.x - v.x, a.y - v.y) > 70) { s.ph = 'go'; s.dest = null; return true; }
    if (now - s.t0 > 480) {
      s.ph = 'hit'; s.t0 = now; v.hit = { t0: now };
      v.bubble = { text: SLAP_OUCH[Math.floor(Math.random() * SLAP_OUCH.length)], until: now + 2400, kind: 'chat' };
      a.bubble = { text: 'SMACK!', until: now + 1700, kind: 'chat' };
      if (!v.path.length) v.turnTo = { x: a.x, y: a.y };
    }
    return true;
  }
  if (s.ph === 'hit') { if (now - s.t0 > 520) { s.ph = 'laugh'; s.t0 = now; a.bubble = { text: 'Hehehe 😄', until: now + 1900, kind: 'chat' }; } return true; }
  if (now - s.t0 > 1900) { a.slap = null; a.mode = null; a.turnTo = null; return false; }
  return true;
}
// 'PM, tell the developer to come over and slap': who slaps whom
function parseFun(text, selectedId) {
  const ws = normWords(text), si = ws.findIndex(w => SLAP_RE.test(w));
  if (si < 0) return null;
  const names = []; ws.forEach((w, i) => { const id = agentOfWord(w); if (id) names.push({ id, i }); });
  const allN = names.map(n => n.id).filter((x, i, l) => l.indexOf(x) === i);
  if (!allN.length) return null;
  const before = names.filter(n => n.i < si), after = names.filter(n => n.i > si);
  let actor, victim;
  if (after.length) { victim = after[after.length - 1].id; actor = before.length ? before[before.length - 1].id : allN.find(x => x !== victim); }
  else if (allN.length >= 2) { actor = (before.length ? before[before.length - 1] : names[names.length - 1]).id; victim = allN.find(x => x !== actor); }
  else { actor = allN[0]; victim = actor !== 'pm' && order.includes('pm') ? 'pm' : null; }
  if (!actor && victim) actor = selectedId && selectedId !== victim && order.includes(selectedId) ? selectedId : order.find(x => x !== victim);
  if (!victim || victim === actor) victim = (selectedId && selectedId !== actor && order.includes(selectedId)) ? selectedId : order.find(x => x !== actor);
  if (!actor || !victim || actor === victim) return null;
  return { type: 'fun', fx: 'slap', actor, victim, text };
}
function runSlap(p) {
  const ok = startSlap(p.actor, p.victim);
  const roleOf = id => (agents.get(id) && agents.get(id).role) || id;
  setVoicePanel(ok ? '<div class="vt">' + esc(p.text) + '</div><div class="vtitle">Doing: ' + esc(roleOf(p.actor)) + ' goes to slap → ' + esc(roleOf(p.victim)) + '</div>' : '<div class="err">Could not do it: the agents are not in the office yet.</div>');
  setTimeout(() => { if (!listening) setVoicePanel(''); }, 4000);
  return ok;
}

// ---------- joke: firing an agent (cartoon, ~30 s) ----------
// A SWAT squad in black gear bursts in through the door, 'shoots' (cartoon muzzle flashes), tasers, punches and kicks the fired agent (cartoon ketchup),
// carries him to the window and throws him out. Colleagues only watch and comment.
let fx = null; const fxp = [], splats = [], tracers = [], fireDone = new Set();
const lerp = (a, b, u) => a + (b - a) * u, clamp01 = u => Math.max(0, Math.min(1, u));
function mkSwat(i, x, y) {
  const a = newAgent({ id: 'swat' + (i + 1), role: 'SWAT', status: 'working', task: '', stage: '' }, i);
  Object.assign(a, { swat: true, color: '#171a21', hair: '#0c0d10', kind: 2, x, y, tx: x, ty: y, placed: true, mode: 'ov', ovGo: true, fireRole: 'att', lane: (i - 1.5) * 5, speedMul: 2.1, face: 1 });
  agents.set(a.id, a); return a;
}
function startFire(id, t0) {
  const v = agents.get(id); if (!v || !v.placed) return;
  if (Date.now() - t0 > 12000) { v.hidden = true; v.fireRole = 'victim'; fireDone.add(id); return; } // page opened late: he is already gone
  const n = order.length, cols = Math.max(1, Math.ceil(n / 2)), colW = 600 / cols, GX = cols > 1 ? colW : 100, WC = [115, 295, 475];
  const wx = WC.reduce((b, w) => Math.abs(w - GX) < Math.abs(b - GX) ? w : b, WC[0]);
  const sw = [0, 1, 2, 3].map(i => mkSwat(i, 640 + (i % 2) * 14, DOORS.kitchen - 20 + i * 14));
  const by = [...agents.values()].filter(a => a !== v && a.placed && !a.swat && a.status === 'idle').slice(0, 3);
  fx = { id, t0, sw: sw.map(a => a.id), by: by.map(a => a.id), G: { x: GX, y: 235 }, WS: { x: GX, y: 46 }, wx, tS: null, said: {}, next: 0, role: v.role };
  if (cook && cook.id === v.id) endCook();
  v.talk = null; v.slap = null; v.ov = null; v.delayed = null; v.turnTo = null; v.mode = 'ov'; v.ovGo = true; v.fireRole = 'victim';
  fireDone.add(id);
}
function endFire() {
  if (!fx) return;
  const v = agents.get(fx.id); if (v) { v.hidden = true; v.fx = null; }
  fx.sw.forEach(i => agents.delete(i));
  fx = null; setTimeout(() => { if (!fx) { splats.length = 0; tracers.length = 0; } }, 9000);
}
function bleed(x, y, z, n, glass) {
  for (let i = 0; i < n; i++) { const an = Math.random() * 6.283, sp = 25 + Math.random() * 60; fxp.push({ x, y, z, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, vz: 60 + Math.random() * 90, glass: !!glass, r: glass ? 2 + Math.random() * 2.5 : 1.6 + Math.random() * 1.8 }); }
}
function fireStep(now) {
  if (!fx) return;
  const v = agents.get(fx.id), T = (now - fx.t0) / 1000;
  if (!v || T > 40) { endFire(); return; }
  const sw = fx.sw.map(i => agents.get(i)).filter(Boolean), by = fx.by.map(i => agents.get(i)).filter(Boolean), G = fx.G, WS = fx.WS;
  const say = (a, text, ms) => { if (a) a.bubble = { text, until: now + (ms || 1700), kind: 'chat' }; };
  const once = (k, f) => { if (!fx.said[k]) { fx.said[k] = 1; f(); } };
  const ring = (i, r) => { const an = i / Math.max(1, sw.length) * 6.283 + 0.6; return [Math.cos(an) * r, Math.sin(an) * r]; };
  const hitV = (z, n) => { bleed(v.x, v.y, z + Math.random() * 14, n || 6); v.hit = { t0: now }; if (splats.length < 80) splats.push({ x: v.x + (Math.random() - 0.5) * 36, y: v.y + (Math.random() - 0.5) * 26, r: 4 + Math.random() * 9, sd: Math.random() * 9 }); };
  const aim = a => { a.turnTo = { x: v.x, y: v.y }; };
  if (fx.tS === null) {
    once('walk', () => {
      goto(v, G.x, G.y); say(v, 'Меня вызвали? Иду…', 2600);
      sw.forEach((a, i) => { const o = ring(i, 40); goto(a, G.x + o[0], G.y + o[1]); a.gun = true; });
      by.forEach((a, i) => setTimeout(() => say(a, ['Это СВАТ?!', 'Ой-ой…', 'Кто-то попал…'][i % 3], 2200), 1800 + i * 500));
    });
    const arrived = !v.path.length && sw.every(a => !a.path.length);
    if ((T > 3.5 && arrived) || T > 9) {
      fx.tS = T; v.path = []; fx.c0 = { x: v.x, y: v.y };
      sw.forEach((a, i) => { const o = ring(i, 40); a.path = []; if (Math.hypot(a.x - (v.x + o[0]), a.y - (v.y + o[1])) > 30) { a.x = v.x + o[0]; a.y = v.y + o[1]; } });
    }
    return;
  }
  const ts = T - fx.tS;
  if (ts < 12) sw.forEach(aim);
  if (ts < 3) { // shooting
    sw.forEach(a => { a.gun = true; a.taser = false; });
    once('freeze', () => { say(sw[0], 'СТОЯТЬ! СВАТ!', 1800); say(v, 'Я же только таблицу заполнял!', 2000); });
    v.fx = { dx: Math.sin(now / 45) * (ts > 0.8 ? 3 : 0), dy: 0, z: 0, rot: 0 };
    if (ts > 0.8 && now > fx.next) {
      fx.next = now + 150;
      const a = sw[Math.floor(Math.random() * sw.length)];
      if (a) { a.flash = now + 90; tracers.push({ a: [a.x, a.y, 30], b: [v.x, v.y, 22 + Math.random() * 18], until: now + 90 }); }
      hitV(22, 5);
      if (Math.random() < 0.3) say(sw[Math.floor(Math.random() * sw.length)], 'ПАН! ПАН!', 700);
    }
  } else if (ts < 7) { // tasers
    sw.forEach(a => { a.gun = false; a.taser = true; });
    once('tz', () => { say(sw[1] || sw[0], 'Ща шокером!', 1500); });
    v.fx = { dx: Math.sin(now / 28) * 5, dy: 0, z: Math.abs(Math.sin(now / 60)) * 3, rot: 0 };
    if (now > fx.next) { fx.next = now + 260; if (Math.random() < 0.4) say(v, ['ЗЗЗЗЗ!', 'Бззз!!', 'Ай-ай-ай!'][Math.floor(Math.random() * 3)], 700); if (Math.random() < 0.5) bleed(v.x, v.y, 30, 3); }
  } else if (ts < 12) { // punches and kicks
    sw.forEach((a, i) => { a.gun = false; a.taser = false; if (i % 2) { a.punch = { off: i * 1.7 }; a.kick = null; } else { a.kick = { off: i * 1.1 }; a.punch = null; } });
    v.fx = { dx: Math.sin(now / 40) * 4, dy: 0, z: 0, rot: 0 };
    if (now > fx.next) {
      fx.next = now + 300; hitV(24, 6);
      say(v, ['Бам!', 'За что?!', 'Мама!', 'Ууух!', 'Я больше не буду!'][Math.floor(Math.random() * 5)], 900);
      if (Math.random() < 0.35) say(sw[Math.floor(Math.random() * sw.length)], ['БАМ!', 'ХА!', 'ПОЛУЧАЙ!', 'ЛЕЖАТЬ!'][Math.floor(Math.random() * 4)], 800);
    }
  } else if (ts < 14) { // falls
    sw.forEach(a => { a.punch = null; a.kick = null; a.taser = false; a.gun = false; });
    v.fx = { dx: 0, dy: 0, z: 0, rot: clamp01((ts - 12) / 1.1) * 1.5708 };
    once('fall', () => { say(v, 'Угх…', 1600); say(sw[0], 'Цель обезврежена.', 2000); });
  } else if (ts < 16) { // two take him by the ends
    const cA = sw[0], cB = sw[1];
    once('lift', () => { if (cA) { goto(cA, v.x + 16, v.y - 16); say(cA, 'Взяли!', 1500); } if (cB) { goto(cB, v.x - 16, v.y + 16); say(cB, 'Раз-два…', 1500); } });
    v.fx = { dx: 0, dy: 0, z: lerp(0, 24, clamp01((ts - 14.6) / 1.2)), rot: 1.5708 };
  } else if (ts < 22) { // carry to the window
    const u = (ts - 16) / 6, c = { x: lerp(fx.c0.x, WS.x, u), y: lerp(fx.c0.y, WS.y, u) };
    v.x = c.x; v.y = c.y; v.path = []; v.fx = { dx: 0, dy: 0, z: 24, rot: 1.5708 };
    const offs = [[16, -16], [-16, 16]];
    sw.slice(0, 2).forEach((a, i) => { a.path = []; a.x = c.x + offs[i][0]; a.y = c.y + offs[i][1]; a.walkFx = true; a.turnTo = { x: WS.x, y: -40 }; });
    sw.slice(2).forEach((a, i) => { a.path = []; a.walkFx = true; a.x = c.x + (i ? -34 : 34); a.y = c.y + (i ? 34 : -34); a.turnTo = { x: WS.x, y: -40 }; });
    by.forEach((a, i) => once('by' + i, () => say(a, ['Пока!', 'Счастливо!', 'Береги себя!'][i % 3], 2200)));
  } else if (ts < 25.4) { // swing and throw
    const offs = [[16, -16], [-16, 16]];
    sw.slice(0, 2).forEach((a, i) => { a.path = []; a.walkFx = false; a.x = WS.x + offs[i][0]; a.y = WS.y + offs[i][1]; a.turnTo = { x: fx.wx, y: -40 }; });
    sw.slice(2).forEach(a => { a.walkFx = false; a.turnTo = { x: fx.wx, y: -40 }; });
    v.x = WS.x; v.y = WS.y; v.path = [];
    if (ts < 23.1) {
      const w = Math.sin((ts - 22) * 9) * 0.35;
      v.fx = { dx: w * 40, dy: 0, z: 24 + Math.abs(w) * 14, rot: 1.5708 };
      once('c1', () => say(sw[0], 'Раз!', 800)); if (ts > 22.4) once('c2', () => say(sw[1] || sw[0], 'Два!', 800)); if (ts > 22.75) once('c3', () => say(sw[0], 'ТРИ!', 900));
    } else {
      const u = clamp01((ts - 23.1) / 2.0);
      v.x = lerp(WS.x, fx.wx, u); v.y = lerp(WS.y, -90, u);
      v.fx = { dx: 0, dy: 0, z: 24 + 95 * u * (1.25 - u), rot: 1.5708 + u * 14, alpha: u < 0.5 ? 1 : clamp01(1 - (u - 0.5) / 0.35) };
      once('scream', () => say(v, 'ААААААА!!!', 2200));
      if (u > 0.42) once('glass', () => bleed(fx.wx, 0, 52, 26, true));
      if (u >= 1) v.hidden = true;
    }
  } else if (ts < 29.5) { // SWAT leaves through the door
    v.hidden = true;
    once('leave', () => { sw.forEach((a, i) => { a.gun = false; a.walkFx = false; a.turnTo = null; goto(a, 640 + (i % 2) * 10, DOORS.kitchen - 14 + i * 10); }); say(sw[0], 'Чисто. Уходим.', 2400); by.forEach((a, i) => say(a, ['Фух…', 'Работаем дальше.', 'Ничего не видел.'][i % 3], 2600)); });
  } else endFire();
}
function drawSplats(c) {
  splats.forEach(s => {
    const p = P(s.x, s.y, 0), r = s.r;
    c.fillStyle = 'rgba(150,12,22,.85)'; c.beginPath(); c.ellipse(p[0], p[1], r, r * 0.5, 0, 0, 6.283); c.fill();
    c.fillStyle = 'rgba(196,22,34,.9)'; c.beginPath(); c.ellipse(p[0] - r * 0.15, p[1] - r * 0.1, r * 0.55, r * 0.26, 0, 0, 6.283); c.fill();
    for (let k = 0; k < 3; k++) { const an = s.sd + k * 2.1, dd = r * (1.2 + k * 0.25); c.fillStyle = 'rgba(150,12,22,.8)'; c.beginPath(); c.ellipse(p[0] + Math.cos(an) * dd, p[1] + Math.sin(an) * dd * 0.5, 1.8, 1, 0, 0, 6.283); c.fill(); }
  });
}
let fxLast = 0;
function drawFx(c, now) {
  const dt = Math.min(0.1, (now - (fxLast || now)) / 1000); fxLast = now;
  for (let i = fxp.length - 1; i >= 0; i--) {
    const q = fxp[i]; q.vz -= 260 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
    if (q.z <= 0) { if (!q.glass && splats.length < 100 && Math.random() < 0.5) splats.push({ x: q.x, y: q.y, r: 2 + Math.random() * 3, sd: Math.random() * 9 }); fxp.splice(i, 1); continue; }
    const p = P(q.x, q.y, q.z);
    c.fillStyle = q.glass ? 'rgba(190,230,255,.9)' : '#c8101f';
    if (q.glass) { c.beginPath(); c.moveTo(p[0], p[1] - q.r); c.lineTo(p[0] + q.r, p[1] + q.r); c.lineTo(p[0] - q.r, p[1] + q.r); c.closePath(); c.fill(); }
    else { c.beginPath(); c.arc(p[0], p[1], q.r, 0, 6.283); c.fill(); }
  }
  c.save(); c.lineCap = 'round';
  for (let i = tracers.length - 1; i >= 0; i--) { const t = tracers[i]; if (now > t.until) { tracers.splice(i, 1); continue; } const a = P(t.a[0], t.a[1], t.a[2]), b = P(t.b[0], t.b[1], t.b[2]); c.strokeStyle = '#ffe27a'; c.lineWidth = 2; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  if (fx && fx.tS !== null && fx.sw) {
    const v = agents.get(fx.id), ts = (now - fx.t0) / 1000 - fx.tS;
    if (v && ts >= 3 && ts < 7) fx.sw.map(i => agents.get(i)).filter(Boolean).forEach((a, k) => { // taser arcs
      const p0 = P(a.x, a.y, 26), p1 = P(v.x, v.y, 24 + (k % 2) * 8); c.strokeStyle = (now >> 6) % 2 ? '#8fd8ff' : '#ffffff'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(p0[0], p0[1]);
      for (let j = 1; j < 6; j++) { const u = j / 6; c.lineTo(lerp(p0[0], p1[0], u) + (Math.random() - 0.5) * 10, lerp(p0[1], p1[1], u) + (Math.random() - 0.5) * 10); } c.lineTo(p1[0], p1[1]); c.stroke();
    });
  }
  c.restore();
  if (fx) {
    c.save(); c.font = 'bold 15px system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = 'rgba(140,10,20,.88)';
    const label = 'УВОЛЬНЕНИЕ: ' + (fx.role || ''), w = c.measureText(label).width + 28;
    rr(c, W / 2 - w / 2, 10, w, 28, 8); c.fill(); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText(label, W / 2, 25); c.restore();
  }
}

function update(a, dt, now) {
  if (!a.placed) return;
  if (voiceHold && a.talk) { a.talk = null; a.turnTo = null; a.bubble = null; a.delayed = null; }
  if (!a.path.length) a.waiting = false;
  if (a.path.length) {
    const p = a.path[0], dx = p.x - a.x, dy = p.y - a.y, d = Math.hypot(dx, dy);
    let slow = 1, sx2 = 0, sy2 = 0;
    if (d > 0.01) {
      a.face = (dx + dy) >= 0 ? 1 : -1; a.look = (dx - dy) / d;
      agents.forEach(b => {
        if (b === a || !b.placed) return;
        const ox = b.x - a.x, oy = b.y - a.y, od = Math.hypot(ox, oy);
        if (od < MINDIST * 1.3 && (ox * dx + oy * dy) > 0) {
          slow = 0.35; const sg = (dx * oy - dy * ox) > 0 ? -1 : 1; sx2 += -dy / d * sg; sy2 += dx / d * sg;
        }
      });
    }
    const blocked = !!(p.gate && p.act === 'take' && d < (a.waiting ? 40 : 26) && !tryLock(p.gate, a));
    a.waiting = blocked;
    const st = SPEED * dt * slow * (voiceHold ? 1.9 : 1) * (a.speedMul || 1);
    if (blocked) { /* waiting for its turn */ }
    else if (d <= Math.max(st, a.path.length > 1 ? 9 : 3)) { if (a.path.length === 1) { a.x = p.x; a.y = p.y; } if (p.gate && p.act === 'free' && gates[p.gate] && gates[p.gate].id === a.id) gates[p.gate] = null; a.path.shift(); }
    else { a.x += dx / d * st + sx2 * 45 * dt; a.y += dy / d * st + sy2 * 45 * dt; }
  }
  separate(a, dt);
  if (a.bubble && now > a.bubble.until) a.bubble = null;
  if (a.delayed && now >= a.delayed.at) { a.bubble = { text: a.delayed.text, until: now + 4500, kind: a.delayed.kind }; a.delayed = null; }
  if (a.fireRole) return;
  if (a.slap && slapStep(a, now)) return;
  if (a.talk) {
    if (!a.path.length) {
      if (!a.talk.until) {
        a.talk.until = now + 5200; a.bubble = { text: a.talk.text, until: a.talk.until, kind: 'chat' };
        const b = agents.get(a.talk.to);
        if (b) { a.turnTo = { x: b.x, y: b.y }; if (a.talk.reply) { b.delayed = { text: a.talk.reply, at: now + 1800, kind: 'chat' }; b.turnTo = { x: a.x, y: a.y }; } }
      } else if (now > a.talk.until) { a.talk = null; a.mode = null; a.turnTo = null; }
    }
    return;
  }
  const want = voiceHold ? { k: 'desk' } : (a.ov && now < a.ov.until ? a.ov : null);
  if (a.ov && !voiceHold && now >= a.ov.until) { a.ov = null; if (a.mode === 'ov') a.mode = null; }
  if (want) {
    if (want.k === 'cook') {
      if (a.mode !== 'cook') { if (cook && cook.id !== a.id) endCook(); cook = { id: a.id, t0: 0 }; a.mode = 'cook'; goto(a, COOK.x, COOK.y); }
      else if (!a.path.length) {
        if (!cook || cook.id !== a.id) { a.ov = null; a.mode = null; }
        else { if (!cook.t0) cook.t0 = now; if (!cookInfo(now)) { endCook(); a.ov = null; a.mode = null; a.turnTo = null; } }
      }
      return;
    }
    if (cook && cook.id === a.id) endCook();
    if (want.k === 'spot') {
      if (a.mode !== 'ov' || !a.ovGo) { a.mode = 'ov'; a.ovGo = true; goto(a, want.x, want.y); }
      else if (!a.path.length && want.look) a.turnTo = want.look;
      return;
    }
    if (want.k === 'desk') { if (a.mode !== 'desk') { a.mode = 'desk'; goto(a, a.seat.x, a.seat.y); } return; }
    if (a.mode !== 'ov' || !a.ovGo) {
      a.mode = 'ov'; a.ovGo = true;
      const list = SPOTS[want.zone].slice().sort(() => Math.random() - 0.5), s = list.find(p => spotFree(a, p[0], p[1])) || list[0];
      goto(a, s[0], s[1]);
    }
    return;
  }
  if (a.status !== 'idle') {
    if (cook && cook.id === a.id) endCook();
    if (a.mode !== 'desk') { a.mode = 'desk'; goto(a, a.seat.x, a.seat.y); }
    return;
  }
  if (a.mode === 'cook') {
    if (!a.path.length) {
      if (!cook || cook.id !== a.id) { a.mode = null; return; }
      if (!cook.t0) cook.t0 = now;
      if (!cookInfo(now)) { endCook(); a.mode = null; a.turnTo = null; }
    }
    return;
  }
  if (a.mode === 'play' && !a.path.length) a.turnTo = POOL_C;
  if (a.mode === 'desk' || a.mode === null) pickSpot(a);
  else if (!a.path.length) { a.timer -= dt; if (a.timer <= 0) pickSpot(a); }
}

// ---------- character ----------
function limb(c, pts, col, w) {
  c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
  pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
  c.strokeStyle = '#0b0d12'; c.lineWidth = w + 2.4; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke();
}
function drawPerson(c, a, t) {
  if (a.hidden) return;
  const sit = isSit(a), walking = (a.path.length > 0 && !a.waiting) || !!a.walkFx, wall = Date.now();
  const ci = (a.mode === 'cook' && !walking && cook && cook.id === a.id) ? cookInfo(wall) : null;
  const derp = !!ci && (ci.name === 'derp' || ci.name === 'derp2');
  const [sx, sy0] = P(a.x, a.y, sit ? 15 : 0), fl = P(a.x, a.y, 0);
  const ph = t / (walking ? 115 : 700), bob = walking ? Math.abs(Math.sin(ph)) * 2.4 : 0;
  c.fillStyle = 'rgba(0,0,0,.34)'; c.beginPath(); c.ellipse(fl[0], fl[1] + 1, 14, 5.5, 0, 0, 6.283); c.fill();
  let face = a.face, look = a.look;
  if (sit) { face = -1; look = 0; }
  else if (ci) { face = derp ? 1 : -1; look = 0; }
  else if (!walking && a.turnTo) { const vx = a.turnTo.x - a.x, vy = a.turnTo.y - a.y, m = Math.hypot(vx, vy) || 1; face = (vx + vy) >= 0 ? 1 : -1; look = (vx - vy) / m; }
  else if (!walking) { face = 1; look = 0; }
  const slp = a.slap && a.slap.ph !== 'go' ? a.slap.ph : '', hq = a.hit ? 1 - (wall - a.hit.t0) / 1000 : 0;
  if (a.hit && hq <= 0) a.hit = null;
  const lau = slp === 'laugh' ? Math.abs(Math.sin(wall / 70)) * 2.2 : 0;
  const FX = a.fx || null;
  c.save(); c.translate(sx + (hq > 0 ? Math.sin(wall / 20) * 4 * hq : 0) + (FX ? FX.dx || 0 : 0), sy0 - bob - lau - (FX ? (FX.z || 0) * ZF : 0));
  if (FX && FX.rot) c.rotate(FX.rot); if (FX && FX.alpha != null) c.globalAlpha = FX.alpha;
  c.scale(0.9, 0.9 * (1 - 0.07 * Math.max(0, hq)));
  const shirt = a.color, pants = '#33405a', skin = '#f0c8a4', sw = walking ? Math.sin(ph) * 6 : 0;
  if (!sit) {
    limb(c, [[-4, -26], [-4 + sw * 0.6, -2 - (sw > 0 ? 2 : 0)]], pants, 7);
    const kq = a.kick ? Math.abs(Math.sin(wall / 120 + a.kick.off)) : 0;
    if (a.kick) limb(c, [[4, -26], [6 + 17 * kq, -26 + 22 * (1 - kq)]], pants, 7); else limb(c, [[4, -26], [4 - sw * 0.6, -2 - (sw < 0 ? 2 : 0)]], pants, 7);
    c.fillStyle = '#0f1116'; c.beginPath(); c.ellipse(-4 + sw * 0.6, -1, 5.5, 3.2, 0, 0, 6.283); c.fill(); c.beginPath(); if (a.kick) c.ellipse(6 + 17 * kq, -26 + 22 * (1 - kq), 5.5, 3.2, 0, 0, 6.283); else c.ellipse(4 - sw * 0.6, -1, 5.5, 3.2, 0, 0, 6.283); c.fill();
  } else {
    [-4, 4].forEach(x => limb(c, [[x, -3], [x + 9, -9], [x + 9, 13]], pants, 7));
  }
  const ty = sit ? -26 : -52;
  let lhS = null;
  if (sit) { const kk = a.status === 'working' ? Math.sin(t / 110) * 1.6 : 0, ll = 17 + kk * 0.9; lhS = arm(c, [-3, ty + 4], [-3 + 0.93 * ll, ty + 4 - 0.36 * ll], -1, shade(shirt, 0.7)); }
  const g = c.createLinearGradient(-11, 0, 11, 0); g.addColorStop(0, shade(shirt, 1.14)); g.addColorStop(1, shade(shirt, 0.74));
  rr(c, -11, ty, 22, 28, 7); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(8,10,16,.85)'; c.lineWidth = 1.4; c.stroke();
  const pool = !sit && !walking && isPlaying(a);
  let lh = [-12 - sw * 0.35, ty + 22], rh = [12 + sw * 0.35, ty + 22];
  if (sit) { const k = a.status === 'working' ? Math.sin(t / 110) * 1.6 : 0, k2 = a.status === 'working' ? Math.sin(t / 137 + 1) * 1.2 : 0; const l2 = 19.6 + k2 * 0.9; lh = [0, 0]; rh = [11 + 0.97 * l2, ty + 5 + 0.2 * l2]; }
  else if (pool) { const sh = POOL.shooter === a.id && POOL.st === 'strike' ? 2 : 0; lh = [8 + sh, ty + 8]; rh = [17 + sh, ty + 4]; }
  else if (ci) {
    const n = ci.name, p = ci.p;
    if (n === 'egg') { rh = p < 0.55 ? [13, ty - 6 + Math.sin(p * 38) * 1.5] : [13, ty + 10]; lh = [-11, ty + 14]; }
    else if (n === 'derp2') { lh = [-18, ty + 6]; rh = [18, ty + 6]; }
    else if (n === 'derp') { lh = [-13, ty + 22]; rh = [13, ty + 22]; }
    else if (n === 'flip') { rh = [14, ty + 8 - 7 * Math.abs(Math.sin(p * Math.PI * 2.5))]; lh = [-11, ty + 14]; }
    else if (n === 'burn') { rh = [15 + 7 * Math.sin(wall / 80), ty - 3]; lh = [-4, ty - 4]; }
    else if (n === 'take') { rh = [15, ty + 8 - p * 6]; lh = [9, ty + 12]; }
  }
  if (slp === 'wind') { rh = [15, ty - 18 + Math.sin(wall / 35) * 1.5]; lh = [-12, ty + 20]; }
  else if (slp === 'hit') { rh = [25, ty + 2]; lh = [-12, ty + 20]; }
  else if (slp === 'laugh') { lh = [-7, ty + 15]; rh = [7, ty + 15]; }
  if (a.gun || a.taser) { rh = [16, ty + 4]; lh = [9, ty + 6]; }
  else if (a.punch) { const kk = Math.abs(Math.sin(wall / 95 + a.punch.off)); rh = [11 + 13 * kk, ty + 6 - 5 * kk]; lh = [-12, ty + 20]; }
  lh = lhS || arm(c, [-11, ty + 5], lh, -1, shade(shirt, 0.82)); rh = arm(c, [11, ty + 5], rh, 1, shade(shirt, 0.82));
  disc(c, lh[0], lh[1], 2.7, skin); disc(c, rh[0], rh[1], 2.7, skin);
  if (a.gun || a.taser) { c.save(); c.translate(rh[0], rh[1]); const dr = face > 0 ? 1 : -1; c.fillStyle = a.taser ? '#e0b800' : '#0b0d12'; c.strokeStyle = '#000'; c.lineWidth = 0.8; c.fillRect(dr > 0 ? -2 : -11, -3, 13, 5); c.strokeRect(dr > 0 ? -2 : -11, -3, 13, 5); c.fillStyle = '#0b0d12'; c.fillRect(dr > 0 ? -1 : -3, 1, 4, 6);
    if (a.flash && wall < a.flash) { const tx = dr > 0 ? 13 : -13; c.fillStyle = '#fff3a0'; c.beginPath(); for (let k = 0; k < 8; k++) { const an = k * 0.785, r0 = k % 2 ? 4 : 9; c.lineTo(tx + Math.cos(an) * r0, -1 + Math.sin(an) * r0); } c.closePath(); c.fill(); c.fillStyle = '#ff9f1c'; c.beginPath(); c.arc(tx, -1, 3, 0, 6.283); c.fill(); }
    c.restore(); }
  if (a.punch) disc(c, rh[0], rh[1], 4.2, skin);
  if (a.swat) { c.fillStyle = '#e8ecf2'; c.font = 'bold 6px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('SWAT', 0, ty + 15); }
  if (ci && ci.name === 'egg') {
    if (ci.p < 0.55) { c.fillStyle = '#fdfdfb'; c.beginPath(); c.ellipse(rh[0], rh[1] - 4.5, 3, 4, 0, 0, 6.283); c.fill(); }
    else { const q = (ci.p - 0.55) / 0.45; c.globalAlpha = 1 - q * 0.7; [[-3, -1], [3, 1]].forEach((o, i) => { c.fillStyle = '#fdfdfb'; c.beginPath(); c.arc(rh[0] + o[0] + (i ? q * 6 : -q * 6), rh[1] + 2 + q * q * 38, 2.8, 3.14, 6.283); c.fill(); }); c.globalAlpha = 1; }
  }
  if (ci && ci.name === 'take' && ci.p > 0.15 && ci.p < 0.7) drawPan(c, rh[0] + 4, rh[1] - 2, null);
  c.fillStyle = skin; c.fillRect(-3, ty - 4, 6, 5);
  const hy = ty - 10, hg = c.createRadialGradient(-3, hy - 3, 2, 0, hy, 11); hg.addColorStop(0, '#f8dcc0'); hg.addColorStop(1, '#d9a982');
  c.fillStyle = hg; c.beginPath(); c.arc(0, hy, 9.5, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(8,10,16,.85)'; c.lineWidth = 1.2; c.stroke();
  if (face < 0) {
    c.fillStyle = a.hair; c.beginPath(); c.arc(0, hy - 0.5, 10, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(8,10,16,.6)'; c.lineWidth = 1; c.stroke();
    if (a.kind === 2) { c.fillStyle = '#222831'; c.beginPath(); c.arc(0, hy - 1, 10.8, 3.14, 6.283); c.closePath(); c.fill(); }
  } else {
    c.fillStyle = a.hair; c.beginPath(); c.arc(0, hy - 1, 10, 3.35, 6.08); c.lineTo(8, hy - 3); c.quadraticCurveTo(0, hy - 8, -8, hy - 3); c.closePath(); c.fill();
    if (a.kind === 2) { c.fillStyle = '#222831'; c.beginPath(); c.arc(0, hy - 2, 10.6, 3.14, 6.283); c.closePath(); c.fill(); c.fillStyle = '#12151b'; rr(c, -11, hy - 3.6, 22, 3.6, 1.6); c.fill(); }
    const ex = look * 2;
    if (derp) {
      const wob = Math.sin(wall / 120) * 1.4;
      disc(c, -3.8, hy + 0.5, 3.4, '#fff'); disc(c, 3.8, hy + 0.5, 3.4, '#fff');
      disc(c, -3.8 + wob, hy + 1.6, 1.3, '#111'); disc(c, 3.8 - wob, hy - 0.4, 1.3, '#111');
      c.fillStyle = '#5a1f1f'; c.beginPath(); c.ellipse(0, hy + 5.6, 2.6, 2, 0, 0, 6.283); c.fill();
    } else {
      disc(c, -3.6 + ex, hy + 0.5, 1.3, '#1a1d24'); disc(c, 3.6 + ex, hy + 0.5, 1.3, '#1a1d24');
      if (a.kind !== 0) { c.strokeStyle = 'rgba(120,60,50,.8)'; c.lineWidth = 1; c.beginPath(); c.arc(ex, hy + 4, 2.4, 0.2, 2.9); c.stroke(); }
    }
    if (a.kind === 0) {
      c.fillStyle = a.hair; c.globalAlpha = 0.9;
      c.beginPath(); c.arc(0, hy, 10, 0.25, 2.89); c.arc(0, hy - 0.5, 6.4, 2.89, 0.25, true); c.closePath(); c.fill();
      c.beginPath(); c.ellipse(0, hy + 9.4, 4.4, 2.4, 0, 0, 6.283); c.fill();
      c.beginPath(); c.ellipse(-2.7, hy + 3.2, 2.8, 1.15, 0.3, 0, 6.283); c.fill(); c.beginPath(); c.ellipse(2.7, hy + 3.2, 2.8, 1.15, -0.3, 0, 6.283); c.fill();
      c.globalAlpha = 1;
      c.fillStyle = derp ? '#5a1f1f' : '#c97b6f'; c.beginPath(); c.ellipse(0, hy + 6.3, derp ? 2.3 : 2.1, derp ? 1.8 : 0.95, 0, 0, 6.283); c.fill();
    }
    if (a.kind === 1) { c.strokeStyle = '#0f1116'; c.lineWidth = 1.2; c.beginPath(); c.arc(-3.6 + ex, hy + 0.5, 3, 0, 6.283); c.moveTo(7.6 + ex - 1, hy + 0.5); c.arc(3.6 + ex, hy + 0.5, 3, 0, 6.283); c.moveTo(-0.6 + ex, hy + 0.2); c.lineTo(0.6 + ex, hy + 0.2); c.stroke(); }
  }
  c.restore();
  if (hq > 0) {
    const htop = sy0 - bob + (ty - 20) * 0.9;
    c.save(); c.globalAlpha = Math.min(1, hq * 1.6); c.font = '12px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffd34d';
    for (let i = 0; i < 4; i++) { const ang = wall / 130 + i * 1.571; c.fillText('★', sx + Math.cos(ang) * 14, htop + 2 + Math.sin(ang) * 4.5); }
    if (wall - a.hit.t0 < 260) { c.strokeStyle = '#fff3b0'; c.lineWidth = 2; c.lineCap = 'round'; for (let i = 0; i < 7; i++) { const g2 = i * 0.9, r1 = 9 + (wall - a.hit.t0) / 12, r2 = r1 + 7; c.beginPath(); c.moveTo(sx + Math.cos(g2) * r1, htop + 12 + Math.sin(g2) * r1); c.lineTo(sx + Math.cos(g2) * r2, htop + 12 + Math.sin(g2) * r2); c.stroke(); } }
    c.restore();
  }
}

// ---------- name and speech bubbles ----------
function wrap(text, max) {
  const words = String(text).replace(/\s+/g, ' ').trim().split(' '), lines = [''];
  for (const w of words) {
    const cur = lines[lines.length - 1], nx = (cur + ' ' + w).trim();
    if (nx.length <= max) lines[lines.length - 1] = nx;
    else if (lines.length < 2) lines.push(w);
    else { lines[1] = lines[1].slice(0, max - 1) + '…'; break; }
  }
  lines.forEach((l, i) => { if (l.length > max) lines[i] = l.slice(0, max - 1) + '…'; });
  return lines;
}
function drawBubble(c, text, cx, bottom, kind, alpha) {
  const lines = wrap(text, 30);
  c.font = '12px system-ui, sans-serif';
  const w = Math.max.apply(null, lines.map(l => c.measureText(l).width)) + 18, h = lines.length * 15 + 10;
  const x = Math.min(Math.max(cx - w / 2, 6), W - w - 6), y = bottom - h - 7;
  c.save(); c.globalAlpha = alpha;
  rr(c, x, y, w, h, 8); c.fillStyle = kind === 'answer' ? '#dbe8ff' : '#fbfcfe'; c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 8; c.fill(); c.shadowBlur = 0;
  const tx = Math.min(Math.max(cx, x + 10), x + w - 10);
  c.beginPath(); c.moveTo(tx - 5, y + h - 0.5); c.lineTo(tx + 5, y + h - 0.5); c.lineTo(tx, y + h + 6); c.closePath(); c.fill();
  c.fillStyle = '#1b2030'; c.textAlign = 'center'; c.textBaseline = 'middle';
  lines.forEach((l, i) => c.fillText(l, x + w / 2, y + 5 + 7.5 + i * 15));
  c.restore();
}
function drawTag(c, a, wall) {
  const sit = isSit(a), [sx, sy] = P(a.x, a.y, sit ? 15 : 0), top = sy + (sit ? -46 : -72) * 0.9 - 9;
  c.font = '600 11px system-ui, sans-serif';
  const w = c.measureText(a.id).width + 30;
  rr(c, sx - w / 2, top - 9, w, 18, 9); c.fillStyle = 'rgba(12,14,20,.85)'; c.fill();
  c.strokeStyle = selected === a.id ? '#5b7cff' : 'rgba(255,255,255,.22)'; c.lineWidth = selected === a.id ? 2 : 1; c.stroke();
  disc(c, sx - w / 2 + 10, top, 4, STATUS_COLOR[a.status] || '#9aa3b2');
  c.fillStyle = '#eef2f8'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(a.id, sx - w / 2 + 19, top + 0.5);
  if (a.bubble) drawBubble(c, a.bubble.text, sx, top - 11, a.bubble.kind, Math.min(1, (a.bubble.until - wall) / 600));
  else if (pendingSet.has(a.id)) drawBubble(c, '…', sx, top - 11, 'answer', 1);
}

// ---------- frame ----------
const LABELS = [['OFFICE', 110, 538], ['KITCHEN', 930, 212], ['LOUNGE', 935, 300]];
let lastT = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
  const wall = Date.now();
  fireStep(wall);
  agents.forEach(a => update(a, dt, wall));
  poolUpdate(dt, wall);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(bg, 0, 0, W, H);
  const list = objs.slice();
  if (splats.length) list.push({ k: -1000, draw: c => drawSplats(c) });
  agents.forEach(a => { if (a.placed && !a.hidden) list.push({ k: a.x + a.y + (isSit(a) ? 0.5 : 0), draw: (c, t) => drawPerson(c, a, t) }); });
  list.sort((p, q) => p.k - q.k);
  list.forEach(o => o.draw(ctx, now));
  ctx.save(); ctx.globalAlpha = 0.7; LABELS.forEach(l => pill(ctx, l[0], ...P(l[1], l[2]))); ctx.restore();
  drawFx(ctx, wall);
  [...agents.values()].filter(a => a.placed && !a.hidden).sort((p, q) => p.y - q.y).forEach(a => drawTag(ctx, a, wall));
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.32)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  requestAnimationFrame(frame);
}

// ---------- data ----------
function applyData(d) {
  document.getElementById('demo').hidden = !d.demo;
  const cl = document.getElementById('cl');
  if (d.claude && cl) {
    cl.hidden = false;
    if (d.claude.state === 'ok') { cl.textContent = 'replies: claude'; cl.className = 'badge on'; cl.title = d.claude.bin + ' ' + (d.claude.note || ''); }
    else if (d.claude.state === 'checking') { cl.textContent = 'replies: checking…'; cl.className = 'badge'; }
    else { cl.textContent = 'replies: auto (no claude)'; cl.className = 'badge off'; cl.title = 'Start the server like this: CLAUDE_BIN=$(which claude) node office/server.js. Reason: ' + (d.claude.note || ''); }
  }
  const rb = document.getElementById('run'), rs = document.getElementById('runstop');
  if (rb && rs && d.runner) {
    const r = d.runner, n = r.running.length;
    rb.hidden = false; rb.style.cursor = 'pointer';
    rb.textContent = !r.enabled ? 'agents: paused' : n ? 'agents: working ' + n + ' (' + r.running.map(x => x.id).join(', ') + ')' : 'agents: waiting for tasks';
    rb.className = 'badge' + (r.enabled ? ' on' : ' off');
    rb.title = (r.enabled ? 'Autorun is on. Click to pause.' : 'Autorun is paused. Click to turn on.') + ' Roles: ' + (r.roles === 'all' ? 'all' : r.roles.join(', ')) + '. ' + r.running.map(x => x.id + ': ' + x.activity + ' [' + x.model + ', ' + x.sec + ' s]').join(' | ');
    rb.onclick = () => post('/api/runner', { enabled: !r.enabled }).catch(() => {});
    rs.hidden = !n;
    rs.onclick = () => { if (confirm('Stop all running agents and turn autorun off?')) post('/api/runner', { stop: 'all', enabled: false }).catch(() => {}); };
  }
  runningInfo = {}; if (d.runner) d.runner.running.forEach(x => { runningInfo[x.id] = x; });
  order = d.agents.map(s => s.id);
  d.agents.forEach((s, i) => {
    let a = agents.get(s.id);
    if (!a) { a = newAgent(s, i); agents.set(s.id, a); }
    a.role = s.role; a.voice = s.voice || []; a.status = s.status; a.task = s.task; a.stage = s.stage; a.updatedAt = s.updatedAt;
  });
  [...agents.keys()].forEach(id => { if (!order.includes(id) && !agents.get(id).swat) agents.delete(id); });
  layoutDesks();
  if (order.length !== lastCount) { lastCount = order.length; rebuildScene(); }
  agents.forEach(a => {
    if (a.placed) return;
    if (a.status !== 'idle') { a.x = a.seat.x; a.y = a.seat.y; a.mode = 'desk'; }
    else {
      const all = []; Object.keys(SPOTS).forEach(k => SPOTS[k].forEach(p => all.push(p)));
      all.sort(() => Math.random() - 0.5);
      const s = all.find(p => spotFree(a, p[0], p[1])) || all[0];
      a.x = s[0]; a.y = s[1]; a.mode = 'wander'; a.timer = 4 + Math.random() * 6;
    }
    a.tx = a.x; a.ty = a.y; a.placed = true;
  });
  { const fs0 = d.agents.find(x => x.firing); if (fs0 && !fx && !fireDone.has(fs0.id)) startFire(fs0.id, fs0.firing.t0); }
  if (d.stt) vStt = d.stt.engine;
  if (d.vault) { const ch = d.vault.state !== vault.state; vault = d.vault; if (ch && vaultOpen) { vEntries = null; renderVault(); } }
  chats = d.chats || {}; pendingSet = new Set(d.pending || []); events = d.events || [];
  const wall = Date.now();
  for (const e of events) { if (seenEv.has(e.id)) continue; seenEv.add(e.id); if (!first && wall - e.ts < 15000) triggerTalk(e); }
  Object.keys(chats).forEach(id => (chats[id] || []).forEach(m => {
    if (m.role !== 'agent' || seenMsg.has(m.id)) return;
    seenMsg.add(m.id);
    const a = agents.get(id);
    if (!first && a && wall - m.ts < 30000) a.bubble = { text: m.text, until: wall + 10000, kind: 'answer' };
  }));
  first = false;
  renderSide(); updateDetail();
}

// ---------- panel ----------
const listEl = document.getElementById('list'), detailEl = document.getElementById('detail');
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function ago(ts) {
  if (!ts) return 'no data';
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  return s < 60 ? s + ' s ago' : s < 3600 ? Math.round(s / 60) + ' min ago' : Math.round(s / 3600) + ' h ago';
}
function hm(ts) { return new Date(ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }); }
function renderSide() {
  listEl.innerHTML = '';
  order.forEach(id => {
    const a = agents.get(id), row = document.createElement('div');
    row.className = 'row' + (selected === id ? ' sel' : '');
    row.innerHTML = '<span class="dot" style="background:' + (STATUS_COLOR[a.status] || '#9aa3b2') + '"></span><div class="meta"><b>' + esc(id) + '</b><small>' + esc(a.role) + ' · ' + (STATUS_RU[a.status] || a.status) + '</small></div>';
    row.onclick = () => select(id);
    if (runningInfo[id] || a.status === 'working' || a.status === 'waiting') {
      // per-agent stop: works for a running agent AND for one that is waiting (yellow dot) or marked working without a live run:
      // kills its run if any, drops its unread tasks and sets it idle. Autorun and the other agents are not touched.
      const sb = document.createElement('button');
      sb.type = 'button'; sb.className = 'rstop'; sb.textContent = '■ Stop';
      const ri = runningInfo[id];
      sb.title = 'Stop ' + id + ' only' + (ri ? ' (running ' + ri.sec + ' s: ' + (ri.activity || '') + ')' : ' (status: ' + a.status + ')') + '. It gets up from the desk and its unread tasks are dropped. Other agents and autorun keep going.';
      sb.onclick = ev => { ev.stopPropagation(); if (confirm('Stop ' + id + '? ' + (ri ? 'Its current run will be killed. ' : '') + 'Its queued tasks are dropped and it goes idle. The others keep working.')) post('/api/runner', { halt: id }).catch(() => {}); };
      row.appendChild(sb);
    }
    listEl.appendChild(row);
  });
  if (agents.has('pm')) {
    const tr = document.createElement('div');
    tr.className = 'row' + (teamMode && selected === 'pm' ? ' sel' : '');
    tr.innerHTML = '<span class="dot" style="background:#5b7cff"></span><div class="meta"><b>👥 Whole team</b><small>tasks go through the PM, who assigns them</small></div>';
    tr.addEventListener('click', openTeam);
    listEl.appendChild(tr);
  }
  const vr = document.createElement('div');
  vr.className = 'row' + (vaultOpen ? ' sel' : '');
  vr.innerHTML = '<span class="dot" style="background:' + (vault.state === 'open' ? '#3ddc84' : vault.state === 'locked' ? '#e5483f' : '#f5b642') + '"></span><div class="meta"><b>🔐 Vault</b><small>' + (vault.state === 'open' ? 'unlocked' : vault.state === 'locked' ? 'locked' : 'not created') + '</small></div>';
  vr.addEventListener('click', openVault);
  listEl.appendChild(vr);
}
function openTeam() { if (!agents.has('pm')) return; saveDraft(); viewing = null; vaultOpen = false; selected = 'pm'; teamMode = true; buildDetail(); renderSide(); }
function select(id) { saveDraft(); viewing = null; vaultOpen = false; if (selected === id && teamMode) { teamMode = false; buildDetail(); renderSide(); return; } teamMode = false; selected = selected === id ? null : id; buildDetail(); renderSide(); }
let chatSig = '';
const INTENT_RU = { question: 'question', direction: 'direction', task: 'new task', pending: 'detecting type…' };
const HOW_RU = { ai: 'detected by AI', rule: 'by keywords', manual: 'chosen manually' };
let viewing = null, teamMode = false;
const drafts = {}, textDrafts = {}, modeDrafts = {};
const IMG_RE = /\.(png|jpe?g|gif|webp|bmp)$/i, VID_RE = /\.(mp4|webm|mov)$/i;
function fsize(n) { return n < 1024 ? n + ' B' : n < 1048576 ? Math.round(n / 1024) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; }
function curFiles() { return selected ? (drafts[selected] = drafts[selected] || []) : []; }
function saveDraft() {
  if (!selected) return;
  const t = document.getElementById('msg'), m = document.getElementById('mode');
  if (t) textDrafts[selected] = t.value;
  if (m) modeDrafts[selected] = m.value;
}
function buildDetail() {
  chatSig = '';
  if (vaultOpen) { renderVault(); return; }
  if (!selected) { detailEl.innerHTML = '<span class="kv">Click an agent in the office or in the list.</span>'; return; }
  detailEl.innerHTML = '<div class="dhead"><div><h2 id="dname"></h2><div class="kv" id="drole"></div></div><div class="dbtns"><button class="ghost" id="bNew" title="Save this chat to history and start a new one">New chat</button><button class="ghost" id="bHist">History</button><button class="ghost" id="bClear" title="Delete the conversation without saving">Clear</button></div></div>' +
    '<div class="hist" id="hist" hidden></div><div id="vbar"></div>' +
    '<div id="dstat"></div><div class="chat" id="chat"></div>' +
    '<div class="composer" id="comp"><div class="files" id="files"></div>' +
    '<textarea id="msg" rows="4" maxlength="4000" placeholder="Write a question, a direction or a new task. You can drop files here or paste a screenshot."></textarea>' +
    '<div class="crow"><button class="ghost" id="bAttach" type="button">📎 Attach</button>' +
    '<select id="mode"><option value="auto">Detect automatically</option><option value="question">It is a question</option><option value="direction">It is a direction</option><option value="task">It is a new task</option></select>' +
    '<button id="bSend" type="button">Send</button></div>' +
    '<input type="file" id="fileIn" multiple hidden></div>' +
    '<div class="hint">' + (teamMode ? 'Write tasks for the whole team here: only the PM replies and assigns them to the right agents, which spends fewer tokens.' : 'Until you give an explicit direction or a new task, the agent is not distracted from work: a separate helper answers questions.') + '</div>' +
    '<div class="err" id="derr"></div>';
  const msg = document.getElementById('msg'), mode = document.getElementById('mode'), comp = document.getElementById('comp'), fin = document.getElementById('fileIn');
  msg.value = textDrafts[selected] || '';
  mode.value = modeDrafts[selected] || 'auto';
  document.getElementById('bSend').addEventListener('click', sendMessage);
  document.getElementById('bAttach').addEventListener('click', () => fin.click());
  document.getElementById('bClear').addEventListener('click', clearChat);
  document.getElementById('bNew').addEventListener('click', newChat);
  document.getElementById('bHist').addEventListener('click', toggleHist);
  fin.addEventListener('change', () => { addFiles(Array.from(fin.files || [])); fin.value = ''; });
  msg.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } });
  msg.addEventListener('paste', e => {
    const fl = e.clipboardData && e.clipboardData.files ? Array.from(e.clipboardData.files) : [];
    if (fl.length) { e.preventDefault(); addFiles(fl); }
  });
  comp.addEventListener('dragover', e => { e.preventDefault(); comp.classList.add('drag'); });
  comp.addEventListener('dragleave', () => comp.classList.remove('drag'));
  comp.addEventListener('drop', e => {
    e.preventDefault(); comp.classList.remove('drag');
    addFiles(Array.from((e.dataTransfer && e.dataTransfer.files) || []));
  });
  renderFiles();
  updateDetail();
}
function addFiles(list) {
  if (!selected) return;
  const arr = curFiles();
  list.forEach(file => {
    if (arr.length >= 20) { setErr('No more than 20 files per message'); return; }
    const f = { name: file.name || 'file', size: file.size, pct: 0, id: null, err: '', thumb: (file.type || '').indexOf('image/') === 0 || IMG_RE.test(file.name || '') ? URL.createObjectURL(file) : '' };
    arr.push(f);
    upload(file, f, arr);
  });
  renderFiles();
}
function upload(file, f) {
  const xhr = new XMLHttpRequest();
  f.xhr = xhr;
  xhr.open('POST', '/api/upload?name=' + encodeURIComponent(f.name));
  xhr.setRequestHeader('X-Office', '1');
  xhr.upload.onprogress = e => { if (e.lengthComputable) { f.pct = Math.round(e.loaded * 100 / e.total); renderFiles(); } };
  xhr.onload = () => {
    let j = {}; try { j = JSON.parse(xhr.responseText); } catch (e) {}
    if (xhr.status === 200 && j.id) { f.id = j.id; f.pct = 100; } else f.err = j.error || 'error ' + xhr.status;
    renderFiles();
  };
  xhr.onerror = () => { f.err = 'no connection to the server'; renderFiles(); };
  xhr.send(file);
}
function renderFiles() {
  const el = document.getElementById('files');
  if (!el) return;
  const arr = curFiles();
  el.innerHTML = '';
  arr.forEach(f => {
    const c = document.createElement('div');
    c.className = 'chip' + (f.err ? ' bad' : '');
    c.innerHTML = (f.thumb ? '<img src="' + f.thumb + '" alt="">' : '<span class="ic">📄</span>') +
      '<span class="nm">' + esc(f.name) + '<small>' + fsize(f.size) + ' · ' + (f.err ? esc(f.err) : f.id ? 'uploaded' : f.pct + '%') + '</small></span><button class="x" type="button" title="Remove">×</button>';
    c.querySelector('.x').addEventListener('click', () => {
      if (f.xhr && !f.id && !f.err) { try { f.xhr.abort(); } catch (e) {} }
      const i = arr.indexOf(f); if (i >= 0) arr.splice(i, 1);
      renderFiles();
    });
    el.appendChild(c);
  });
  updateSendState();
}
function updateSendState() {
  const b = document.getElementById('bSend');
  if (!b) return;
  const up = curFiles().some(f => !f.id && !f.err), pend = pendingSet.has(selected);
  b.disabled = pend || up;
  b.textContent = up ? 'Uploading files…' : pend ? 'Agent is replying…' : 'Send';
}
function setErr(t) { const e = document.getElementById('derr'); if (e) e.textContent = t || ''; }
function fileLinks(m) {
  const fl = Array.isArray(m.files) ? m.files : [];
  if (!fl.length) return '';
  return '<div class="mfiles">' + fl.map(f => {
    const u = '/uploads/' + encodeURIComponent(f.id);
    return IMG_RE.test(f.id) ? '<a href="' + u + '" target="_blank" rel="noopener"><img class="thumb" src="' + u + '" alt="' + esc(f.name) + '"></a>'
      : '<a class="fchip" href="' + u + '" target="_blank" rel="noopener">' + (VID_RE.test(f.id) ? '🎬 ' : '📄 ') + esc(f.name) + ' · ' + fsize(f.size) + '</a>';
  }).join('') + '</div>';
}
function userMsgHtml(m) {
  const intent = m.intent || (m.kind === 'direction' ? 'direction' : 'question');
  const cls = intent === 'task' ? 'msg dir task' : intent === 'direction' ? 'msg dir' : 'msg me';
  let tag = INTENT_RU[intent] || intent;
  if (intent !== 'pending' && m.how && HOW_RU[m.how]) tag += ' (' + HOW_RU[m.how] + ')';
  if (m.team) tag += ' · to team';
  if (intent === 'direction' || intent === 'task') tag += ' · ' + (m.read ? 'read by agent' : 'queued');
  return '<div class="' + cls + '">' + (m.text ? esc(m.text) : '') + fileLinks(m) + '<small>' + hm(m.ts) + ' · ' + tag + '</small></div>';
}
function msgHtml(m) {
  return m.role === 'agent'
    ? '<div class="msg ag">' + esc(m.text) + '<small>' + hm(m.ts) + (m.via === 'status' ? ' · auto-reply from status' + (m.note ? ' (' + esc(String(m.note).slice(0, 140)) + ')' : '') : '') + '</small></div>'
    : userMsgHtml(m);
}
function updateDetail() {
  const a = selected && agents.get(selected);
  if (!a || !document.getElementById('dname')) return;
  document.getElementById('dname').textContent = teamMode ? '👥 Whole team → PM' : a.id;
  document.getElementById('drole').textContent = teamMode ? 'Only the PM replies and assigns tasks to agents' : a.role;
  document.getElementById('dstat').innerHTML = 'Status: <b>' + (STATUS_RU[a.status] || a.status) + '</b>' + (a.placed ? ' (' + ROOM_RU[roomOf(a.x, a.y)] + ')' : '') +
    '<br>Task: ' + (a.task ? esc(a.task) : '—') + '<br>Stage: ' + (a.stage ? esc(a.stage) : '—') + '<br><span class="kv">Updated: ' + ago(a.updatedAt) + '</span>';
  const comp = document.getElementById('comp'), vbar = document.getElementById('vbar');
  if (viewing && viewing.agent === a.id) {
    comp.style.display = 'none';
    const vs = 'v' + viewing.id;
    if (chatSig !== vs) {
      chatSig = vs;
      vbar.innerHTML = '<div class="vbar">Archive: <b>' + esc(viewing.title) + '</b><div class="vb"><button type="button" id="bRestore">Restore to work</button><button type="button" class="ghost" id="bCloseV">Close</button></div></div>';
      document.getElementById('bRestore').addEventListener('click', restoreView);
      document.getElementById('bCloseV').addEventListener('click', closeView);
      const el0 = document.getElementById('chat');
      el0.innerHTML = viewing.messages.map(msgHtml).join('');
      el0.scrollTop = 0;
    }
    return;
  }
  comp.style.display = '';
  if (vbar.innerHTML) { vbar.innerHTML = ''; chatSig = ''; }
  const msgs = chats[a.id] || [], pend = pendingSet.has(a.id);
  updateSendState();
  const sig = JSON.stringify(msgs.map(m => [m.id, m.read, m.intent, m.how])) + pend;
  if (sig === chatSig) return;
  chatSig = sig;
  const el = document.getElementById('chat');
  el.innerHTML = msgs.map(msgHtml).join('') + (pend ? '<div class="msg ag">typing…</div>' : '');
  el.scrollTop = el.scrollHeight;
}
async function sendMessage() {
  if (!selected) return;
  const msg = document.getElementById('msg'), mode = document.getElementById('mode'), text = msg.value.trim(), arr = curFiles();
  if (arr.some(f => !f.id && !f.err)) { setErr('Wait until the files finish uploading'); return; }
  const ok = arr.filter(f => f.id);
  if (!text && !ok.length) return;
  setErr('');
  { const fn = parseFun(text, selected); if (fn && !ok.length && runSlap(fn)) { msg.value = ''; textDrafts[selected] = ''; return; } }
  const agent = selected;
  try {
    const r = await fetch('/api/message', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Office': '1' },
      body: JSON.stringify({ agent, text, mode: mode.value, team: teamMode && agent === 'pm', files: ok.map(f => ({ id: f.id, name: f.name })) }) });
    if (!r.ok) { const j = await r.json().catch(() => ({})); setErr(j.error || 'error ' + r.status); return; }
    msg.value = ''; textDrafts[agent] = ''; modeDrafts[agent] = 'auto'; mode.value = 'auto';
    drafts[agent] = []; renderFiles();
  } catch (e) { setErr('no connection to the server'); }
}
async function post(p, body) {
  const r = await fetch(p, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Office': '1' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'error ' + r.status);
  return j;
}
async function getJson(p) {
  const r = await fetch(p), j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'error ' + r.status);
  return j;
}
async function newChat() {
  if (!selected) return;
  try { await post('/api/archive/new', { agent: selected }); viewing = null; chatSig = ''; setErr(''); loadHist(); }
  catch (e) { setErr(e.message); }
}
function toggleHist() {
  const h = document.getElementById('hist');
  h.hidden = !h.hidden;
  if (!h.hidden) loadHist();
}
async function loadHist() {
  const h = document.getElementById('hist');
  if (!h || h.hidden || !selected) return;
  const agent = selected;
  try {
    const j = await getJson('/api/archives?agent=' + encodeURIComponent(agent));
    if (selected !== agent) return;
    h.innerHTML = j.items.length ? '' : '<div class="kv">No saved chats yet. The "New chat" button saves the current one.</div>';
    j.items.forEach(it => {
      const row = document.createElement('div');
      row.className = 'hit';
      row.innerHTML = '<div class="ht"><b>' + esc(it.title) + '</b><small>' + new Date(it.ts).toLocaleString('en-GB') + ' · messages: ' + it.count + '</small></div><button type="button" class="ghost o">Open</button><button type="button" class="ghost d" title="Delete from history">×</button>';
      row.querySelector('.o').addEventListener('click', () => openArchive(it.id));
      row.querySelector('.d').addEventListener('click', () => delArchive(it));
      h.appendChild(row);
    });
  } catch (e) { setErr(e.message); }
}
async function openArchive(id) {
  const agent = selected;
  try {
    const x = await getJson('/api/archive?agent=' + encodeURIComponent(agent) + '&id=' + encodeURIComponent(id));
    if (selected !== agent) return;
    viewing = { agent, id: x.id, title: x.title, messages: x.messages || [] }; chatSig = ''; setErr(''); updateDetail();
  } catch (e) { setErr(e.message); }
}
function closeView() { viewing = null; chatSig = ''; updateDetail(); }
async function restoreView() {
  if (!viewing) return;
  try { await post('/api/archive/restore', { agent: viewing.agent, id: viewing.id }); viewing = null; chatSig = ''; setErr(''); loadHist(); updateDetail(); }
  catch (e) { setErr(e.message); }
}
async function delArchive(it) {
  if (!confirm('Delete the saved chat "' + it.title + '" forever?')) return;
  try {
    await post('/api/archive/delete', { agent: selected, id: it.id });
    if (viewing && viewing.id === it.id) closeView();
    loadHist();
  } catch (e) { setErr(e.message); }
}
async function clearChat() {
  if (!selected) return;
  if (!confirm('Delete the current conversation with agent "' + selected + '" WITHOUT saving? (To save it, press "New chat".) Unprocessed directions stay in the queue.')) return;
  try {
    const r = await fetch('/api/clear', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Office': '1' }, body: JSON.stringify({ agent: selected }) });
    if (!r.ok) { const j = await r.json().catch(() => ({})); setErr(j.error || 'error ' + r.status); }
  } catch (e) { setErr('no connection to the server'); }
}

let vaultOpen = false, vEntries = null, vLog = [], vEditing = null;
function openVault() { saveDraft(); viewing = null; selected = null; vaultOpen = true; vEntries = null; vEditing = null; renderSide(); renderVault(); }
function vErr(t) { const e = document.getElementById('verr'); if (e) e.textContent = t || ''; }
function pwField(id, label) { return '<label class="vl" for="' + id + '">' + label + '</label><input class="vin" type="password" id="' + id + '" autocomplete="off">'; }
function renderVault() {
  if (!vaultOpen) return;
  const st = vault.state;
  if (st === 'none') {
    detailEl.innerHTML = '<h2>🔐 Vault</h2><div class="kv">Logins and passwords are stored here. For each entry you choose which agents may see it.</div>' +
      pwField('vp1', 'Choose a master password (at least 8 characters)') + pwField('vp2', 'Repeat the master password') +
      '<button id="vGo" type="button" class="vbtn">Create vault</button><div class="hint">The master password is never stored and cannot be recovered. If you forget it, you will have to enter the credentials again. Everything is kept encrypted in the workspace/vault folder.</div><div class="err" id="verr"></div>';
    const go = async () => {
      const p1 = document.getElementById('vp1').value, p2 = document.getElementById('vp2').value;
      if (p1.length < 8) return vErr('At least 8 characters');
      if (p1 !== p2) return vErr('Passwords do not match');
      try { await post('/api/vault/setup', { password: p1 }); } catch (e) { vErr(e.message); }
    };
    document.getElementById('vGo').addEventListener('click', go);
    document.getElementById('vp2').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    return;
  }
  if (st === 'locked') {
    detailEl.innerHTML = '<h2>🔐 Vault locked</h2><div class="kv">While it is locked, agents cannot get any credentials.</div>' + pwField('vp1', 'Master password') +
      '<button id="vGo" type="button" class="vbtn">Unlock</button><div class="err" id="verr"></div>';
    const go = async () => { try { await post('/api/vault/unlock', { password: document.getElementById('vp1').value }); } catch (e) { vErr(e.message); } };
    document.getElementById('vGo').addEventListener('click', go);
    document.getElementById('vp1').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    document.getElementById('vp1').focus();
    return;
  }
  if (!vEntries) { loadVault(); detailEl.innerHTML = '<h2>🔐 Vault</h2><div class="kv">Loading…</div>'; return; }
  if (vEditing) return renderVaultForm();
  detailEl.innerHTML = '<div class="dhead"><h2>🔐 Vault unlocked</h2><div class="dbtns"><button class="ghost" id="vAdd" type="button">+ Entry</button><button class="ghost" id="vLock" type="button">Lock vault</button></div></div>' +
    '<div class="kv">Agents only see entries they were given access to. The vault locks itself after 15 minutes without use.</div><div class="hist" id="vlist" style="max-height:none"></div>' +
    '<h3 class="vh">Access log</h3><div class="vlog" id="vlog"></div><div class="err" id="verr"></div>';
  const list = document.getElementById('vlist');
  vEntries.forEach(e => {
    const row = document.createElement('div');
    row.className = 'hit';
    const who = e.allow.length ? 'visible to: ' + e.allow.join(', ') : 'nobody can see it';
    row.innerHTML = '<div class="ht"><b>' + esc(e.name) + '</b><small>' + esc(who) + (e.password ? '' : ' · empty') + '</small></div><button type="button" class="ghost o">Edit</button>';
    row.querySelector('.o').addEventListener('click', () => { vEditing = JSON.parse(JSON.stringify(e)); renderVault(); });
    list.appendChild(row);
  });
  document.getElementById('vlog').innerHTML = vLog.length ? vLog.map(l => '<div>' + hm(l.ts) + ' · ' + esc(l.ev === 'read' ? (l.agent + ' → ' + (l.entry || '?') + (l.ok ? '' : ' (denied: ' + (l.why || '') + ')')) : ({ create: 'vault created', unlock: 'vault unlocked', 'unlock-fail': 'wrong password', save: 'saved: ' + (l.entry || ''), delete: 'deleted: ' + (l.entry || '') }[l.ev] || l.ev)) + '</div>').join('') : '<div class="kv">Empty so far.</div>';
  document.getElementById('vAdd').addEventListener('click', () => { vEditing = { id: '', name: '', url: '', login: '', password: '', note: '', allow: [] }; renderVault(); });
  document.getElementById('vLock').addEventListener('click', async () => { try { await post('/api/vault/lock', {}); } catch (e) { vErr(e.message); } });
}
async function loadVault() {
  try { const j = await post('/api/vault/entries', {}); vEntries = j.entries; vLog = j.log || []; renderVault(); }
  catch (e) { if (vault.state === 'open') { detailEl.innerHTML = '<h2>🔐 Vault</h2><div class="err">' + esc(e.message) + '</div>'; } }
}
function renderVaultForm() {
  const e = vEditing, isNew = !e.id;
  detailEl.innerHTML = '<h2>' + (isNew ? 'New entry' : 'Entry: ' + esc(e.name)) + '</h2>' +
    '<label class="vl" for="fn">Name</label><input class="vin" id="fn" list="vnames" maxlength="80" autocomplete="off"><datalist id="vnames"><option value="Shopify (admin)"><option value="Facebook / Meta"><option value="Instagram"><option value="DSers"><option value="Google"><option value="TikTok"></datalist>' +
    '<label class="vl" for="fu">Login URL</label><input class="vin" id="fu" maxlength="300" autocomplete="off" placeholder="https://...">' +
    '<label class="vl" for="fl">Login</label><input class="vin" id="fl" maxlength="300" autocomplete="off">' +
    '<label class="vl" for="fp">Password</label><div class="inrow"><input class="vin" type="password" id="fp" maxlength="500" autocomplete="new-password"><button type="button" class="ghost" id="fshow" style="flex:none">show</button></div>' +
    '<label class="vl" for="fno">Note (for example, where the 2FA code is kept)</label><textarea id="fno" rows="2" maxlength="1000"></textarea>' +
    '<div class="vl">Which agents may see this</div><div class="allow" id="fa"></div>' +
    '<div class="crow"><button type="button" id="fsave">Save</button><button type="button" class="ghost" id="fcancel">Cancel</button>' + (isNew ? '' : '<button type="button" class="ghost" id="fdel">Delete</button>') + '</div><div class="err" id="verr"></div>';
  document.getElementById('fn').value = e.name; document.getElementById('fu').value = e.url; document.getElementById('fl').value = e.login;
  document.getElementById('fp').value = e.password; document.getElementById('fno').value = e.note;
  const fa = document.getElementById('fa');
  order.forEach(id => {
    const l = document.createElement('label'); l.className = 'ck';
    l.innerHTML = '<input type="checkbox" value="' + esc(id) + '"' + (e.allow.includes(id) ? ' checked' : '') + '> ' + esc(id) + ' <small>' + esc(agents.get(id).role) + '</small>';
    fa.appendChild(l);
  });
  document.getElementById('fshow').addEventListener('click', ev => { const p = document.getElementById('fp'); p.type = p.type === 'password' ? 'text' : 'password'; ev.target.textContent = p.type === 'password' ? 'show' : 'hide'; });
  document.getElementById('fcancel').addEventListener('click', () => { vEditing = null; renderVault(); });
  document.getElementById('fsave').addEventListener('click', async () => {
    const entry = { id: e.id, name: document.getElementById('fn').value, url: document.getElementById('fu').value, login: document.getElementById('fl').value,
      password: document.getElementById('fp').value, note: document.getElementById('fno').value, allow: Array.from(fa.querySelectorAll('input:checked')).map(x => x.value) };
    try { await post('/api/vault/save', { entry }); vEditing = null; vEntries = null; renderVault(); } catch (er) { vErr(er.message); }
  });
  const del = document.getElementById('fdel');
  if (del) del.addEventListener('click', async () => {
    if (!confirm('Delete the entry "' + e.name + '" from the vault?')) return;
    try { await post('/api/vault/delete', { id: e.id }); vEditing = null; vEntries = null; renderVault(); } catch (er) { vErr(er.message); }
  });
}

// ---------- voice (the owner speaks Russian: all voice regexes stay Russian) ----------
const WORDS_ALL = /^(все|всем|всех|каждый|команда|команду|ребята|ребят|парни|парней)$/;
const STEMS = { researcher: ['ресерч', 'исследов', 'анали'], designer_organic: ['органик'], designer_meta: ['дизайнер мета', 'мета дизай'], developer: ['девел', 'разра'], smm: ['смм'], meta_ads: ['таргет', 'медиабай', 'реклам'], photojournalist: ['фотожур', 'фотогр'], critic: ['крити'], scaler: ['масшта', 'страте'], pm: [] };
const PM_WORDS = /^(пм|пма|пму|пме|пмом|пэм|пэма|пэму|проджект|проджекту|продакт)$/;
function normWords(t) { return t.toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}-]+/gu, ' ').trim().split(/\s+/).filter(Boolean); }
function agentOfWord(w) {
  for (const id of order) {
    if (w === id) return id;
    const st = (STEMS[id] || []).slice();
    const r = (agents.get(id).role || '').toLowerCase().replace(/ё/g, 'е').split(/\s+/)[0];
    if (r && r.length >= 5) st.push(r.slice(0, 5));
    (agents.get(id).voice || []).forEach(v => { if (v.length >= 4) st.push(v.slice(0, Math.max(4, Math.min(5, v.length)))); });
    if (id === 'pm' && PM_WORDS.test(w)) return id;
    if (st.some(s => w.startsWith(s))) return id;
  }
  return null;
}
const TASKY = /(найди|найти|создай|создать|напиши|добавь|проанализ|подготов|собери(?!сь|тесь)|запусти|настрой|сгенер|загрузи|сделай товар|монтируй|смонтируй|задача)/;
const MOVE_VERB = /(иди|идите|пойд|пошли|сядь|сядьте|сесть|садись|садитесь|перейд|собер|собра|собир|бегом|быстро|пусть|вернись|вернитесь|приготов|готовь|отдохн|отдыха|погуляй|гуляй|поиграй|поигра|играй|сыгра|выйд|идем|встан|встат|подой|подход|стано|стой|стоя|ждите|двиг|отправ|направ|подтян|бегите|беги|шагай|ступай)/;
const PREP = /^(к|ко|у|около|возле|рядом|близ|вокруг|поближе|перед|напротив)$/;
const PLAY_VERB = /(играт|играй|сыгра|поигра|катай|катать|кием|партию|партейку)/;
function centroid(ids) {
  const l = (ids.length ? ids : order).map(id => agents.get(id)).filter(a => a && a.placed);
  if (!l.length) return { x: 300, y: 260 };
  return { x: l.reduce((s, a) => s + a.x, 0) / l.length, y: l.reduce((s, a) => s + a.y, 0) / l.length };
}
function agentDest(ws) {
  for (let i = 0; i < ws.length - 1; i++) {
    if (!PREP.test(ws[i]) && !(ws[i] === 'с' && i > 0 && PREP.test(ws[i - 1]))) continue;
    const id = agentOfWord(ws[i + 1]); if (id) return { id, at: i + 1 };
  }
  return null;
}
function windowIdx(j, cen) {
  if (/кухн/.test(j)) return 'k';
  if (/(лев|перв)/.test(j)) return 0;
  if (/(прав|последн|дальн)/.test(j)) return 4;
  if (/(центр|средн)/.test(j)) return 2;
  if (/втор/.test(j)) return 1;
  if (/трет/.test(j)) return 2;
  if (/четв/.test(j)) return 3;
  if (/пят/.test(j)) return 4;
  const pool = /крайн/.test(j) ? [0, 4] : [0, 1, 2, 3, 4];
  let best = pool[0], bd = 1e9;
  pool.forEach(i => { const d = Math.hypot(WIN[i].at[0] - cen.x, WIN[i].at[1] - cen.y); if (d < bd) { bd = d; best = i; } });
  return best;
}
// what exactly is said about a place in one phrase
function findPlace(ws, cen) {
  const j = ' ' + ws.join(' ') + ' ';
  const dest = agentDest(ws);
  if (dest) return { cmd: 'place', place: { t: 'agent', id: dest.id }, label: 'to ' + dest.id, dest: dest.id };
  if (/ (окн|окон|окош)/.test(j)) { const idx = windowIdx(j, cen); return { cmd: 'place', place: { t: 'win', idx }, label: idx === 'k' ? 'к окну на кухне' : 'к окну №' + (idx + 1) + ' (' + WIN_WORD[idx] + ')' }; }
  for (const k of LMK_ORDER) {
    if (LMK[k].re.test(j)) {
      const play = k === 'pool' && PLAY_VERB.test(j);
      return { cmd: 'place', place: { t: 'lm', id: k, play }, label: play ? 'play pool' : LMK[k].label };
    }
  }
  if (/ (вольно|свободны|свободен|гуляйте|разойдись|разойдитесь|отбой|как обычно) /.test(j)) return { cmd: 'free' };
  if (/(приготов|готовить|готовь|яичниц|поварить)/.test(j)) return { cmd: 'cook' };
  if (/кухн/.test(j)) return { cmd: 'kitchen' };
  if (/(отдых|игров|лаунж|гостин|поигра|отдохн|расслаб)/.test(j)) return { cmd: 'lounge' };
  if (/(рабоч|комп|стол|ноут|офис|по местам|места)/.test(j)) return { cmd: 'desk' };
  return null;
}
function clauseSplit(text) {
  const toks = text.toLowerCase().replace(/ё/g, 'е').match(/[\p{L}\p{N}-]+|[,.;!?]/gu) || [];
  const out = []; let cur = [];
  const push = () => { if (cur.length) out.push(cur); cur = []; };
  toks.forEach((tk, i) => {
    if (/^[,.;!?]$/.test(tk)) { push(); return; }
    if (/^(потом|затем|после|также)$/.test(tk) || (tk === 'а' && cur.length)) { push(); return; }
    // a new name / 'all' after a place was already named = a new phrase
    if (cur.length && (agentOfWord(tk) || WORDS_ALL.test(tk))) {
      const last = cur[cur.length - 1];
      if (!PREP.test(last) && last !== 'с' && !/^(и|или)$/.test(last) && findPlace(cur, { x: 300, y: 260 })) push();
    }
    cur.push(tk);
  });
  push(); return out;
}
function parseVoice(text, selectedId) {
  const fun = parseFun(text, selectedId); if (fun) return fun;
  const ws = normWords(text), joined = ' ' + ws.join(' ') + ' ';
  const hasMove = MOVE_VERB.test(joined);
  const cmds = [];
  if (ws.length <= 26 && !TASKY.test(joined)) {
    const clauses = clauseSplit(text);
    let pend = [], pendAll = false, prev = null;
    const globalNames = []; ws.forEach(w => { const id = agentOfWord(w); if (id && !globalNames.includes(id)) globalNames.push(id); });
    clauses.forEach(cl => {
      const names = []; let all = false;
      cl.forEach((w, i) => { if (WORDS_ALL.test(w)) all = true; const id = agentOfWord(w); if (id && !names.includes(id)) names.push(id); });
      const cen0 = centroid(all ? order : names.length ? names : globalNames.length ? globalNames : selectedId ? [selectedId] : []);
      const pl = findPlace(cl, cen0), j = ' ' + cl.join(' ') + ' ';
      if (!pl) { if (names.length || all) { pend = names.slice(); pendAll = all; } return; }
      const hasPrep = cl.some((w, i) => PREP.test(w) && i < cl.length - 1);
      const simple = pl.cmd === 'free' || pl.cmd === 'cook';
      const noVerbOk = pl.place && pl.place.t !== 'agent' && hasPrep && ws.length <= 9;
      const shortOk = cl.length <= 4 && (all || names.filter(n => n !== pl.dest).length) && (pl.cmd !== 'place' || pl.place.t === 'agent' || hasPrep);
      if (!simple && !(shortOk || MOVE_VERB.test(j) || (hasMove && cl.length <= 8 && pl.place && pl.place.t !== 'agent') || noVerbOk)) return;
      if (simple && !MOVE_VERB.test(j) && !/ (вольно|свободны|свободен|гуляйте|разойдись|разойдитесь|отбой|как обычно) /.test(j) && !/(приготов|готовить|готовь|яичниц|поварить)/.test(j)) return;
      let targets;
      const nm = names.filter(n => n !== pl.dest);
      if (all) targets = order.filter(id => id !== pl.dest);
      else if (nm.length) targets = nm;
      else if (pendAll) targets = order.filter(id => id !== pl.dest);
      else if (pend.length) targets = pend.filter(n => n !== pl.dest);
      else if (prev && cmds.length) targets = prev.slice();
      else { const g = globalNames.filter(n => n !== pl.dest); targets = g.length ? g : (selectedId && selectedId !== pl.dest ? [selectedId] : []); if (!g.length && !selectedId && /(все|всем)/.test(joined)) targets = order.filter(id => id !== pl.dest); }
      // 'to <agent>': the window-choice center etc. may have changed, but the place is already chosen
      pend = []; pendAll = false; prev = targets.slice();
      const o = { cmd: pl.cmd, targets, label: pl.label };
      if (pl.place) o.place = pl.place;
      cmds.push(o);
    });
  }
  if (cmds.length) return { type: 'cmd', cmd: cmds[0].cmd, targets: cmds[0].targets, place: cmds[0].place, label: cmds[0].label, cmds };
  // message: names and 'all' at the very start (after filler words) address it, the rest is text
  const FILL = /^(так|ну|итак|значит|короче|эй|слушай|слушайте|привет|приветствую|окей|ок|ладно|а|и|давайте|смотрите)$/;
  let to = [], all = false, cutEnd = 0, pos = 0, guard = 0;
  while (guard++ < 8) {
    const m = text.slice(pos).match(/^[\s,:;.!?-]*([\p{L}-]+)/u);
    if (!m) break;
    const w = m[1].toLowerCase().replace(/ё/g, 'е'), id = agentOfWord(w), end = pos + m[0].length;
    if (WORDS_ALL.test(w)) { all = true; cutEnd = end; }
    else if (id) { if (!to.includes(id)) to.push(id); cutEnd = end; }
    else if (!FILL.test(w)) break;
    pos = end;
  }
  const rest = (all || to.length ? text.slice(cutEnd) : text).replace(/^[\s,:;.!-]+/, '').trim();
  let implied = false;
  if (!all && !to.length && /(расскажите|ответьте|скажите|представьтесь|отчитайтесь|каждый из вас|вы все)/.test(' ' + ws.slice(0, 14).join(' ') + ' ')) { all = true; implied = true; }
  return { type: 'msg', to: all ? order.slice() : to.length ? to : (selectedId ? [selectedId] : []), team: (all || (!to.length && !selectedId)) && order.includes('pm'), explicit: !implied && (all || to.length > 0), text: rest || text.trim() };
}
const CMD_RU = { desk: 'to their desks', kitchen: 'to the kitchen', lounge: 'to the lounge', cook: 'to cook', free: 'free, back to normal' };
function applyCommand(cmd, targets, place) {
  const now = Date.now(), movers = [];
  targets.forEach(id => {
    const a = agents.get(id); if (!a) return;
    if (cook && cook.id === a.id && cmd !== 'cook') endCook();
    a.talk = null; a.turnTo = null;
    if (cmd === 'free') { a.ov = null; if (a.mode === 'ov' || a.mode === 'cook' || a.mode === 'play') a.mode = null; return; }
    if (cmd === 'place') { movers.push(a); return; }
    a.ov = cmd === 'cook' ? { k: 'cook', until: now + 90000 } : cmd === 'desk' ? { k: 'desk', until: now + 150000 } : { k: 'zone', zone: cmd, until: now + 150000 };
    a.ovGo = false;
    if (cmd !== 'desk') a.mode = cmd === 'cook' ? null : 'ov'; else a.mode = null;
  });
  if (cmd === 'place' && place) placeAgents(place, movers, now);
}
const voiceEl = document.getElementById('voice'), micBtn = document.getElementById('mic');
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, listening = false, vFinal = '', vInterim = '', vAuto = false, vStt = 'browser', useWhisper = false, mrec = null, mstream = null, mchunks = [], vErrShown = false;
try { vAuto = localStorage.getItem('voiceAuto') === '1'; } catch (e) {}
function setVoicePanel(html) { voiceEl.hidden = !html; voiceEl.innerHTML = html || ''; }
async function toWav16k(blob) {
  const AC = window.AudioContext || window.webkitAudioContext, ac = new AC();
  const buf = await ac.decodeAudioData(await blob.arrayBuffer());
  try { ac.close(); } catch (e) {}
  const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(buf.duration * 16000)), 16000), src = off.createBufferSource();
  src.buffer = buf; src.connect(off.destination); src.start();
  const data = (await off.startRendering()).getChannelData(0);
  let sum = 0; for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
  const rms = Math.sqrt(sum / Math.max(1, data.length));
  const pcm = new DataView(new ArrayBuffer(44 + data.length * 2)), wr = (o, s) => { for (let k = 0; k < s.length; k++) pcm.setUint8(o + k, s.charCodeAt(k)); };
  wr(0, 'RIFF'); pcm.setUint32(4, 36 + data.length * 2, true); wr(8, 'WAVEfmt '); pcm.setUint32(16, 16, true); pcm.setUint16(20, 1, true); pcm.setUint16(22, 1, true);
  pcm.setUint32(24, 16000, true); pcm.setUint32(28, 32000, true); pcm.setUint16(32, 2, true); pcm.setUint16(34, 16, true); wr(36, 'data'); pcm.setUint32(40, data.length * 2, true);
  for (let i = 0; i < data.length; i++) pcm.setInt16(44 + i * 2, Math.max(-1, Math.min(1, data[i])) * 32767, true);
  return { wav: new Blob([pcm], { type: 'audio/wav' }), seconds: buf.duration, rms };
}
function voiceErr(msg) { listening = false; stopUi(); setVoicePanel('<div class="err">' + esc(msg) + '</div><button type="button" class="ghost" id="vclose">Close</button>'); document.getElementById('vclose').addEventListener('click', () => setVoicePanel('')); }
async function startVoice() {
  if (listening) return;
  useWhisper = vStt === 'whisper';
  if (!SR && !useWhisper) { voiceErr('This browser cannot recognize speech. Open the office in Chrome, Edge or Safari.'); return; }
  vFinal = ''; vInterim = ''; listening = true; voiceHold = true; mchunks = []; mrec = null; mstream = null;
  micBtn.classList.add('rec'); micBtn.textContent = '⏹ Finish';
  renderListening();
  if (useWhisper) {
    try {
      mstream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      mrec = new MediaRecorder(mstream);
      mrec.ondataavailable = e => { if (e.data && e.data.size) mchunks.push(e.data); };
      mrec.start();
    } catch (e) { voiceErr('No microphone access. Allow it for this page in the browser settings.'); return; }
    if (!listening) { try { mrec.stop(); } catch (e) {} return; }
  }
  if (SR) {
    rec = new SR(); rec.lang = 'ru-RU'; rec.interimResults = true; rec.continuous = true;
    rec.onresult = e => {
      vInterim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) vFinal += r[0].transcript + ' '; else vInterim += r[0].transcript; }
      renderListening();
    };
    rec.onerror = e => {
      if (useWhisper) return;
      const m = { 'not-allowed': 'No microphone access. Allow it for this page in the browser settings.', 'service-not-allowed': 'The browser did not allow speech recognition.', 'network': 'No connection to the speech recognition service (internet needed).', 'audio-capture': 'Microphone not found.' }[e.error];
      if (m) voiceErr(m);
    };
    rec.onend = () => { if (listening) { try { rec.start(); } catch (e) {} } else if (!useWhisper) finishVoice(); };
    try { rec.start(); } catch (e) { if (!useWhisper) { voiceErr('Could not turn on the microphone'); return; } }
  }
  renderListening();
}
function stopUi() { voiceHold = false; micBtn.classList.remove('rec'); micBtn.disabled = false; micBtn.textContent = '🎤 Speak'; }
function renderListening() {
  setVoicePanel('<div class="vtitle">🎙 Listening… everyone runs to their desks</div><div class="vt">' + esc((vFinal + vInterim).trim() || '…') + '</div><button type="button" id="vstop">Finish</button>' +
    (useWhisper ? '' : '<div class="kv" style="margin-top:6px;font-size:12px">Recognized by the browser. More accurate with Whisper: bash scripts/setup-whisper.sh</div>'));
  document.getElementById('vstop').addEventListener('click', stopVoice);
}
function stopVoice() {
  if (!listening) return;
  listening = false;
  if (rec) { try { rec.stop(); } catch (e) {} }
  if (!useWhisper) { if (!rec) finishVoice(); return; }
  micBtn.disabled = true; micBtn.textContent = '⏳ Transcribing…';
  setVoicePanel('<div class="vtitle">⏳ Transcribing…</div><div class="vt">' + esc((vFinal + vInterim).trim() || '…') + '</div>');
  const done = async () => {
    try { mstream && mstream.getTracks().forEach(t => t.stop()); } catch (e) {}
    const preview = (vFinal + vInterim).trim();
    if (!mchunks.length) { finishVoice(preview); return; }
    try {
      const w = await toWav16k(new Blob(mchunks, { type: (mrec && mrec.mimeType) || 'audio/webm' }));
      if (w.seconds < 0.4 || w.rms < 0.003) { finishVoice(''); return; }
      const r = await fetch('/api/transcribe', { method: 'POST', headers: { 'Content-Type': 'audio/wav', 'X-Office': '1' }, body: w.wav });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'error ' + r.status);
      finishVoice(j.text || '');
    } catch (e) {
      if (preview) { finishVoice(preview); setTimeout(() => { const el = document.getElementById('vserr'); if (el) el.textContent = 'Whisper did not answer (' + e.message + '), using the browser text'; }, 50); }
      else { stopUi(); voiceErr('Could not transcribe: ' + e.message); }
    }
  };
  if (mrec && mrec.state !== 'inactive') { mrec.onstop = done; try { mrec.stop(); } catch (e) { done(); } } else done();
}
function finishVoice(override) {
  stopUi();
  const text = (override != null ? override : (vFinal + vInterim)).trim(); vFinal = ''; vInterim = '';
  if (!text) { setVoicePanel('<div class="kv">Heard nothing.</div>'); setTimeout(() => { if (!listening) setVoicePanel(''); }, 2500); return; }
  const p = parseVoice(text, selected);
  if (p.type === 'fun') { runSlap(p); return; }
  if (p.type === 'cmd') {
    if (p.cmds.some(k => !k.targets.length)) { setVoicePanel('<div class="vt">' + esc(text) + '</div><div class="err">To whom? Say the agent name or say "all" (все).</div><button type="button" class="ghost" id="vclose">Close</button>'); document.getElementById('vclose').addEventListener('click', () => setVoicePanel('')); return; }
    p.cmds.forEach(k => applyCommand(k.cmd, k.targets, k.place));
    setVoicePanel('<div class="vt">' + esc(text) + '</div>' + p.cmds.map(k => '<div class="vtitle">Doing: ' + esc(k.targets.length === order.length ? 'all' : k.targets.join(', ')) + ' → ' + esc(k.cmd === 'place' ? k.label : CMD_RU[k.cmd]) + '</div>').join(''));
    setTimeout(() => { if (!listening) setVoicePanel(''); }, 4000);
    return;
  }
  reviewVoice(p, text);
}
function reviewVoice(p, text) {
  const opts = (order.includes('pm') ? '<option value="__team">👥 Whole team (PM replies and assigns)</option>' : '') + '<option value="__all">Each agent directly (more tokens)</option>' + order.map(id => '<option value="' + esc(id) + '">' + esc(id) + ' · ' + esc(agents.get(id).role) + '</option>').join('');
  setVoicePanel('<div class="vtitle">Recognized. Check and send:</div><label class="vl" for="vto">To</label><select class="vin" id="vto"><option value="">— choose recipient —</option>' + opts + '</select>' +
    '<textarea id="vtxt" rows="3" class="vin" style="margin-top:6px"></textarea><div class="crow"><button type="button" id="vsend">Send</button><button type="button" class="ghost" id="vcancel">Cancel</button></div>' +
    '<label class="ck" style="margin-top:6px"><input type="checkbox" id="vauto"' + (vAuto ? ' checked' : '') + '> send immediately, without review</label><div class="err" id="vserr"></div>');
  const sel = document.getElementById('vto'); sel.value = p.team ? '__team' : p.to.length === order.length && order.length > 1 ? '__all' : (p.to[0] || ''); 
  document.getElementById('vtxt').value = p.text;
  document.getElementById('vauto').addEventListener('change', e => { vAuto = e.target.checked; try { localStorage.setItem('voiceAuto', vAuto ? '1' : '0'); } catch (er) {} });
  document.getElementById('vcancel').addEventListener('click', () => setVoicePanel(''));
  document.getElementById('vsend').addEventListener('click', sendVoice);
  if (vAuto && (p.team || p.to.length) && p.explicit !== false) sendVoice();
}
async function sendVoice() {
  const v = document.getElementById('vto').value, t = document.getElementById('vtxt').value.trim(), er = document.getElementById('vserr');
  if (!t) return; if (!v) { er.textContent = 'Choose a recipient'; return; }
  const isTeam = v === '__team', to = v === '__all' ? order.slice() : isTeam ? ['pm'] : [v], bad = [];
  for (const id of to) {
    try { await post('/api/message', { agent: id, text: t, mode: 'auto', team: isTeam, files: [] }); } catch (e) { bad.push(id + ': ' + e.message); }
  }
  if (bad.length) { er.textContent = bad.join('; '); return; }
  setVoicePanel('<div class="kv">Sent: ' + esc(isTeam ? 'to the team via PM' : to.length === order.length && to.length > 1 ? 'to each' : to.join(', ')) + '</div>');
  if (isTeam) { if (!(teamMode && selected === 'pm')) openTeam(); } else if (to.length === 1 && selected !== to[0]) select(to[0]);
  setTimeout(() => { if (!listening) setVoicePanel(''); }, 2500);
}
micBtn.addEventListener('click', () => { if (listening) stopVoice(); else startVoice(); });
const typing = el => el && /^(input|textarea|select)$/i.test(el.tagName);
document.addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat && !typing(document.activeElement) && !listening) { e.preventDefault(); startVoice(); } });
document.addEventListener('keyup', e => { if (e.code === 'Space' && listening && !typing(document.activeElement)) { e.preventDefault(); stopVoice(); } });

function hitTest(ev) {
  const r = cv.getBoundingClientRect(), mx = (ev.clientX - r.left) * W / r.width, my = (ev.clientY - r.top) * H / r.height;
  let hit = null, best = -1e9;
  agents.forEach(a => {
    if (!a.placed) return;
    const [sx, sy] = P(a.x, a.y, isSit(a) ? 15 : 0);
    if (Math.abs(mx - sx) < 22 && my > sy - 92 && my < sy + 10 && sy > best) { best = sy; hit = a.id; }
  });
  if (!hit && hitSafe(mx, my)) return '@vault';
  return hit;
}
cv.addEventListener('click', ev => { const h = hitTest(ev); if (h === '@vault') openVault(); else if (h) select(h); else if (selected || vaultOpen) { saveDraft(); selected = null; vaultOpen = false; buildDetail(); renderSide(); } });
cv.addEventListener('mousemove', ev => { cv.style.cursor = hitTest(ev) ? 'pointer' : 'default'; });
setInterval(updateDetail, 5000);

// ---------- connection ----------
const conn = document.getElementById('conn');
function connect() {
  const es = new EventSource('/events');
  es.onopen = () => { conn.textContent = 'online'; conn.className = 'badge on'; };
  es.onmessage = m => { try { applyData(JSON.parse(m.data)); } catch (e) { console.error(e); } };
  es.onerror = () => { conn.textContent = 'offline'; conn.className = 'badge off'; es.close(); setTimeout(connect, 2000); };
}
const brandIn = document.getElementById('brand'), brandBtn = document.getElementById('brandStyle');
if (brandIn) {
  brandIn.value = brand; let bt = null;
  brandIn.addEventListener('input', () => { brand = brandIn.value; try { localStorage.setItem('brandText', brand); } catch (e) {} clearTimeout(bt); bt = setTimeout(() => { if (objs.length) buildStatic(); }, 120); });
}
if (brandBtn) brandBtn.addEventListener('click', () => { brandStyle = (brandStyle + 1) % BRAND_PAL.length; try { localStorage.setItem('brandStyle', String(brandStyle)); } catch (e) {} if (objs.length) buildStatic(); });
document.title = 'Sheltree Office';
requestAnimationFrame(frame);
connect();
})();
