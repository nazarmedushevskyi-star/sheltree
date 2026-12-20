// Commands for agents and hooks.
//   node office/cli.js state <agent> <working|idle|waiting> [task] [--stage "stage"]
//   node office/cli.js say <from> <to> <work text> [--reply "receiver's reply"]
//   node office/cli.js inbox <agent>      # read new instructions from the owner and mark them read
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const stateDir = path.join(root, 'workspace', 'state');
const inboxDir = path.join(root, 'workspace', 'inbox');
fs.mkdirSync(stateDir, { recursive: true });
fs.mkdirSync(inboxDir, { recursive: true });

function takeFlag(args, name) {
  const i = args.indexOf(name);
  if (i === -1) return [args, ''];
  return [args.slice(0, i).concat(args.slice(i + 2)), args[i + 1] || ''];
}
const usage = () => {
  console.error('node office/cli.js state <agent> <working|idle|waiting> [task] [--stage "stage"]\nnode office/cli.js say <from> <to> <text> [--reply "reply"]\nnode office/cli.js inbox <agent>\nnode office/cli.js assign <from> <to> <task> [--after "..."] [--type task|direction]\nnode office/cli.js hire <id> "<Role>" [--voice "word"] --desc "..." [--model m] [--body-file f]\nnode office/cli.js autorun status|on|off|roles <a,b|all>|max <n>\nnode office/cli.js tools [allow|deny <name>]\nnode office/cli.js team\nnode office/cli.js fire <id>\nnode office/cli.js notes-check <role|all>\nnode office/cli.js model <agent> <haiku|sonnet|opus|inherit> [reason]\nnode office/cli.js model status\nnode office/cli.js vault list <agent>\nnode office/cli.js vault get <agent> <entry> [login|password|url|note]');
  process.exit(1);
};
let [cmd, ...a] = process.argv.slice(2);

