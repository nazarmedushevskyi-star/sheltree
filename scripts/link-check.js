#!/usr/bin/env node
'use strict';
// Link check for ALL agents (owner, 2026-12-17): before giving or inserting any link, check that it opens.
// Usage: node scripts/link-check.js <url> [url ...]     or     echo "<text with links>" | node scripts/link-check.js -
// Prints OK / BROKEN per link. Exit 1 if any link is BROKEN.
// BROKEN = not a full https:// link, the site does not exist (DNS), no answer, or 404/410. 403/429 (bot protection) count as reachable.
const cp = require('child_process');
const URL_RE = /https?:\/\/[^\s"'<>()\[\]{}]+/g;
function clean(u) { return String(u).replace(/[.,;:!?…]+$/, ''); }
function check(u) {
  const url = clean(u);
  if (!/^https?:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?(\/|$|\?)/i.test(url)) return { url, ok: false, why: 'not a valid full link' };
  const r = cp.spawnSync('curl', ['-s', '-o', '/dev/null', '-L', '--max-time', '20', '-w', '%{http_code}', '-A', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36', url], { encoding: 'utf8', timeout: 30000 });
  const code = String(r.stdout || '').trim() || '000';
  if (code === '000') return { url, ok: false, why: 'site not reachable (no such domain or no answer)' };
  if (code === '404' || code === '410') return { url, ok: false, why: 'page not found (' + code + ')' };
  return { url, ok: true, why: 'HTTP ' + code };
}
function extract(text) { return [...new Set(String(text).match(URL_RE) || [])].map(clean); }
module.exports = { check, extract };
if (require.main === module) {
  let args = process.argv.slice(2);
  const run = list => { if (!list.length) { console.error('usage: node scripts/link-check.js <url> [url ...] | -'); process.exit(2); } let bad = 0; list.forEach(u => { const c = check(u); if (!c.ok) bad++; console.log((c.ok ? 'OK      ' : 'BROKEN  ') + c.url + '  (' + c.why + ')'); }); process.exit(bad ? 1 : 0); };
  if (args[0] === '-') { let t = ''; process.stdin.on('data', d => t += d).on('end', () => run(extract(t))); }
  else run(args.flatMap(a => /^https?:/i.test(a) ? [a] : extract(a).length ? extract(a) : [a]));
}
