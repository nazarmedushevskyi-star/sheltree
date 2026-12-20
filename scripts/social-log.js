#!/usr/bin/env node
// Social post log and queue (agent smm). No passwords here, ever.
//   node scripts/social-log.js next [--platform instagram|tiktok|facebook]   unposted organic videos (active platforms from workspace/social/settings.json, instagram + tiktok by default)
//   node scripts/social-log.js add --platform P --product "Name" --file "<path>" [--hook "<type>"] [--url "<post url>"] [--link "<product url>"] [--status posted|scheduled|draft]
//   node scripts/social-log.js today --platform P      posts today + hours since the last post (information only, no limits)
//   node scripts/social-log.js list [--n 20]
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const ORG = process.env.SOCIAL_ORGANIC_DIR || path.join(__dirname, '..', 'Creatives', 'Organic');
const DIR = process.env.SOCIAL_DIR || path.join(ROOT, 'workspace', 'social');
const CSV = path.join(DIR, 'posts.csv');
const HEAD = 'ts,platform,product,file,hook,post_url,product_link,status';
const PLATFORMS = ['instagram', 'tiktok', 'facebook'];
let ACTIVE = ['instagram','tiktok']; try { const st = JSON.parse(fs.readFileSync(path.join(DIR, 'settings.json'), 'utf8')); if (Array.isArray(st.platforms) && st.platforms.length) ACTIVE = st.platforms.filter(x => PLATFORMS.includes(x)); } catch (e) {}
const a = process.argv.slice(2), cmd = a[0];
const flag = n => { const i = a.indexOf('--' + n); return i >= 0 ? a[i + 1] : undefined; };
const q = s => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
function parse(line) { const o = []; let cur = '', inq = false; for (let i = 0; i < line.length; i++) { const c = line[i]; if (inq) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') inq = false; else cur += c; } else if (c === '"') inq = true; else if (c === ',') { o.push(cur); cur = ''; } else cur += c; } o.push(cur); return o; }
function rows() { try { return fs.readFileSync(CSV, 'utf8').split('\n').slice(1).filter(Boolean).map(parse).map(r => ({ ts: r[0], platform: r[1], product: r[2], file: r[3], hook: r[4], url: r[5], link: r[6], status: r[7] })); } catch (e) { return []; } }
function verNum(f) { const m = f.match(/_v(\d+)\.mp4$/i); return m ? parseInt(m[1], 10) : -1; }
// Organic/<Product>/<NN Creative>/<file>_vN.mp4 : one entry per creative = its NEWEST version (also accepts mp4 directly in the product folder, treated as one creative per file)
function videos() {
  const out = [];
  const isDir = p => { try { return fs.statSync(p).isDirectory(); } catch (e) { return false; } };
  const mp4 = d => { try { return fs.readdirSync(d).filter(f => /\.mp4$/i.test(f)); } catch (e) { return []; } };
  let prods = []; try { prods = fs.readdirSync(ORG).filter(d => isDir(path.join(ORG, d)) && !d.startsWith('_') && !d.startsWith('.')); } catch (e) {}
  prods.sort().forEach(prod => {
    const pd = path.join(ORG, prod), has = d => fs.existsSync(path.join(d, 'captions.md')) || fs.existsSync(path.join(pd, 'captions.md'));
    mp4(pd).sort().forEach(f => out.push({ product: prod, creative: f, file: path.join(pd, f), versions: 1, hasCaptions: has(pd) }));
    fs.readdirSync(pd).filter(c => isDir(path.join(pd, c)) && !c.startsWith('_') && !c.startsWith('.')).sort().forEach(c => {
      const cd = path.join(pd, c), files = mp4(cd); if (!files.length) return;
      files.sort((x, y) => verNum(x) - verNum(y) || fs.statSync(path.join(cd, x)).mtimeMs - fs.statSync(path.join(cd, y)).mtimeMs);
      const last = files[files.length - 1];
      out.push({ product: prod, creative: c, file: path.join(cd, last), versions: files.length, hasCaptions: has(cd) });
    });
  });
  return out;
}
if (cmd === 'next') {
  const only = flag('platform'), done = rows().filter(r => r.status !== 'draft'), vids = videos(); let n = 0;
  (only ? [only] : ACTIVE).forEach(pl => {
    const todo = vids.filter(v => !done.some(r => r.platform === pl && r.file === v.file));
    console.log('## ' + pl + ': ' + todo.length + ' unposted');
    todo.forEach(v => { n++; console.log('- ' + v.product + ' / ' + v.creative + ' | ' + v.file + (v.versions > 1 ? '  (newest of ' + v.versions + ' versions)' : '') + (v.hasCaptions ? '' : '  (NO captions.md: do not post, ask the PM)')); });
  });
  if (!vids.length) console.log('No videos in ' + ORG);
} else if (cmd === 'add') {
  const pl = flag('platform'), file = flag('file');
  if (!PLATFORMS.includes(pl) || !file || !flag('product')) { console.error('add needs --platform instagram|tiktok|facebook --product "<name>" --file "<path>"'); process.exit(1); }
  fs.mkdirSync(DIR, { recursive: true }); if (!fs.existsSync(CSV)) fs.writeFileSync(CSV, HEAD + '\n');
  const st = flag('status') || 'posted';
  if (st !== 'draft' && !a.includes('--repost') && rows().some(r => r.platform === pl && r.file === file && r.status !== 'draft')) { console.error('Already logged for ' + pl + ': ' + file + ' (never post the same file twice on one platform).'); process.exit(2); }
  fs.appendFileSync(CSV, [new Date().toISOString(), pl, flag('product'), file, flag('hook') || '', flag('url') || '', flag('link') || '', st].map(q).join(',') + '\n');
  console.log('Logged ' + st + ': ' + pl + ' / ' + flag('product'));
} else if (cmd === 'today') {
  const pl = flag('platform'); if (!PLATFORMS.includes(pl)) { console.error('today needs --platform'); process.exit(1); }
  const mine = rows().filter(r => r.platform === pl && r.status !== 'draft'), d0 = new Date(); d0.setHours(0, 0, 0, 0);
  const today = mine.filter(r => new Date(r.ts) >= d0), last = mine.length ? new Date(mine[mine.length - 1].ts) : null;
  console.log(pl + ': ' + today.length + ' post(s) today, hours since last post: ' + (last ? ((Date.now() - last) / 3600000).toFixed(1) : 'none yet') + ' (no limits set: the owner decides what, how many and when)');
} else if (cmd === 'list') {
  rows().slice(-(parseInt(flag('n') || '20', 10))).forEach(r => console.log([r.ts.slice(0, 16), r.platform, r.product, r.hook, r.status, r.url].join(' | ')));
} else { console.log('usage: social-log.js next|add|today|list (see the header of this file)'); process.exit(cmd ? 1 : 0); }
