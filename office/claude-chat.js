'use strict';
// Direct Claude Code chat for the owner in Telegram (owner, 2026-12-18): ordinary bot messages go to a full Claude Code
// session on this Mac (not to the PM). One conversation is kept between messages (--resume), /new starts a fresh one.
// Full access: the home folder, no permission prompts, the project's MCP servers, skills and hooks (cwd = agents-team).
// Files: Claude puts lines "[[send: /absolute/path]]" in its answer, the bot sends those files to the chat.
const fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');

module.exports = function createClaudeChat(o) {
  const ROOT = o.ROOT, bin = o.bin || 'claude', log = o.log || (() => {});
  const STATE = path.join(o.STATE_DIR, 'claude-chat.json'), RUNS = path.join(o.STATE_DIR, 'runs.jsonl'), LOGF = path.join(ROOT, 'workspace', 'logs', 'claude-chat.log');
  const HOME = os.homedir(), SHOP = ROOT;
  const TIMEOUT_MIN = Number(process.env.TG_CLAUDE_TIMEOUT_MIN) || 45, MODEL = process.env.TG_CLAUDE_MODEL || '';
  let st = { sessionId: null, since: null };
  try { st = Object.assign(st, JSON.parse(fs.readFileSync(STATE, 'utf8'))); } catch (e) {}
  const save = () => { try { fs.writeFileSync(STATE, JSON.stringify(st, null, 1)); } catch (e) {} };
  const note = s => { try { fs.mkdirSync(path.dirname(LOGF), { recursive: true }); fs.appendFileSync(LOGF, new Date().toISOString() + ' ' + s + '\n'); } catch (e) {} };

  const SYSTEM = [
    'You are Claude Code, working directly for the owner of the Sheltree Amazon brand business through his Telegram bot (address him as "сэр"), on his own Mac. He writes or speaks to you from his phone; voice messages are transcribed locally and may contain recognition mistakes.',
    'You have full access: the whole home folder (' + HOME + '), the shell, the project MCP servers (Playwright browser, Shopify dev docs, Google Trends, YouTube transcripts, Canva, Figma), the claude.ai connectors (Google Drive and others) and all skills. No permission prompts: act, do not ask for approval of ordinary steps.',
    'At the start of a NEW conversation read the owner\'s main rules file "' + path.join(SHOP, 'CLAUDE.md') + '" and follow it (address and tone, store rules, links, never change things on your own initiative). The project folder is ' + SHOP + '; the agents office (Senior PM, Researcher, Developer, two Designers, Photojournalist, SMM, Meta Ads Manager, Critic, Scale Strategist) lives in ' + ROOT + ' and runs at http://localhost:4848. Hand a task to an agent only when the owner asks: `node office/cli.js assign pm <agent> "<task>"`.',
    'Before deleting anything, or spending money, ask the owner first and wait for his answer in the next message.',
    'Your final answer is sent to Telegram as plain text: write in Russian (or the owner\'s language), short and clear, no markdown tables, no headers, no **bold**. Long details go to a file you send.',
    'To send a file to the owner in Telegram, put a separate line `[[send: /absolute/path/to/file]]` in your final answer, one line per file (any type: photo, video, PDF, xlsx, zip...; up to 49 MB, larger videos are compressed automatically). Only real files that exist. Files the owner attached are given to you as paths.'
  ].join('\n');

  let cur = null;            // the running request
  const queue = [];          // requests waiting while Claude is busy

  function killTree(c) { try { process.kill(-c.pid, 'SIGTERM'); } catch (e) { try { c.kill('SIGTERM'); } catch (e2) {} } setTimeout(() => { try { process.kill(-c.pid, 'SIGKILL'); } catch (e) {} }, 3000); }

  function activityOf(ev) {
    let out = '';
    (ev.message && ev.message.content || []).forEach(c => {
      if (c.type !== 'tool_use') return;
      const i = c.input || {};
      out = c.name.replace(/^mcp__/, '') + (i.skill ? ': ' + i.skill : i.command ? ': ' + String(i.command).replace(/\s+/g, ' ').slice(0, 60) : i.file_path ? ': ' + path.basename(String(i.file_path)) : i.url ? ': ' + String(i.url).slice(0, 60) : i.query ? ': ' + String(i.query).slice(0, 50) : '');
    });
    return out;
  }

  // ctx: { done(text, files[]), progress(activity, sec) }
  function run(req) {
    const r = { req, since: Date.now(), activity: 'думаю', child: null, stopped: false, result: null, err: '', sid: null, turns: 0 };
    cur = r;
    const resume = st.sessionId;
    const args = ['-p', req.prompt, '--output-format', 'stream-json', '--verbose', '--dangerously-skip-permissions', '--add-dir', HOME, '--append-system-prompt', SYSTEM]
      .concat(resume ? ['--resume', resume] : [], MODEL ? ['--model', MODEL] : []);
    note('--- request' + (resume ? ' (resume ' + resume + ')' : ' (new conversation)') + ': ' + req.prompt.replace(/\s+/g, ' ').slice(0, 300));
    let child;
    try { child = spawn(bin, args, { cwd: ROOT, detached: true, stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, { OFFICE_TG_CLAUDE: '1' }) }); }
    catch (e) { r.err = String(e.message || e); return finish(r, null); }
    r.child = child;
    let buf = '';
    child.stdout.on('data', d => {
      buf += d; let k;
      while ((k = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, k); buf = buf.slice(k + 1);
        let ev; try { ev = JSON.parse(line); } catch (e) { continue; }
        if (ev.session_id) r.sid = ev.session_id;
        if (ev.type === 'assistant') { r.turns++; const a = activityOf(ev); if (a) { r.activity = a; note('  ' + a); } }
        if (ev.type === 'result') r.result = ev;
      }
    });
    child.stderr.on('data', d => { r.err = (r.err + d).slice(-2000); });
    child.on('error', e => { r.err = e.code === 'ENOENT' ? 'claude not found: ' + bin : String(e.message || e); });
    const timer = setTimeout(() => { r.timedOut = true; killTree(child); }, TIMEOUT_MIN * 60000);
    const tick = setInterval(() => { try { req.ctx.progress && req.ctx.progress(r.activity, Math.round((Date.now() - r.since) / 1000)); } catch (e) {} }, 5000);
    child.on('close', code => { clearTimeout(timer); clearInterval(tick); finish(r, code); });
  }

  function finish(r, code) {
    const res = r.result, sec = Math.round((Date.now() - r.since) / 1000);
    // a resumed session that no longer exists: forget it and retry once as a new conversation
    if (!res && !r.stopped && st.sessionId && /No conversation found|session.*not found/i.test(r.err) && !r.req.retried) {
      note('session ' + st.sessionId + ' not found, starting a new one'); st.sessionId = null; save();
      r.req.retried = true; cur = null; return run(r.req);
    }
    if (res && res.session_id) { if (st.sessionId !== res.session_id) { st.sessionId = res.session_id; st.since = st.since || Date.now(); save(); } }
    else if (r.sid && !st.sessionId) { st.sessionId = r.sid; st.since = Date.now(); save(); }
    try { fs.appendFileSync(RUNS, JSON.stringify({ ts: Date.now(), agent: 'claude', model: MODEL || 'default', ok: !!(res && !res.is_error), sec, turns: res && res.num_turns || r.turns, cost: res && res.total_cost_usd || 0, tokensIn: res && res.usage ? (res.usage.input_tokens || 0) + (res.usage.cache_read_input_tokens || 0) + (res.usage.cache_creation_input_tokens || 0) : 0, tokensOut: res && res.usage ? res.usage.output_tokens || 0 : 0, note: r.stopped ? 'stopped by owner' : r.timedOut ? 'timeout' : res && res.is_error ? String(res.result || '').slice(0, 200) : '' }) + '\n'); } catch (e) {}
    let text, files = [];
    if (r.stopped) text = '⏹ Остановил.';
    else if (r.timedOut) text = 'Не уложился в ' + TIMEOUT_MIN + ' мин, остановил. Напишите «продолжай», и я продолжу с того же места.';
    else if (res) {
      text = String(res.result || '').trim();
      const seen = new Set();
      text = text.replace(/^[ \t]*\[\[\s*send\s*:\s*([^\]\n]+?)\s*\]\][ \t]*$/gim, (m, p) => { p = p.trim().replace(/^['"`]|['"`]$/g, ''); if (p.startsWith('~')) p = path.join(HOME, p.slice(1)); if (!seen.has(p)) { seen.add(p); files.push(p); } return ''; }).replace(/\n{3,}/g, '\n\n').trim();
      if (res.is_error && !text) text = 'Ошибка Claude: ' + (res.subtype || 'unknown');
      if (!text && !files.length) text = 'Готово.';
    } else text = 'Claude не ответил' + (r.err ? ': ' + r.err.replace(/\s+/g, ' ').slice(0, 300) : ' (код ' + code + ')');
    note('--- done in ' + sec + ' s, ' + (res ? 'cost $' + (res.total_cost_usd || 0).toFixed(3) : 'no result') + (files.length ? ', files: ' + files.join(', ') : '') + (r.err && !res ? ', err: ' + r.err.slice(0, 300) : ''));
    cur = null;
    try { r.req.ctx.done(text, files); } catch (e) { log('Claude chat reply failed: ' + (e.message || e)); }
    const next = queue.shift(); if (next) run(next);
  }

  return {
    // returns 'started' or the place in the queue
    ask(prompt, ctx) { const req = { prompt, ctx }; if (cur) { queue.push(req); return queue.length; } run(req); return 0; },
    busy: () => !!cur,
    status: () => cur ? { sec: Math.round((Date.now() - cur.since) / 1000), activity: cur.activity, queued: queue.length } : null,
    stop() { const was = !!cur; queue.length = 0; if (cur && cur.child) { cur.stopped = true; killTree(cur.child); } return was; },
    reset() { st.sessionId = null; st.since = null; save(); },
    session: () => st.sessionId
  };
};