if (cmd === 'state') {
  let stage; [a, stage] = takeFlag(a, '--stage');
  if (a.length < 2) usage();
  const [agent, status, ...task] = a;
  if (!['working', 'idle', 'waiting'].includes(status)) { console.error('status: working | idle | waiting'); process.exit(1); }
  fs.writeFileSync(path.join(stateDir, agent + '.json'), JSON.stringify({ status, task: task.join(' '), stage, updatedAt: Date.now() }));
} else if (cmd === 'target') {
  // Completion target of the current task, e.g. "find 5 products". While done < target (and not blocked) the office restarts the agent
  // by itself after every run, so the agent can never stop early.
  //   target <agent> set <n> ["what"]   target <agent> done <n>   target <agent> blocked "<hard blocker>"   target <agent> clear   target <agent> show
  const [agent, sub, ...rest] = a;
  if (!agent || !sub) { console.error('target <agent> set <n> ["what"] | done <n> | blocked "<reason>" | clear | show'); process.exit(1); }
  const tf = path.join(stateDir, 'target-' + agent + '.json');
  let t = null; try { t = JSON.parse(fs.readFileSync(tf, 'utf8')); } catch (e) {}
  if (sub === 'set') { const n = parseInt(rest[0], 10); if (!(n > 0)) { console.error('target <agent> set <n>'); process.exit(1); } t = { target: n, done: 0, what: rest.slice(1).join(' '), blocked: '', ts: Date.now() }; }
  else if (sub === 'done') { if (!t) { console.error('no target set'); process.exit(1); } t.done = Math.max(0, parseInt(rest[0], 10) || 0); t.blocked = ''; }
  else if (sub === 'blocked') { if (!t) { console.error('no target set'); process.exit(1); } t.blocked = rest.join(' ') || 'blocked'; }
  else if (sub === 'clear') { try { fs.unlinkSync(tf); } catch (e) {} console.log('target cleared'); process.exit(0); }
  if (sub !== 'show' && t) fs.writeFileSync(tf, JSON.stringify(t));
  console.log(t ? 'target ' + t.done + '/' + t.target + (t.what ? ' (' + t.what + ')' : '') + (t.blocked ? ' BLOCKED: ' + t.blocked : '') : 'no target');
} else if (cmd === 'say') {
  let reply; [a, reply] = takeFlag(a, '--reply');
  if (a.length < 3) usage();
  const [from, to, ...text] = a;
  const ts = Date.now();
  fs.appendFileSync(path.join(stateDir, 'events.jsonl'), JSON.stringify({ id: ts + '-' + Math.random().toString(36).slice(2, 6), ts, from, to, text: text.join(' '), reply }) + '\n');
  // 2026-12-18: the PM sent a "go-ahead" with say, which only draws a bubble, and the photojournalist never got it. Warn loudly.
  if (to !== 'owner' && fs.existsSync(path.join(root, 'agents', to + '.md'))) console.error('NOTE: say only draws a speech bubble in the office. ' + to + ' did NOT receive it. To give work or a go-ahead use: node office/cli.js assign ' + from + ' ' + to + ' "<task>"');
} else if (cmd === 'inbox') {
  if (a.length < 1) usage();
  const file = path.join(inboxDir, a[0] + '.jsonl');
  let items = [];
  try { items = fs.readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)); } catch (e) {}
  const fresh = items.filter(m => !m.read);
  // 2026-12-15: an agent that looks into ANOTHER agent's inbox (e.g. PM checking that a task arrived) only peeks: nothing is marked read,
  // otherwise the task is "read" before its owner ever started and the office never launches that agent.
  const peek = !!process.env.OFFICE_AGENT && process.env.OFFICE_AGENT !== a[0];
  if (peek) { console.log(fresh.length ? '(peek, nothing marked read) Unread for ' + a[0] + ':' : '(peek) ' + a[0] + ' has no unread messages.'); fresh.forEach((m, i) => console.log((i + 1) + '. [' + m.type + (m.from ? ' from ' + m.from : '') + '] ' + (m.text || ''))); process.exit(0); }
  if (!fresh.length) { console.log('No new instructions.'); }
  else {
    console.log('New messages and tasks. Take them into account between steps, do not drop the current step halfway:');
    fresh.forEach((m, i) => {
      const label = m.type === 'task' ? '[NEW TASK' : m.type === 'info' ? '[FYI' : '[DIRECTION';
      console.log((i + 1) + '. ' + label + (m.from ? ' from ' + m.from : '') + '] ' + (m.text || '(no text)'));
      (m.files || []).forEach(f => console.log('   attachment: ' + f.path + ' (' + f.name + ')'));
    });
    items.forEach(m => { m.read = true; });
    fs.writeFileSync(file, items.map(m => JSON.stringify(m)).join('\n') + '\n');
  }
} else if (cmd === 'assign') {
  // node office/cli.js assign <from> <to> "<task>" [--after "after what"] [--type task|direction]
  let after, type; [a, after] = takeFlag(a, '--after'); [a, type] = takeFlag(a, '--type');
  if (a.length < 3) usage();
  const [from, to, ...text] = a, kind = type === 'direction' ? 'direction' : 'task', ts = Date.now();
  fs.appendFileSync(path.join(inboxDir, to + '.jsonl'), JSON.stringify({ id: ts + '-' + Math.random().toString(36).slice(2, 6), ts, type: kind, from, text: text.join(' ') + (after ? ' (start after: ' + after + ')' : ''), files: [], read: false }) + '\n');
  fs.appendFileSync(path.join(stateDir, 'events.jsonl'), JSON.stringify({ id: ts + '-' + Math.random().toString(36).slice(2, 6), ts, from, to, text: (kind === 'task' ? 'task: ' : 'direction: ') + text.join(' ').slice(0, 50), reply: 'got it' }) + '\n');
  // CHAIN KEEPER (owner, 2026-12-18): a chain agent that reports "partly done / continue in the next run" to the PM used to stop,
  // and the PM only waited, so the chain photojournalist -> designer -> developer stalled. Now the agent gets an automatic
  // "continue" task in its own inbox and the office restarts it. Real waits (media not ready, owner decision, login, missing tool) are not continued.
  // At most 6 automatic continues in a row per agent (reset by a normal report), so it can never loop forever.
  if (to === 'pm' && ['photojournalist', 'designer_organic', 'designer_meta', 'developer', 'researcher', 'smm', 'meta_ads'].includes(from)) {
    const t = text.join(' '), cf = path.join(stateDir, 'continue-' + from + '.json');
    const PARTIAL = /\b(partly|partially|partial|not (yet )?(complete|completed|finished|done)|need (a )?go-?ahead|continue (in|on|with) the next run|in the next run|unfinished|remaining)\b|частично|не законч|не готов[оы]? до конца|продолж/i;
    const WAIT = /\b(media (for [^.]*)?(is )?not ready|not in pipeline|wait(ing)? for (the )?(photojournalist|media|owner|researcher|designer)|owner (must|should|has to|needs to) (choose|decide|pick|approve|sign|log)|log ?in|sign ?in|captcha|2fa|missing tool|no access|payment)\b/i;
    let c = { n: 0, ts: 0 }; try { c = JSON.parse(fs.readFileSync(cf, 'utf8')); } catch (e) {}
    if (Date.now() - (c.ts || 0) > 6 * 3600e3) c.n = 0;
    if (PARTIAL.test(t) && !WAIT.test(t)) {
      if (c.n < 6) {
        c.n++; c.ts = Date.now(); fs.writeFileSync(cf, JSON.stringify(c));
        const cid = Date.now() + '-' + Math.random().toString(36).slice(2, 6);
        fs.appendFileSync(path.join(inboxDir, from + '.jsonl'), JSON.stringify({ id: cid, ts: Date.now(), type: 'task', from: 'pm', text: 'CONTINUE (automatic go-ahead ' + c.n + '/6, no need to ask): you reported the work as not finished: "' + t.slice(0, 600) + '". Continue the SAME task now from your notes and progress files, do not repeat finished work. Finish every product and mark each one with the pipe command of your role (for example `node office/cli.js pipe media-done <id> --dir <folder>`). If something truly needs the owner, report it as a blocker with the exact question.', files: [], read: false }) + '\n');
        fs.appendFileSync(path.join(stateDir, 'events.jsonl'), JSON.stringify({ id: cid, ts: Date.now(), from: 'pm', to: from, text: 'task: continue (auto ' + c.n + '/6)', reply: 'got it' }) + '\n');
        console.log('Office: the work is not finished, so you get an automatic go-ahead (' + c.n + '/6): the office restarts you right after this run. End this run now.');
      } else console.log('Office: 6 automatic continues in a row already; the PM decides now.');
    } else if (!WAIT.test(t) && c.n) { c.n = 0; fs.writeFileSync(cf, JSON.stringify(c)); }
  }
} else if (cmd === 'vault') {
  // node office/cli.js vault list <agent>
  // node office/cli.js vault get <agent> <entry> [login|password|url|note]
  const http = require('http');
  const [sub, agent, entry, field] = a;
  if (!['list', 'get'].includes(sub) || !agent || (sub === 'get' && !entry)) usage();
  const port = Number(process.env.PORT) || 4848;
  const body = JSON.stringify(sub === 'list' ? { agent } : { agent, entry, field });
  const rq = http.request({ host: '127.0.0.1', port, path: '/api/vault/' + (sub === 'list' ? 'list' : 'read'), method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Office': '1', Host: 'localhost:' + port, 'Content-Length': Buffer.byteLength(body) } }, res => {
    let d = ''; res.on('data', x => { d += x; });
    res.on('end', () => {
      let j = {}; try { j = JSON.parse(d); } catch (e) {}
      if (res.statusCode !== 200) { console.error('Vault: ' + (j.error || 'error ' + res.statusCode)); process.exit(1); }
      if (sub === 'list') console.log(j.items.length ? j.items.map(i => i.name).join('\n') : 'You have not been granted access to any entry yet.');
      else if (field) console.log(j.value);
      else console.log('login: ' + j.login + '\npassword: ' + j.password + '\nurl: ' + j.url + '\nnote: ' + j.note);
    });
  });
  rq.on('error', () => { console.error('Vault: the office server is not running (node office/server.js)'); process.exit(1); });
  rq.end(body);
} else if (cmd === 'notes-check' || cmd === 'notes-index' || cmd === 'notes-find') {
  // Agent task library: knowledge/agents/<id>/YYYY-MM-DD-<slug>.md, one file per task (10-15 lines, English).
  //   notes-check [agent|all]            validate the newest task file of each agent, rebuild indexes
  //   notes-index                         rebuild knowledge/agents/<id>/Index.md and the "Agent tasks" block of product notes
  //   notes-find <agent|all> <keywords>   search the library before starting a task [--product <slug>] [--limit N]
  const kdir = path.join(root, 'knowledge');
  const ROLES = fs.readdirSync(path.join(root, 'agents')).filter(f => f.endsWith('.md')).map(f => f.replace(/\.md$/, ''));
  const parseNote = file => {
    const txt = fs.readFileSync(file, 'utf8');
    const m = txt.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
    const fm = {}; let body = txt;
    if (m) { body = m[2]; m[1].split('\n').forEach(l => { const k = l.match(/^([A-Za-z_-]+):\s*(.*)$/); if (k) fm[k[1]] = k[2].replace(/\s+#.*$/, '').trim(); }); }
    const title = (body.match(/^#\s+(.+)$/m) || [])[1] || path.basename(file, '.md');
    const tags = (fm.tags || '').replace(/^\[|\]$/g, '').split(',').map(x => x.trim()).filter(Boolean);
    return { file, name: path.basename(file, '.md'), txt, fm, body, title: title.trim(), tags, hasFm: !!m, mtime: fs.statSync(file).mtimeMs };
  };
  const tasksOf = role => {
    const d = path.join(kdir, 'agents', role);
    let fl = []; try { fl = fs.readdirSync(d); } catch (e) {}
    return fl.filter(f => /^\d{4}-\d{2}-\d{2}-.+\.md$/.test(f)).map(f => parseNote(path.join(d, f)));
  };
  const rebuild = () => {
    const byProduct = {};
    ROLES.forEach(role => {
      const d = path.join(kdir, 'agents', role); fs.mkdirSync(d, { recursive: true });
      const ts = tasksOf(role).sort((x, y) => y.name.localeCompare(x.name));
      const out = ['---', 'type: agent-index', 'agent: ' + role, '---', '# ' + role + ': task library', '',
        'Auto-generated by `node office/cli.js notes-index` (also run by `notes-check`). Newest first. One file per task.',
        'Before a new task: `node office/cli.js notes-find ' + role + ' "<keywords>"` and read only the best 2-3 hits. Role page: [[Agent - ' + role.charAt(0).toUpperCase() + role.slice(1) + ']]', ''];
      if (!ts.length) out.push('(no tasks yet)');
      ts.forEach(t => {
        const prod = t.fm.product && t.fm.product !== 'none' ? ' · [[' + t.fm.product + ']]' : '';
        out.push('- ' + (t.fm.date || t.name.slice(0, 10)) + ' · [[' + t.name + '|' + t.title + ']]' + prod + (t.tags.length ? ' · ' + t.tags.map(x => '#' + x.replace(/\s+/g, '-')).join(' ') : '') + (t.fm.status ? ' · ' + t.fm.status : ''));
        if (t.fm.product && t.fm.product !== 'none') (byProduct[t.fm.product] = byProduct[t.fm.product] || []).push({ role, t });
      });
      fs.writeFileSync(path.join(d, 'Index.md'), out.join('\n') + '\n');
    });
    Object.keys(byProduct).forEach(slug => {
      const pf = path.join(kdir, 'products', slug + '.md');
      if (!fs.existsSync(pf)) return;
      const lines = byProduct[slug].sort((x, y) => y.t.name.localeCompare(x.t.name)).map(o => '- ' + (o.t.fm.date || '') + ' · ' + o.role + ' · [[' + o.t.name + '|' + o.t.title + ']]');
      const block = '<!-- agent-tasks:start -->\n## Agent tasks (auto)\n' + lines.join('\n') + '\n<!-- agent-tasks:end -->';
      let txt = fs.readFileSync(pf, 'utf8');
      txt = /<!-- agent-tasks:start -->[\s\S]*?<!-- agent-tasks:end -->/.test(txt) ? txt.replace(/<!-- agent-tasks:start -->[\s\S]*?<!-- agent-tasks:end -->/, block) : txt.replace(/\s*$/, '\n\n') + block + '\n';
      fs.writeFileSync(pf, txt);
    });
  };
  if (cmd === 'notes-index') {
    rebuild(); console.log('Indexes rebuilt for: ' + ROLES.join(', '));
  } else if (cmd === 'notes-find') {
    const flags = {}; const words = [];
    for (let i = 0; i < a.length; i++) { if (a[i] === '--product' || a[i] === '--limit') flags[a[i].slice(2)] = a[++i]; else words.push(a[i]); }
    const who = words.shift();
    const kw = words.join(' ').toLowerCase().split(/[^a-z0-9а-яё]+/i).filter(w => w.length > 1);
    if (!who || (!kw.length && !flags.product)) { console.error('notes-find <agent|all> <keywords> [--product <slug>] [--limit N]'); process.exit(1); }
    const roles = who === 'all' ? ROLES : [who];
    const hits = [];
    roles.forEach(role => tasksOf(role).forEach(t => {
      let sc = 0; const low = t.body.toLowerCase(), ti = t.title.toLowerCase(), tg = t.tags.join(' ').toLowerCase();
      kw.forEach(w => { if (tg.includes(w)) sc += 3; if (ti.includes(w)) sc += 2; if (low.includes(w)) sc += 1; });
      if (flags.product && t.fm.product === flags.product) sc += 3;
      if (sc > 0) hits.push({ role, t, sc });
    }));
    hits.sort((x, y) => y.sc - x.sc || y.t.name.localeCompare(x.t.name));
    const lim = parseInt(flags.limit || '5', 10) || 5;
    if (!hits.length) console.log('No matching task notes. Start fresh, and write your own note when done.');
    hits.slice(0, lim).forEach(h => {
      const pick = label => ((h.t.body.match(new RegExp('^' + label + ':\\s*(.+)$', 'mi')) || [])[1] || '').slice(0, 160);
      console.log('[' + h.sc + '] ' + path.relative(root, h.t.file) + '  (' + h.role + ', ' + (h.t.fm.status || '?') + ', product: ' + (h.t.fm.product || 'none') + ')');
      console.log('    ' + h.t.title + '  tags: ' + h.t.tags.join(', '));
      const au = pick('Automate next time'), wo = pick('Watch out'); if (wo) console.log('    Watch out: ' + wo); if (au) console.log('    Automate: ' + au);
    });
  } else {
    const list = !a[0] || a[0] === 'all' ? ROLES : [a[0]];
    const LABELS = ['Did', 'Why', 'Used', 'Result', 'Watch out', 'Automate next time', 'Reuse when', 'Next', 'Links'];
    let bad = 0;
    list.forEach(role => {
      const ts = tasksOf(role).sort((x, y) => y.mtime - x.mtime);
      if (!ts.length) { console.log('FAIL ' + role + ': no task notes in knowledge/agents/' + role + '/ (one file per task: YYYY-MM-DD-<slug>.md, template knowledge/agents/_task-template.md)'); bad++; return; }
      const t = ts[0], problems = [];
      const lines = t.body.split('\n').map(x => x.trim()).filter(Boolean);
      if (!t.hasFm) problems.push('no frontmatter');
      ['type', 'agent', 'date', 'product', 'tags', 'status'].forEach(k => { if (t.hasFm && !t.fm[k]) problems.push('frontmatter field missing: ' + k); });
      if (t.fm.agent && t.fm.agent !== role) problems.push('frontmatter agent is "' + t.fm.agent + '", expected "' + role + '"');
      if (t.hasFm && t.tags.length < 2) problems.push('need 2-6 tags');
      if (lines.length < 10) problems.push('too few lines (' + lines.length + ', need 10-15)');
      if (lines.length > 15) problems.push('too many lines (' + lines.length + ', need 10-15)');
      LABELS.forEach(l => { if (!new RegExp('^' + l + ':', 'mi').test(t.body)) problems.push('missing "' + l + ':"'); });
      if (!/\[\[[^\]]+\]\]/.test(t.body)) problems.push('no [[links]]');
      if (/[А-Яа-яЁёІіЇїЄє]/.test(t.txt)) problems.push('contains Cyrillic, the note must be in English');
      const age = Math.round((Date.now() - t.mtime) / 60000);
      console.log((problems.length ? 'FAIL ' : 'OK   ') + role + ': "' + t.title.slice(0, 70) + '" (' + t.name + '), ' + lines.length + ' lines, changed ' + age + ' min ago, ' + ts.length + ' task note(s)' + (problems.length ? '; ' + problems.join('; ') : ''));
      if (problems.length) bad++;
    });
    rebuild();
    process.exit(bad ? 1 : 0);
  }
} else if (cmd === 'model') {
  // node office/cli.js model status | model <agent> <haiku|sonnet|opus|inherit> [reason]
  const agentsDir = path.join(root, 'agents');
  const readModel = f => { const m = fs.readFileSync(f, 'utf8').match(/^model:\s*(\S+)/m); return m ? m[1] : '(not set)'; };
  if (a[0] === 'status') {
    fs.readdirSync(agentsDir).filter(f => f.endsWith('.md')).forEach(f => console.log(f.replace(/\.md$/, '') + ': ' + readModel(path.join(agentsDir, f))));
  } else {
    const [agent, model, ...why] = a;
    if (!agent || !(['haiku', 'sonnet', 'opus', 'inherit'].includes(model) || /^claude-[a-z0-9.-]+$/.test(model))) { console.error('model <agent> <haiku|sonnet|opus|inherit> [reason]'); process.exit(1); }
    const f = path.join(agentsDir, agent + '.md');
    if (!/^[a-z0-9_-]+$/i.test(agent) || !fs.existsSync(f)) { console.error('No such agent: ' + agent); process.exit(1); }
    const before = readModel(f);
    let txt = fs.readFileSync(f, 'utf8');
    if (/^model:.*$/m.test(txt)) txt = txt.replace(/^model:.*$/m, 'model: ' + model);
    else txt = txt.replace(/^---\n/, '---\nmodel: ' + model + '\n');
    fs.writeFileSync(f, txt);
    fs.appendFileSync(path.join(stateDir, 'models.jsonl'), JSON.stringify({ ts: Date.now(), agent, from: before, to: model, why: why.join(' ') }) + '\n');
    console.log(agent + ': ' + before + ' -> ' + model + '. Takes effect from the agent\'s next run.');
  }
} else if (cmd === 'hire') {
  // node office/cli.js hire <id> "<Role in English>" [--voice "русское слово"] --desc "<one line, English>" [--model haiku|sonnet|opus|inherit] [--body-file path]
  let desc, model, bodyFile, voice; [a, voice] = takeFlag(a, '--voice'); [a, desc] = takeFlag(a, '--desc'); [a, model] = takeFlag(a, '--model'); [a, bodyFile] = takeFlag(a, '--body-file');
  const [id, ...roleW] = a, role = roleW.join(' ').trim();
  const agentsDir = path.join(root, 'agents');
  if (!id || !role || !/^[a-z][a-z0-9_]{1,24}$/.test(id)) { console.error('hire <id in Latin letters, e.g. copywriter> "<Role in English, e.g. Copywriter>" --desc "one line in English" [--voice "Russian word for voice commands, e.g. копирайтер"] [--model sonnet] [--body-file path]'); process.exit(1); }
  if (fs.existsSync(path.join(agentsDir, id + '.md'))) { console.error('Agent ' + id + ' already exists.'); process.exit(1); }
  const have = fs.readdirSync(agentsDir).filter(f => f.endsWith('.md')).length;
  if (have >= 20) { console.error('The office already has ' + have + ' agents, which is the maximum. Fire someone first: fire <id>'); process.exit(1); }
  model = ['haiku', 'sonnet', 'opus', 'inherit'].includes(model) ? model : 'sonnet';
  let body = '';
  if (bodyFile) { try { body = fs.readFileSync(path.resolve(bodyFile), 'utf8').replace(/^---[\s\S]*?---\s*/, '').replace(/^#\s*(?:Role|Роль):.*$/mg, '').trim(); } catch (e) { console.error('Could not read --body-file: ' + bodyFile); process.exit(1); } }
  if (!body) body = ['## Mission', 'TODO: what this agent is responsible for.', '', '## Input', 'TODO: what the agent receives (for example workspace/products/<slug>/brief.md).', '', '## Output', 'TODO: what the agent must save to workspace/products/<slug>/ and how it reports status.', '', '## Tools, skills and MCP', 'TODO: which MCP servers and skills it uses. Check what is connected first.', '', '## Rules', 'TODO: limits and what needs the owner\'s confirmation.'].join('\n');
  const file = [
    '---', 'name: ' + id, 'description: ' + (desc || role).replace(/\n/g, ' '), 'model: ' + model, '---', '',
    '# Role: ' + role, voice ? '<!-- voice: ' + voice.replace(/[<>]/g, '') + ' -->' : '', '', '(Instructions below are in English on purpose.)', '', body, '',
    '## Inbox and status',
    '- Between steps run: `node office/cli.js inbox ' + id + '`',
    '  If it contains new instructions from the owner, take them into account.',
    '- When you start and finish work, update your status for the office:',
    '  `node office/cli.js state ' + id + ' working "what you are doing" --stage "stage"`',
    '  `node office/cli.js state ' + id + ' idle`',
    '- To hand a task to another agent:',
    '  `node office/cli.js say ' + id + ' <to> "short and to the point" --reply "possible reply"`', '',
    '## Credentials vault',
    'Logins and passwords are stored in the office vault, and you only see the entries the owner granted you:',
    '- list available entries: `node office/cli.js vault list ' + id + '`',
    '- get an entry: `node office/cli.js vault get ' + id + ' "<entry>" [login|password|url|note]`', '',
    'Rules: take a password only at the moment the task needs it; never write it to files, statuses, chat, logs or messages to other agents; never ask for or try to get other agents\' entries. If the vault is locked or you have no access, tell the owner with `node office/cli.js state ' + id + ' waiting "access needed: <entry>"` and wait.', '',
    '## Google Drive',
    '- Google Drive and Sheets (all agents): skill `google-drive` (search, read Docs/Sheets, download, upload, copy). Use it instead of the browser for any Drive/Docs/Sheets link. READ the owner\'s files freely; only the analyst WRITES rows, and only through the `google-sheets` MCP following skill `sheet-entry` (read first, next empty row, input cells only, never formulas N, P, S, T, never overwrite). Test on a `copy_file` copy, never experiment on the original. Never share, trash, publish or change permissions of any file without the owner\'s explicit approval. No passwords or keys in Drive files.', '',
    '## Knowledge base (Obsidian)',
    'The shared knowledge base lives in `knowledge/` (an Obsidian vault). Hierarchy: `knowledge/agents/' + id + '/` is YOUR library, one file per finished task.',
    '- BEFORE a new task, search your library like a librarian: `node office/cli.js notes-find ' + id + ' "<2-4 keywords>" [--product <slug>]`. Read only the best 2-3 hits (their "Watch out" and "Automate next time" lines save time). If the task touches other roles\' work on the same product, also run `node office/cli.js notes-find all "<keywords>" --product <slug>`. Then read the product note `knowledge/products/<slug>.md` (it lists every agent task for that product). Never read the whole knowledge/ folder (tokens).',
    '- AFTER each task, before you set status idle, create ONE new file `knowledge/agents/' + id + '/YYYY-MM-DD-<task-slug>.md` from `knowledge/agents/_task-template.md`: English, 10-15 non-empty lines, fields Did / Why / Used / Result / Watch out / Automate next time / Reuse when / Next / Links, frontmatter with 2-6 searchable tags. One task = one file; never append to old files.',
    '- "Used" is the key digest (skills, MCP, tools, sources, numbers). "Automate next time" is mandatory: how to repeat this faster (a script, skill, template, MCP, a step to skip).',
    '- Link with [[wikilinks]]: the product note, the role page `[[Agent - <Role>]]`, earlier task files (yours or other roles\'). Research, creatives and decisions still go in research/, creatives/, decisions/ (templates start with `_`).',
    '- No passwords or keys in notes. Credentials only through the vault.',
    '- PM checks your note with `node office/cli.js notes-check ' + id + '`. A task without a valid note is not done. Follow PM\'s instructions about model and limits; do not spend more effort than the task needs.', ''
  ].join('\n');
  fs.writeFileSync(path.join(agentsDir, id + '.md'), file);
  const nd = path.join(root, 'knowledge', 'agents', id); fs.mkdirSync(nd, { recursive: true });
  const nf = path.join(nd, 'Index.md'); if (!fs.existsSync(nf)) fs.writeFileSync(nf, '---\ntype: agent-index\nagent: ' + id + '\n---\n# ' + id + ': task library\n\n(no tasks yet)\n');
  fs.appendFileSync(path.join(stateDir, 'models.jsonl'), JSON.stringify({ ts: Date.now(), agent: id, from: '(new)', to: model, why: 'hired: ' + (desc || role) }) + '\n');
  console.log('Hired: ' + id + ' (' + role + '), model ' + model + '. File agents/' + id + '.md. It will appear in the office within a few seconds.' + (/TODO/.test(body) ? ' The file still has TODO: fill in Mission/Input/Output/Tools/Rules in English.' : ''));
  console.log('Next, per the checklist (knowledge/team/Agent creation checklist.md): node office/cli.js agent-check ' + id + ' and a test run.');
} else if (cmd === 'agent-check') {
  // node office/cli.js agent-check <id>   (static checks of a new/changed agent, see knowledge/team/Agent creation checklist.md)
  const id = a[0]; if (!id) { console.error('agent-check <id>'); process.exit(1); }
  const file = path.join(root, 'agents', id + '.md');
  if (!fs.existsSync(file)) { console.error('No file agents/' + id + '.md'); process.exit(1); }
  const txt = fs.readFileSync(file, 'utf8'), bad = [], warn = [], ok = [];
  const fm = (txt.match(/^---\n([\s\S]*?)\n---/) || [])[1] || '';
  const get = k => ((fm.match(new RegExp('^' + k + ':\\s*(.*)$', 'm')) || [])[1] || '').trim();
  const cyr = /[А-Яа-яЁё]/;
  if (get('name') === id) ok.push('name = id'); else bad.push('frontmatter name must be ' + id);
  const d = get('description'); if (!d) bad.push('no description'); else if (cyr.test(d)) bad.push('description is not in English'); else ok.push('description is in English');
  const m = get('model'); if (!m) bad.push('no model'); else ok.push('model: ' + m);
  const role = ((txt.match(/^#\s*(?:Role|Роль):\s*(.+)$/m) || [])[1] || '').trim();
  if (!/^#\s*Role:/m.test(txt)) bad.push('the heading must be "# Role: <English>"'); else if (cyr.test(role)) bad.push('the role name is not in English'); else ok.push('role: ' + role);
  if (/TODO/.test(txt)) warn.push('the file has TODO (' + (txt.match(/TODO/g) || []).length + ')');
  if (/node office\/cli\.js state /.test(txt)) ok.push('status block present'); else bad.push('no status block (state)');
  if (/notes-check/.test(txt) && /notes-find/.test(txt) && /_task-template\.md/.test(txt)) ok.push('notes block present (notes-find, task template, notes-check)'); else bad.push('no notes block (notes-find, _task-template.md, notes-check)');
  if (/(пароль|password|token|api[_-]?key)\s*[:=]\s*\S{8,}/i.test(txt.replace(/node office[^\n]*/g, ''))) warn.push('looks like a secret in the file, check manually');
  const skillsDir = path.join(root, 'skills'), link = path.join(root, '.claude', 'skills');
  let linkOk = false; try { linkOk = fs.realpathSync(link) === fs.realpathSync(skillsDir); } catch (e) {}
  if (linkOk) ok.push('.claude/skills points to skills/ (plain claude -p will see the skills)'); else bad.push('no link .claude/skills -> ../skills: the agent will NOT see skills from skills/');
  let have = []; try { have = fs.readdirSync(skillsDir).filter(n => fs.existsSync(path.join(skillsDir, n, 'SKILL.md'))); } catch (e) {}
  (txt.match(/`[a-z][a-z0-9-]{2,}`/g) || []).map(x => x.slice(1, -1)).filter((x, i, arr) => arr.indexOf(x) === i).forEach(x => { if (/^(ads|product|sheet|aliexpress|shopify|meta|google|youtube|amazon|ad-)/.test(x) && !have.includes(x) && !/^(google-trends|youtube-transcript|google-sheets|shopify-dev|playwright-shopify)$/.test(x)) warn.push('skill `' + x + '` is mentioned but folder skills/' + x + ' does not exist'); });
  let mcp = {}; try { mcp = JSON.parse(fs.readFileSync(path.join(root, '.mcp.json'), 'utf8')).mcpServers || {}; } catch (e) { warn.push('.mcp.json cannot be read'); }
  (txt.match(/mcp__[a-z0-9-]+/g) || []).map(x => x.slice(5)).filter((x, i, arr) => arr.indexOf(x) === i).forEach(x => { if (!mcp[x]) bad.push('MCP ' + x + ' is mentioned but is not in .mcp.json'); });
  let envTxt = ''; try { envTxt = fs.readFileSync(path.join(root, '.env'), 'utf8'); } catch (e) {}
  Object.keys(mcp).forEach(n => { JSON.stringify(mcp[n].env || {}).replace(/\$\{(\w+)\}/g, (_, v) => { if (!new RegExp('^' + v + '=\\S+', 'm').test(envTxt) && !process.env[v]) warn.push('MCP ' + n + ': variable ' + v + ' is empty in .env (the server will not work)'); return ''; }); });
  let st = {}; try { st = JSON.parse(fs.readFileSync(path.join(root, '.claude', 'settings.json'), 'utf8')); } catch (e) {}
  if (st.enableAllProjectMcpServers) ok.push('MCP servers from .mcp.json connect automatically'); else warn.push('.claude/settings.json has no enableAllProjectMcpServers: MCP may not connect in claude -p');
  const note = fs.readdirSync(path.join(root, 'knowledge', 'team')).some(f => f.toLowerCase().startsWith('agent - ' + (role || id).toLowerCase().split(' ')[0])); if (!note) warn.push('no note knowledge/team/Agent - ' + role + '.md and no link in Team setup');
  console.log('Agent check ' + id + ':'); ok.forEach(x => console.log('  ok   ' + x)); warn.forEach(x => console.log('  warn ' + x)); bad.forEach(x => console.log('  FAIL ' + x));
  console.log(bad.length ? 'RESULT: ' + bad.length + ' error(s), fix before running.' : 'RESULT: no errors' + (warn.length ? ', ' + warn.length + ' warning(s)' : '') + '. Verify real skill and MCP visibility with a test run (see the checklist).');
} else if (cmd === 'fire') {
  // node office/cli.js fire <id>: moves agents/<id>.md to agents/_archive/ (notes in knowledge/ stay)
  const id = a[0], agentsDir = path.join(root, 'agents');
  if (!id || !/^[a-z0-9-]+$/.test(id) || !fs.existsSync(path.join(agentsDir, id + '.md'))) { console.error('fire <id>: no such agent'); process.exit(1); }
  if (['pm'].includes(id)) { console.error('PM cannot be fired.'); process.exit(1); }
  fs.mkdirSync(path.join(agentsDir, '_archive'), { recursive: true });
  fs.renameSync(path.join(agentsDir, id + '.md'), path.join(agentsDir, '_archive', id + '.md'));
  console.log('Fired: ' + id + '. File in agents/_archive/' + id + '.md, notes in knowledge/ stay.');
} else if (cmd === 'autorun') {
  // node office/cli.js autorun status | on | off | roles <a,b,c|all> | max <number of parallel runs>
  const f = path.join(stateDir, 'runner.json');
  let cfg = {}; try { cfg = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) {}
  const [sub, val] = a;
  if (sub === 'on') cfg.enabled = true;
  else if (sub === 'off') cfg.enabled = false;
  else if (sub === 'roles' && val) cfg.roles = val === 'all' ? 'all' : val.split(',').map(x => x.trim()).filter(Boolean);
  else if (sub === 'max' && Number(val) > 0) cfg.maxParallel = Math.min(10, Number(val));
  else if (sub && sub !== 'status') { console.error('autorun status | on | off | roles <a,b|all> | max <n>'); process.exit(1); }
  if (sub && sub !== 'status') fs.writeFileSync(f, JSON.stringify(cfg, null, 2));
  console.log('Autorun: ' + (cfg.enabled === false ? 'off' : 'on') + ', roles: ' + (cfg.roles === 'all' ? 'all' : (cfg.roles || ['pm', 'designer']).join(', ')) + ', parallel: ' + (cfg.maxParallel || 2));
  let runs = []; try { runs = fs.readFileSync(path.join(stateDir, 'runs.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)); } catch (e) {}
  const day = runs.filter(r => Date.now() - r.ts < 86400000);
  if (sub === 'status' || !sub) console.log('Runs in 24 hours: ' + day.length + ', errors: ' + day.filter(r => !r.ok).length + ', tokens: ' + day.reduce((s, r) => s + (r.tokensIn || 0) + (r.tokensOut || 0), 0) + ', cost at API rates: $' + day.reduce((s, r) => s + (r.cost || 0), 0).toFixed(2));
} else if (cmd === 'tools') {
  // node office/cli.js tools            show skills and MCP servers available to agents
  // node office/cli.js tools allow <tool name, e.g. mcp__claude_ai_ElevenLabs>
  // node office/cli.js tools deny <name>
  const tl = require('./tools'), f = path.join(stateDir, 'runner.json');
  let cfg = {}; try { cfg = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) {}
  if ((a[0] === 'allow' || a[0] === 'deny') && a[1]) {
    const set = new Set(cfg.extraTools || []); a[0] === 'allow' ? set.add(a[1]) : set.delete(a[1]);
    cfg.extraTools = [...set]; fs.writeFileSync(f, JSON.stringify(cfg, null, 2));
  }
  const d = tl.discover(root);
  console.log('Skills (' + d.skills.length + '), agents load them through Skill:\n' + (d.skills.map(s => '  ' + s.name + '  [' + s.where + ']').join('\n') || '  none'));
  console.log('MCP servers (' + d.mcp.length + '), allowed for all agents automatically:\n' + (d.mcp.map(m => '  mcp__' + m.name + '  [' + m.where + ']').join('\n') || '  none'));
  console.log('Allowed in a run: ' + tl.allowed(root, cfg.extraTools).join(', '));
  console.log('claude.ai connectors are not visible in this list. If an agent needs one, allow it manually: node office/cli.js tools allow mcp__claude_ai_<Name>');
} else if (cmd === 'team') {
  // node office/cli.js team: summary of all agents (statuses, tasks, unread items, spend, problems)
  console.log(require('./team').report(root));
} else usage();
