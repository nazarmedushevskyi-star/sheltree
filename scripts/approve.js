#!/usr/bin/env node
// Owner approvals for money / irreversible browser actions (read by scripts/hooks/guard-money.js).
//   node scripts/approve.js add "<what exactly, e.g. launch Meta test campaign Product X $30/day>" [--hours 12]
//   node scripts/approve.js list        node scripts/approve.js clear
const fs = require('fs'), path = require('path');
const f = path.join(__dirname, '..', 'workspace', 'state', 'approvals.jsonl');
fs.mkdirSync(path.dirname(f), { recursive: true });
const [cmd, ...a] = process.argv.slice(2);
const hi = a.indexOf('--hours'); const hours = hi >= 0 ? Number(a[hi + 1]) || 12 : 12; if (hi >= 0) a.splice(hi, 2);
const rows = () => { try { return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)); } catch (e) { return []; } };
if (cmd === 'add' && a.length) {
  const r = { ts: Date.now(), until: Date.now() + hours * 3600e3, what: a.join(' '), by: process.env.OFFICE_AGENT || 'owner' };
  fs.appendFileSync(f, JSON.stringify(r) + '\n'); console.log('approved for ' + hours + ' h: ' + r.what);
} else if (cmd === 'list') {
  rows().forEach(r => console.log(new Date(r.ts).toISOString().slice(0, 16), r.until > Date.now() ? 'ACTIVE ' : 'expired', r.by, '-', r.what));
} else if (cmd === 'clear') { fs.writeFileSync(f, ''); console.log('all approvals cleared'); }
else { console.log('node scripts/approve.js add "<what>" [--hours 12] | list | clear'); process.exit(1); }
