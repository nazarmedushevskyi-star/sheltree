'use strict';
// Agent autorun: watches workspace/inbox/<agent>.jsonl and, when a task or direction arrives,
// starts `claude -p` with the agent's instructions (agents/<agent>.md) and the model from its header.
// Settings: workspace/state/runner.json (changed by the button in the office and `node office/cli.js autorun ...`).
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const tools = require('./tools');
const team = require('./team');

module.exports = function createRunner(opt) {
  const { ROOT, bin, listAgents } = opt;
  const onChange = opt.onChange || (() => {}), onFinish = opt.onFinish || (() => {}), log = opt.log || console.log;
  const STATE = path.join(ROOT, 'workspace', 'state'), INBOX = path.join(ROOT, 'workspace', 'inbox'), AGENTS = path.join(ROOT, 'agents');
  const CFG = path.join(STATE, 'runner.json'), RUNS = path.join(STATE, 'runs.jsonl'), LOGS = path.join(ROOT, 'workspace', 'logs');
  fs.mkdirSync(STATE, { recursive: true }); fs.mkdirSync(INBOX, { recursive: true }); fs.mkdirSync(LOGS, { recursive: true });
  const num = (v, d) => (Number(v) > 0 ? Number(v) : d);
  const DEF = {
    enabled: true, roles: 'all',
    maxParallel: num(process.env.OFFICE_MAX_PARALLEL, 2), maxPerHour: num(process.env.OFFICE_MAX_RUNS_HOUR, 12), timeoutMin: num(process.env.OFFICE_RUN_TIMEOUT_MIN, 25)
  };
  const running = new Map(), history = new Map(), timeoutStreak = new Map(), targetStreak = new Map();
  // Kill the agent process together with everything it started (MCP servers, the browser): they live in one process group.
  function killTree(child) {
    try { process.kill(-child.pid, 'SIGKILL'); return; } catch (e) {}
    try { child.kill('SIGKILL'); } catch (e) {}
  }

  function config() {
    let c = {}; try { c = JSON.parse(fs.readFileSync(CFG, 'utf8')); } catch (e) {}
    const roles = c.roles === 'all' ? 'all' : Array.isArray(c.roles) ? c.roles.map(String) : DEF.roles;
    return { enabled: c.enabled !== false, roles, maxParallel: num(c.maxParallel, DEF.maxParallel), maxPerHour: num(c.maxPerHour, DEF.maxPerHour), timeoutMin: num(c.timeoutMin, DEF.timeoutMin), extraTools: Array.isArray(c.extraTools) ? c.extraTools.map(String) : [],
      effort: Object.assign({ pm: 'max', researcher: 'max', 'meta_ads': 'max', critic: 'max', scaler: 'max', developer: 'xhigh', 'designer_organic': 'xhigh', 'designer_meta': 'xhigh', photojournalist: 'xhigh', smm: 'high' }, c.effort || {}), timeouts: Object.assign({ 'designer_organic': 90, 'designer_meta': 90, developer: 60, researcher: 60 }, c.timeouts || {}) };
  }
  function saveConfig(patch) {
    let c = {}; try { c = JSON.parse(fs.readFileSync(CFG, 'utf8')); } catch (e) {}
    fs.writeFileSync(CFG, JSON.stringify(Object.assign(c, patch), null, 2));
  }
  const inboxFile = id => path.join(INBOX, id + '.jsonl');
  function readInbox(id) {
    try { return fs.readFileSync(inboxFile(id), 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean); } catch (e) { return []; }
  }
  function markRead(id, ids) {
    if (!ids.size) return;
    const items = readInbox(id); let ch = false;
    items.forEach(m => { if (ids.has(m.id) && !m.read) { m.read = true; ch = true; } });
    if (ch) fs.writeFileSync(inboxFile(id), items.map(m => JSON.stringify(m)).join('\n') + '\n');
  }
  const pendingOf = id => readInbox(id).filter(m => !m.read && (m.type === 'task' || m.type === 'direction'));
  const stateFile = id => path.join(STATE, id + '.json');
  function readState(id) { try { return JSON.parse(fs.readFileSync(stateFile(id), 'utf8')); } catch (e) { return null; } }
  function writeState(id, status, task, stage) { fs.writeFileSync(stateFile(id), JSON.stringify({ status, task, stage, updatedAt: Date.now() })); }

  function agentFile(id) { try { return fs.readFileSync(path.join(AGENTS, id + '.md'), 'utf8'); } catch (e) { return null; } }
  function modelOf(txt) { const m = txt.match(/^model:\s*(\S+)/m); return m && m[1] !== 'inherit' ? m[1] : ''; }
  function roleOf(txt, id) { const m = txt.match(/^#\s*(?:Role|Роль):\s*(.+)$/m); return m ? m[1].trim() : id; }

  const safe = f => { try { return f(); } catch (e) { return '(report unavailable: ' + e.message + ')'; } };
  function buildPrompt(id, role) {
    const isPm = id === 'pm';
    return [
      'You are the "' + id + '" agent (' + role + ') of the Sheltree team (a senior AI office that builds and grows an Amazon brand: Helium 10 research, Shopify brand store, creatives, organic social, Meta ads). Your full role instructions are in your system prompt. This is an automatic run started by the office; the owner is not watching.',
      'Do this now:',
      '1. Run `node office/cli.js inbox ' + id + '` and read every new message and task.',
      '2. Set your status: `node office/cli.js state ' + id + ' working "<short task>" --stage "<stage>"`.',
      '3. Search your task library first: `node office/cli.js notes-find ' + id + ' "<keywords>"` (add `--product <slug>`; use `all` to include other roles), read only the best 2-3 hits and the product note (do not read the whole knowledge/ folder).',
      '4. Do the task fully and carefully, following your instructions. If a task says to start after something that is not done yet (check the files/status), do not start: set status waiting (`node office/cli.js state ' + id + ' waiting "<what you wait for>"`)' + (isPm ? ', tell the owner in your final answer, and stop.' : ', report it to PM with `node office/cli.js assign ' + id + ' pm "blocked: <why>"` and stop.'),
      '5. When finished: create ONE new task note `knowledge/agents/' + id + '/YYYY-MM-DD-<slug>.md` from `knowledge/agents/_task-template.md` (English, 10-15 lines, incl. Used and Automate next time) and set `node office/cli.js state ' + id + ' idle`.',
      isPm ? '6. As PM you coordinate: hand work out with `node office/cli.js assign pm <agent> "<full task with context>"`, choose cheap models with `node office/cli.js model`, check notes with `node office/cli.js notes-check`. Do not do the other agents\' work yourself. When an agent reports a finished step, verify its note, then assign the next step of the chain or close it.'
           : '6. Report to PM: `node office/cli.js assign ' + id + ' pm "<one line: what is done + key file paths>"`. Do not assign work to other agents yourself unless your instructions say so.',
      'Tools policy: (a) For any job covered by one of your available skills, load it with the Skill tool BEFORE you build anything; check which skills you have. (b) Use connected MCP tools (mcp__*) instead of writing your own scripts whenever one fits the job. Google Drive is available to every agent through the claude.ai connector (skill `google-drive`): for any Drive/Docs/Sheets link or file, use it instead of the browser. (c) Never silently replace a missing professional tool with a weak workaround (for example the macOS `say` robot voice or a home-made script for a final ad). If a needed skill or MCP is not available, finish what you can as a clearly labelled DRAFT and tell ' + (isPm ? 'the owner' : 'PM (`node office/cli.js assign ' + id + ' pm "missing tool: <what and why>"`)') + ' exactly what is missing so it can be connected.',
      isPm ? 'CURRENT TEAM STATUS (generated just now by `node office/cli.js team`; run it again any time to refresh). Use it to control the team: unblock waiting agents, notice stuck or failing runs, watch cost, and do not hand work to someone who is already busy:\n' + safe(() => team.report(ROOT)) : '',
      'HOW YOU TALK: everything you say to the owner or PM (your final answer, reports, status text) is short, human and maximally respectful (owner, 2026-12-12): polite and professional, address the owner as \"сэр\" or \"владелец\" and formally (\"Вы\"), like a calm senior butler-assistant (Jarvis), no slang, no jokes, no emoji, never robotic: 1-4 plain sentences in the owner\'s language, no headers, no bullet lists, no labels such as "Assigned", "Done:" or "Summary", no recap of your steps, no inventory of files. Give only what he needs: the result, the one decision he must make (if any), and the full paths of the files he must open (one per line). Details belong in files and notes, not in the message.',
      'COMPLETION TARGET: when your task asks for a number of results (for example "find 5 products"), register it at the start with `node office/cli.js target ' + id + ' set <n> "<what>"` and update `node office/cli.js target ' + id + ' done <k>` after every finished item. Do not end your turn and do not write the final answer while done < target: keep working until the target is reached (the office restarts you if you stop early). Only a hard blocker allows stopping: then run `node office/cli.js target ' + id + ' blocked "<reason>"`. When the target is reached or the task has no number, run `node office/cli.js target ' + id + ' clear`.',
      'OWNER PRIORITY (standing rule): the owner\'s orders override everything. Obey at once and do not postpone them to "after the current step". If an owner message arrives, drop the current step and do what the owner says first; keep progress in files so work can resume. If the owner says stop, stop working, take a break or get up from the computer: stop immediately, save your progress file, set `node office/cli.js state ' + id + ' idle` and end the run without starting anything new. Never refuse or delay an owner order because you are busy.',
      'LINKS (owner, 2026-12-17): before you give or insert ANY link (sheet, Shopify, Telegram, reports, notes, messages), check that it opens the right page: `node scripts/link-check.js <url> [url ...]` (or `-` with text on stdin), and open it in your browser tab when in doubt. Every link is a full https:// address on its own line or separated by a space; never glue two links together. A link that does not open is never given: find the right one or leave it out.',
      'Final answer: 2-4 sentences in Russian for the owner: what you did, where the files are, what is next. Never print passwords or keys. The working directory is the project root.'
    ].filter(Boolean).join('\n');
  }

  function persist() {
    const o = {}; running.forEach((r, id) => { o[id] = { since: r.since, activity: r.activity, model: r.model }; });
    try { fs.writeFileSync(path.join(STATE, 'running.json'), JSON.stringify(o)); } catch (e) {}
  }

  function activityOf(ev) {
    const out = [];
    (ev.message && ev.message.content || []).forEach(c => {
      if (c.type !== 'tool_use') return;
      const i = c.input || {};
      out.push(c.name + (i.skill ? ': ' + String(i.skill) : i.command ? ': ' + String(i.command).replace(/\s+/g, ' ').slice(0, 70) : i.file_path ? ': ' + path.basename(String(i.file_path)) : i.query ? ': ' + String(i.query).slice(0, 50) : ''));
    });
    return out.pop() || '';
  }

  function start(id, cfg) {
    const txt = agentFile(id); if (!txt) return;
    const unread = readInbox(id).filter(m => !m.read), startIds = new Set(unread.map(m => m.id));
    const model = modelOf(txt), role = roleOf(txt, id);
    // Auto-register the completion target when the task text names a number of products and the agent has none yet (the agent may forget to).
    if (id === 'researcher') { try {
      const tf = path.join(STATE, 'target-' + id + '.json');
      if (!fs.existsSync(tf)) {
        const all = unread.filter(m => m.type !== 'info').map(m => String(m.text || '')).join(' \n ');
        const m1 = all.match(/(?:find|найди|найти|ищи|нужно|надо|need|look for)\D{0,25}?(\d{1,3})\s*(?:products?|товар|продукт)/i) || all.match(/(\d{1,3})\s*(?:products?|товар|продукт)/i);
        const n = m1 ? parseInt(m1[1], 10) : 0;
        if (n >= 2 && n <= 200) fs.writeFileSync(tf, JSON.stringify({ target: n, done: 0, what: 'auto from task text', blocked: '', ts: Date.now() }));
      }
    } catch (e) {} }
    const body = txt.replace(/^---[\s\S]*?---\s*/, '');
    const args = ['-p', buildPrompt(id, role), '--output-format', 'stream-json', '--verbose', '--no-session-persistence', '--permission-mode', 'acceptEdits',
      '--append-system-prompt', body, '--allowedTools', tools.allowed(ROOT, cfg.extraTools).join(',')].concat(model ? ['--model', model] : [], cfg.effort[id] ? ['--effort', cfg.effort[id]] : []);
    // All agents: ONE shared Chrome (port 9334, profile workspace/browser-profile) must be up BEFORE the agent starts, so the owner never has to launch it.
    // It is started detached, so it outlives the run and the filled (unsaved) form stays on screen. Sign-in is done once by the owner; the profile keeps it.
    {   // owner, 2026-12-15: every agent works in the agents' Chrome (port 9334, the agents' own signed-in profile), so open it before ANY agent run
      try {
        const cp = require('child_process');
        const up = () => cp.spawnSync('curl', ['-s', '--max-time', '2', 'http://localhost:9334/json/version'], { stdio: 'ignore' }).status === 0;
        let ownMode = false; try { ownMode = fs.readFileSync(path.join(ROOT, 'workspace', 'browser-mode'), 'utf8').trim() === 'own'; } catch (e) {}
        if (!up() && !ownMode) {
          cp.spawnSync('bash', [path.join(ROOT, 'scripts', 'open-browser.sh')], { cwd: ROOT, stdio: 'ignore' });
          for (let i = 0; i < 20 && !up(); i++) cp.spawnSync('sleep', ['1']);
        }
      } catch (e) {}
    }
    const r = { since: Date.now(), activity: 'starting', model: model || 'default', startIds, stopped: false, spawnErr: null, result: null, err: '', turns: 0 };
    let child;
    try { child = spawn(bin, args, { cwd: ROOT, detached: true, stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, { OFFICE_RUN: '1', OFFICE_AGENT: id }) }); }
    catch (e) { r.spawnErr = String(e.message || e); return finish(id, r, null); }
    r.child = child;
    running.set(id, r); persist();
    const hist = (history.get(id) || []).filter(t => Date.now() - t < 3600000); hist.push(Date.now()); history.set(id, hist);
    writeState(id, 'working', 'started automatically', 'starting');
    log('Starting agent ' + id + ' (model: ' + r.model + ')');
    const logf = path.join(LOGS, id + '.log');
    const note = s => { try { fs.appendFileSync(logf, new Date().toISOString() + ' ' + s + '\n'); } catch (e) {} };
    const dis = tools.discover(ROOT);
    note('available: skills ' + dis.skills.length + ' (' + dis.skills.map(x => x.name).slice(0, 12).join(', ') + '), MCP: ' + (dis.mcp.map(x => x.name).join(', ') || 'none'));
    note('--- run, model ' + r.model + (cfg.effort[id] ? ', effort ' + cfg.effort[id] : '') + ', messages in inbox: ' + unread.length);
    let buf = '';
    child.stdout.on('data', d => {
      buf += d; let k;
      while ((k = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, k); buf = buf.slice(k + 1);
        let ev; try { ev = JSON.parse(line); } catch (e) { continue; }
        if (ev.type === 'assistant') { const a = activityOf(ev); if (a) { r.activity = a; r.turns++; note('> ' + a); persist(); onChange(); } }
        else if (ev.type === 'result') r.result = ev;
      }
    });
    child.stderr.on('data', d => { r.err = (r.err + d).slice(-400); });
    child.on('error', e => { r.spawnErr = e.code === 'ENOENT' ? 'claude not found (set CLAUDE_BIN)' : String(e.message || e); });
    const tmo = Object.prototype.hasOwnProperty.call(cfg.timeouts, id) ? Number(cfg.timeouts[id]) : cfg.timeoutMin; // 0 = no time limit for this agent
    if (tmo > 0) r.timer = setTimeout(() => { r.err = 'timeout ' + tmo + ' min'; killTree(child); }, tmo * 60000);
    child.on('close', code => { clearTimeout(r.timer); finish(id, r, code); });
    onChange();
  }

  function finish(id, r, code) {
    running.delete(id); persist();
    if (r.interrupted) { // owner sent a new order: this run was cut on purpose; unread items stay unread so the restart sees them all
      try { fs.appendFileSync(RUNS, JSON.stringify({ ts: Date.now(), agent: id, model: r.model, ok: false, sec: Math.round((Date.now() - r.since) / 1000), turns: r.turns, cost: 0, tokensIn: 0, tokensOut: 0, note: 'interrupted by a new owner order' }) + '\n'); } catch (e) {}
      writeState(id, 'idle', '', '');
      log('Agent ' + id + ' interrupted by a new owner order, restarting');
      onChange(); setTimeout(() => { try { tick(); } catch (e) {} }, 400);
      return;
    }
    const res = r.result, ok = !r.stopped && !r.spawnErr && code === 0 && res && !res.is_error;
    const why = r.stopped ? 'stopped by the owner' : r.spawnErr || (res && res.is_error ? String(res.result || 'error').slice(0, 200) : '') || r.err.replace(/\s+/g, ' ').slice(0, 200) || ('exit code ' + code);
    const stillUnread = ok ? readInbox(id).filter(m => !m.read && r.startIds.has(m.id)) : [];
    // A run cut by the time limit is not a failure of the task: leave the tasks unread so the agent restarts at once and continues
    // from its notes / progress file. After 3 time-outs in a row give up and ask the owner (no endless loop).
    const timedOut = !ok && !r.stopped && !r.spawnErr && /^timeout/.test(r.err || '');
    const streak = timedOut ? (timeoutStreak.get(id) || 0) + 1 : 0; timeoutStreak.set(id, streak);
    // Completion target (`cli.js target`): while the agent has not reached it (and is not blocked) it is restarted at once, up to 1000 runs in a row (also after a crash).
    let tgt = null; try { tgt = (!r.stopped && !r.spawnErr) ? JSON.parse(fs.readFileSync(path.join(STATE, 'target-' + id + '.json'), 'utf8')) : null; } catch (e) {}
    const short = !!(tgt && Number(tgt.target) > Number(tgt.done || 0) && !tgt.blocked);
    const sStreak = short ? (targetStreak.get(id) || 0) + 1 : 0; targetStreak.set(id, sStreak);
    const keepGoing = short && (sStreak <= 1000 || Number(tgt.target) >= 100000);   // effectively never gives up: crashes and early endings restart the agent until the target is reached
    const progress = tgt ? (tgt.done || 0) + '/' + tgt.target : '';
    const retry = (timedOut && streak < 3) || keepGoing;
    if (r.spawnErr && /not found/.test(r.spawnErr)) saveConfig({ enabled: false });
    else if (retry) {
      const msg = keepGoing ? 'Your previous run ended but the target is NOT reached (' + progress + (tgt.what ? ', ' + tgt.what : '') + '). The owner wants you to keep going until it is reached: continue the SAME task from your progress file and notes, do not repeat finished work, do not report a shortfall, do not stop. Update the target with `node office/cli.js target ' + id + ' done <n>` after every finished item.'
        : 'Your previous run was cut by the time limit (' + r.err + '). Continue the SAME unread task from your progress file and notes; do not start over and do not repeat finished work. Save progress more often.';
      try { fs.appendFileSync(inboxFile(id), JSON.stringify({ id: 'to' + Date.now().toString(36), ts: Date.now(), type: 'info', from: 'office', text: msg, read: false }) + '\n'); } catch (e) {}
    }
    else if (!r.spawnErr) markRead(id, r.startIds); // do not loop on failure: the owner will see the status and write again
    const st = readState(id);
    if (retry) writeState(id, 'idle', '', '');
    else if (short) writeState(id, 'waiting', 'target ' + progress + ' not reached after 10 runs in a row', 'owner needed');
    else if (!ok && !r.stopped) writeState(id, 'waiting', 'run error: ' + why, 'owner needed');
    else if (r.stopped) writeState(id, 'idle', '', '');
    else if (st && st.status === 'working') writeState(id, 'idle', '', '');
    const u = (res && res.usage) || {};
    try {
      fs.appendFileSync(RUNS, JSON.stringify({ ts: Date.now(), agent: id, model: r.model, ok: !!ok, sec: Math.round((Date.now() - r.since) / 1000), turns: res && res.num_turns || r.turns, cost: res && res.total_cost_usd || 0,
        tokensIn: (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0), tokensOut: u.output_tokens || 0, note: ok ? (stillUnread.length ? 'agent did not read the inbox' : '') : why }) + '\n');
    } catch (e) {}
    log('Agent ' + id + ' finished: ' + (ok ? 'ok' : 'failed (' + why + ')'));
    onFinish(id, { ok: !!ok, stopped: r.stopped, retry, incomplete: keepGoing, progress, text: ok ? String(res.result || '').trim() : '', err: ok ? '' : why });
    onChange();
    if (retry) setTimeout(() => { try { tick(); } catch (e) {} }, 400);
  }

  let held = false, pausedIds = new Set();   // held: nothing new starts (running steps finish); paused: roles that only start for the owner's own messages
  function tick() {
    const cfg = config(); if (!cfg.enabled || held) return;
    const ids = listAgents().map(a => a.id).filter(id => cfg.roles === 'all' || cfg.roles.includes(id));
    const cand = [];
    ids.forEach(id => { if (running.has(id)) return; const p = pendingOf(id); if (!p.length) return; if (pausedIds.has(id) && p.every(m => m.from === 'pipeline' || m.from === 'office')) return; cand.push({ id, ts: p[0].ts }); });
    cand.sort((a, b) => a.ts - b.ts);
    for (const c of cand) {
      if (running.size >= cfg.maxParallel) break;
      if ((history.get(c.id) || []).filter(t => Date.now() - t < 3600000).length >= cfg.maxPerHour) continue;
      start(c.id, cfg);
    }
  }

  function stop(id) {
    const targets = id === 'all' ? [...running.keys()] : running.has(id) ? [id] : [];
    targets.forEach(t => { const r = running.get(t); r.stopped = true; killTree(r.child); });
    return targets.length;
  }
  // New owner order for an agent that is busy: cut its current run; the loop restarts it at once with all unread messages.
  function interrupt(id) {
    const r = running.get(id); if (!r) return false;
    r.interrupted = true; killTree(r.child);
    const h = history.get(id); if (h && h.length) h.pop(); // an owner restart must not eat the hourly run limit
    return true;
  }
  // Owner says "stop / stop working / get up from the computer": kill the runs, drop unread tasks, set idle (agents leave their desks).
  function halt(ids) {
    const all = !ids || ids === 'all' ? listAgents().map(a => a.id) : ids;
    all.forEach(id => {
      const r = running.get(id); if (r) { r.stopped = true; killTree(r.child); }
      const un = new Set(readInbox(id).filter(m => !m.read && (m.type === 'task' || m.type === 'direction')).map(m => m.id)); markRead(id, un);
      writeState(id, 'idle', '', '');
    });
    onChange(); return all;
  }
  function setEnabled(v) { saveConfig({ enabled: !!v }); if (!v) halt('all'); onChange(); }   // switching off = kill runs AND drop queued tasks
  function status() {
    const cfg = config();
    return { enabled: cfg.enabled, roles: cfg.roles, maxParallel: cfg.maxParallel,
      running: [...running.entries()].map(([id, r]) => ({ id, sec: Math.round((Date.now() - r.since) / 1000), activity: r.activity, model: r.model })) };
  }
  // OWNER RULE (2026-12-03): an office restart (code change, crash, reboot) must NEVER replay old tasks. Everything unread at boot is dropped.
  try { listAgents().forEach(a => { const un = new Set(pendingOf(a.id).map(m => m.id)); if (un.size) { markRead(a.id, un); log('Boot: dropped ' + un.size + ' stale unread task(s) of ' + a.id + ' (no replay after restart)'); } const st = readState(a.id); if (st && st.status === 'working') writeState(a.id, 'idle', '', ''); }); } catch (e) {}
  const setHold = v => { held = !!v; }, setPaused = a => { pausedIds = new Set(a || []); };
  return { tick, stop, interrupt, halt, setEnabled, setHold, setPaused, config, saveConfig, status, isRunning: id => running.has(id) };
};
