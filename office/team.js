'use strict';
// Team summary: statuses, tasks, unread items, models, notes, runs and spend. For PM and for the owner (cli.js team).
const fs = require('fs');
const path = require('path');

const readJson = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const readJsonl = f => { try { return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean); } catch (e) { return []; } };
const ago = ts => { if (!ts) return 'no data'; const m = Math.round((Date.now() - ts) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };

function report(root) {
  const st = path.join(root, 'workspace', 'state'), agentsDir = path.join(root, 'agents');
  const ids = fs.readdirSync(agentsDir).filter(f => f.endsWith('.md')).map(f => f.replace(/\.md$/, '')).sort();
  const live = readJson(path.join(st, 'running.json')) || {};
  const cfg = readJson(path.join(st, 'runner.json')) || {};
  const roles = cfg.roles === 'all' ? 'all' : Array.isArray(cfg.roles) ? cfg.roles : ['pm', 'designer'];
  const runs = readJsonl(path.join(st, 'runs.jsonl')).filter(r => Date.now() - r.ts < 86400000);
  const lines = [];
  let alerts = [];
  ids.forEach(id => {
    const txt = fs.readFileSync(path.join(agentsDir, id + '.md'), 'utf8');
    const model = (txt.match(/^model:\s*(\S+)/m) || [])[1] || '?';
    const role = ((txt.match(/^#\s*(?:Role|Роль):\s*(.+)$/m) || [])[1] || id).trim();
    const s = readJson(path.join(st, id + '.json')) || { status: 'idle' };
    const inbox = readJsonl(path.join(root, 'workspace', 'inbox', id + '.jsonl')).filter(m => !m.read && (m.type === 'task' || m.type === 'direction'));
    const my = runs.filter(r => r.agent === id), last = my[my.length - 1];
    const cost = my.reduce((a, r) => a + (r.cost || 0), 0), tok = my.reduce((a, r) => a + (r.tokensIn || 0) + (r.tokensOut || 0), 0);
    let note = '';
    try {
      const dir = path.join(root, 'knowledge', 'agents', id);
      const fl = fs.readdirSync(dir).filter(f => /^\d{4}-\d{2}-\d{2}-.+\.md$/.test(f)).map(f => ({ f, m: fs.statSync(path.join(dir, f)).mtimeMs })).sort((x, y) => y.m - x.m);
      note = fl.length ? fl.length + ' task note(s), last: ' + fl[0].f.replace(/\.md$/, '').slice(0, 60) + ' (changed ' + ago(fl[0].m) + ')' : 'no task notes';
    } catch (e) { note = 'no notes folder'; }
    const l = live[id], on = roles === 'all' || roles.includes(id);
    const status = l ? 'WORKING ' + Math.round((Date.now() - l.since) / 1000) + ' s, now: ' + l.activity : s.status === 'working' ? 'working (by status)' : s.status;
    lines.push('- ' + id + ' (' + role + '), model ' + model + ', autorun ' + (on ? 'on' : 'OFF'));
    lines.push('    status: ' + status + (s.task ? ' | task: ' + s.task : '') + (s.stage ? ' | stage: ' + s.stage : '') + ' | updated ' + ago(s.updatedAt));
    lines.push('    unread tasks in inbox: ' + inbox.length + (inbox.length ? ' (oldest ' + ago(inbox[0].ts) + ')' : '') + ' | last note: ' + note);
    lines.push('    runs in 24 h: ' + my.length + (my.length ? ', errors ' + my.filter(r => !r.ok).length + ', tokens ' + tok + ', ~$' + cost.toFixed(2) + (last ? ', last: ' + (last.ok ? 'ok' : 'FAILED ' + (last.note || '')) + ' ' + ago(last.ts) : '') : ''));
    if (!l && s.status === 'working' && s.updatedAt && Date.now() - s.updatedAt > 20 * 60000) alerts.push(id + ': status working for ' + ago(s.updatedAt) + ' but no process (stuck or forgot to set idle)');
    if (s.status === 'waiting') alerts.push(id + ': waiting (' + (s.task || '?') + ')');
    if (inbox.length && !on) alerts.push(id + ': has ' + inbox.length + ' unread tasks but autorun is off for the role');
    if (inbox.length && !l && on && Date.now() - inbox[0].ts > 5 * 60000) alerts.push(id + ': a task has been in the inbox ' + ago(inbox[0].ts) + ' and did not start (run limit, pause or failure)');
    if (last && !last.ok) alerts.push(id + ': the last run failed: ' + (last.note || ''));
  });
  const total = runs.reduce((a, r) => a + (r.cost || 0), 0);
  return 'TEAM at ' + new Date().toLocaleString('en-GB') + (cfg.enabled === false ? ' (AUTORUN PAUSED)' : '') + '\n' + lines.join('\n') +
    '\nTotal runs in 24 hours: ' + runs.length + ', ~$' + total.toFixed(2) + ' at API rates' +
    '\n' + (alerts.length ? 'ATTENTION:\n' + alerts.map(a => '  ! ' + a).join('\n') : 'No problems visible.');
}
module.exports = { report };
