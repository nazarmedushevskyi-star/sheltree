'use strict';
// Telegram bridge for the office (no dependencies, Node 18+). The bot polls Telegram (outbound only: no public IP or open port needed).
//  - Only the paired owner can give orders. Pairing: at start the console prints a one-time code; the owner sends "/start <code>" to the bot.
//  - Text goes to the PM (team chat) by default; "/researcher text", "@designer text" go straight to that agent; in a forum group each topic is one agent.
//  - Every message an agent writes in the office (answers, run results) is forwarded here. Creatives (designer) and photo results are sent as files.
//  - /status, /agents, /stop, /get <path>, /setup (create topics in a forum group), /id, /help.
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), crypto = require('crypto');

module.exports = function createTelegram(o) {
  const TOKEN = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  if (!TOKEN) return null;
  const BASE = (process.env.TELEGRAM_API_BASE || 'https://api.telegram.org').replace(/\/$/, '');
  const ROOT = o.ROOT, log = o.log || (() => {});
  const STATE_FILE = path.join(o.STATE_DIR, 'telegram.json');
  const HOME = os.homedir();
  const ROOTS = [path.join(ROOT, 'Creatives'), path.join(ROOT, 'Photos'), path.join(ROOT, 'Research'), path.join(ROOT, 'Reports'), path.join(ROOT, 'workspace', 'products'), path.join(ROOT, 'workspace', 'uploads')];
  const MAX_SEND = 49 * 1048576, MAX_DL = 20 * 1048576;
  let st = { ownerId: null, chatId: null, groupId: null, topics: {}, reports: true, guests: [] };
  let inviteCode = null;
  try { st = Object.assign(st, JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'))); } catch (e) {}
  const save = () => { try { fs.writeFileSync(STATE_FILE, JSON.stringify(st, null, 1), { mode: 0o600 }); } catch (e) {} };
  let code = st.ownerId ? null : crypto.randomBytes(3).toString('hex'), offset = 0, running = false, started = Date.now(), me = null;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const redact = s => String(s).split(TOKEN).join('***');

  async function api(method, params, files, timeoutMs) {
    const url = BASE + '/bot' + TOKEN + '/' + method;
    let init;
    if (files && Object.keys(files).length) {
      const fd = new FormData();
      Object.entries(params || {}).forEach(([k, v]) => fd.append(k, typeof v === 'object' ? JSON.stringify(v) : String(v)));
      Object.entries(files).forEach(([k, f]) => fd.append(k, new Blob([fs.readFileSync(f.path)]), f.name || path.basename(f.path)));
      init = { method: 'POST', body: fd };
    } else init = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(params || {}) };
    // a hard timer on top of the abort signal: a dead connection (sleep, VPN, wifi change) must never leave a request hanging forever
    const ms = timeoutMs || 60000, ac = new AbortController(), hard = new Promise((_, rej) => { setTimeout(() => { try { ac.abort(); } catch (e) {} rej(new Error('timed out after ' + Math.round(ms / 1000) + ' s')); }, ms + 3000); });
    init.signal = ac.signal; hard.catch(() => {});
    let r; try { r = await Promise.race([fetch(url, init), hard]); } catch (e) { throw new Error(redact('telegram ' + method + ': ' + (e.message || e))); }
    let j; try { j = await Promise.race([r.json(), hard]); } catch (e) { throw new Error('telegram ' + method + ': bad response ' + r.status); }
    if (!j.ok) throw new Error(redact('telegram ' + method + ': ' + (j.description || r.status)));
    return j.result;
  }

  // ---------- sending (one queue keeps the order) ----------
  let queue = Promise.resolve();
  const enqueue = fn => { queue = queue.then(fn).catch(e => log('Telegram send failed: ' + redact(e.message || e))); return queue; };
  const dest = agent => {
    if (st.groupId && st.topics[agent]) return { chat_id: st.groupId, message_thread_id: st.topics[agent] };
    if (st.groupId && agent === 'pm') return { chat_id: st.groupId };
    if (st.chatId) return { chat_id: st.chatId };
    return null;
  };
  // message ids kept so /clear can delete the chat (Telegram allows deleting messages younger than 48 h)
  st.msgs = Array.isArray(st.msgs) ? st.msgs : [];
  const track = m => { if (m && m.message_id && m.chat) { st.msgs.push([m.chat.id, m.message_id, Date.now()]); if (st.msgs.length > 1500) st.msgs = st.msgs.slice(-1500); save(); } return m; };
  async function clearAll(chatId, upTo) {
    const cutoff = Date.now() - 47 * 3600 * 1000, set = new Set(st.msgs.filter(x => x[0] === chatId && x[2] > cutoff).map(x => x[1]));
    // also sweep the id range below the newest message: ids are sequential per chat, Telegram skips ids it cannot delete (old, already gone)
    if (upTo) for (let i = upTo; i > Math.max(0, upTo - 3000); i--) set.add(i);
    const ids = [...set].sort((x, y) => y - x);
    let n = 0;
    for (let i = 0; i < ids.length; i += 100) {
      const part = ids.slice(i, i + 100);
      try { await api('deleteMessages', { chat_id: chatId, message_ids: part }); n += part.length; }
      catch (e) { for (const id of part) { try { await api('deleteMessage', { chat_id: chatId, message_id: id }); n++; } catch (e2) {} } }
    }
    st.msgs = st.msgs.filter(x => x[0] !== chatId || x[2] <= cutoff); save();
    return n;
  }
  function probe(f) { return new Promise(res => { const c = cp.spawn('ffmpeg', ['-hide_banner', '-i', f]); let e = ''; c.stderr.on('data', d => e += d); c.on('error', () => res({})); c.on('close', () => { const m = e.match(/Video:.*?,\s*(\d{2,5})x(\d{2,5})/), r = e.match(/rotate\s*:\s*(-?\d+)|displaymatrix: rotation of (-?[\d.]+)/), d = e.match(/Duration:\s*(\d+):(\d+):([\d.]+)/); let w = m ? +m[1] : 0, h = m ? +m[2] : 0; const rot = Math.abs(Math.round(+(r && (r[1] || r[2]) || 0))); if (rot === 90 || rot === 270) { const t = w; w = h; h = t; } res({ width: w, height: h, duration: d ? Math.round(+d[1] * 3600 + +d[2] * 60 + +d[3]) : 0 }); }); }); }
  const sendText = (d, text) => enqueue(async () => {
    const parts = []; let t = String(text || '').trim() || '(empty)';
    while (t.length > 4000) { let i = t.lastIndexOf('\n', 4000); if (i < 2000) i = 4000; parts.push(t.slice(0, i)); t = t.slice(i).trim(); }
    parts.push(t);
    for (const p of parts) track(await api('sendMessage', Object.assign({ text: p, disable_web_page_preview: true }, d)));
  });

  const realIn = p => { try { const r = fs.realpathSync(p); return ROOTS.some(x => { try { const rr = fs.realpathSync(x); return r === rr || r.startsWith(rr + path.sep); } catch (e) { return false; } }) ? r : null; } catch (e) { return null; } };
  const FILE_RE = /(?:~|\/)[^\s'"`<>()\[\]]*?\.(?:mp4|mov|gif|png|jpe?g|webp)/gi;
  function pathsIn(text) {
    const out = [];
    (String(text).match(FILE_RE) || []).forEach(m => {
      const p = m.startsWith('~') ? path.join(HOME, m.slice(1)) : m, r = realIn(p);
      if (r && !out.includes(r)) out.push(r);
    });
    return out;
  }
  function duration(f) { return new Promise(res => { const c = cp.spawn('ffmpeg', ['-hide_banner', '-i', f]); let e = ''; c.stderr.on('data', d => e += d); c.on('error', () => res(0)); c.on('close', () => { const m = e.match(/Duration:\s*(\d+):(\d+):([\d.]+)/); res(m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : 0); }); }); }
  async function shrink(f) {
    const dur = await duration(f); if (!dur) return null;
    const kbps = Math.max(300, Math.floor((44 * 8192) / dur - 128)), dir = path.join(ROOT, 'workspace', 'photo-tmp', 'tg'); fs.mkdirSync(dir, { recursive: true });
    const out = path.join(dir, path.basename(f, path.extname(f)) + '_tg.mp4');
    return new Promise(res => { const c = cp.spawn('ffmpeg', ['-y', '-v', 'error', '-i', f, '-c:v', 'libx264', '-preset', 'veryfast', '-b:v', kbps + 'k', '-maxrate', Math.floor(kbps * 1.3) + 'k', '-bufsize', kbps * 2 + 'k', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', out]); c.on('error', () => res(null)); c.on('close', k => res(k === 0 && fs.existsSync(out) && fs.statSync(out).size <= MAX_SEND ? out : null)); });
  }
  const remember = (m, from, f) => { if (!m || !m.message_id || !from) return; st.vids = st.vids || {}; st.vids[m.message_id] = { agent: from, file: f, ts: Date.now() }; const k = Object.keys(st.vids); if (k.length > 300) k.sort((a, b) => st.vids[a].ts - st.vids[b].ts).slice(0, k.length - 300).forEach(x => delete st.vids[x]); save(); };
  const sendFile = (d, f, cap, from) => enqueue(async () => {
    const ext = path.extname(f).toLowerCase(), size = fs.statSync(f).size, name = path.basename(f);
    let p = f, note = '';
    if (size > MAX_SEND) {
      if (ext === '.mp4' || ext === '.mov') { const s = await shrink(f); if (s) { p = s; note = ' (compressed copy for Telegram, the original is on the computer)'; } }
      if (p === f) return api('sendMessage', Object.assign({ text: name + ' is ' + Math.round(size / 1048576) + ' MB: too large for Telegram. It is on the computer: ' + f.replace(HOME, '~') }, d));
    }
    const ps = fs.statSync(p).size;
    if (ext === '.mp4' || ext === '.mov') { const pr = await probe(p), dim = pr.width && pr.height ? { width: pr.width, height: pr.height, duration: pr.duration } : {}; const sent = track(await api('sendVideo', Object.assign({ caption: (cap ? cap + ' · ' : '') + name + note, supports_streaming: true }, dim, d), { video: { path: p, name: path.basename(p) } }, 300000)); remember(sent, from, f); return sent; }
    if (ext === '.gif') return track(await api('sendAnimation', Object.assign({ caption: name }, d), { animation: { path: p, name } }, 300000));
    if (/^\.(jpe?g|png|webp)$/.test(ext) && ps <= 10 * 1048576) return track(await api('sendPhoto', Object.assign({ caption: name }, d), { photo: { path: p, name } }, 120000));
    return track(await api('sendDocument', Object.assign({ caption: name }, d), { document: { path: p, name } }, 120000));
  });

  // ---------- direct Claude Code chat (owner, 2026-12-18): plain messages go to a full Claude Code session, not to the PM ----------
  const cc = require('./claude-chat')({ ROOT, STATE_DIR: o.STATE_DIR, bin: o.bin, log });
  st.mode = st.mode === 'pm' ? 'pm' : 'claude';
  function askClaudeCode(msg, body, files, isEdit) {
    const d = { chat_id: msg.chat.id }; if (msg.message_thread_id) d.message_thread_id = msg.message_thread_id;
    let prompt = (isEdit ? 'Исправление: владелец отредактировал своё предыдущее сообщение, вот новый текст (он заменяет прежний):\n' : '') + (body || '');
    if (files.length) prompt += '\n\nВложения от владельца (файлы на этом Mac):\n' + files.map(f => path.join(o.UPLOAD_DIR, f.id)).join('\n');
    if (msg.reply_to_message && (msg.reply_to_message.text || msg.reply_to_message.caption)) prompt = 'Владелец отвечает на сообщение: «' + String(msg.reply_to_message.text || msg.reply_to_message.caption).slice(0, 1500) + '»\n\n' + prompt;
    let statusMsg = null, statusText = '', lastEdit = 0;
    const typing = () => api('sendChatAction', Object.assign({ action: 'typing' }, d)).catch(() => {});
    typing();
    const ctx = {
      progress(act, sec) {
        typing();
        if (sec < 60 || Date.now() - lastEdit < 20000) return;
        const t = '⏳ Работаю ' + Math.floor(sec / 60) + ' мин: ' + String(act || 'думаю').slice(0, 120); if (t === statusText) return;
        statusText = t; lastEdit = Date.now();
        if (!statusMsg) { statusMsg = 'sending'; api('sendMessage', Object.assign({ text: t, disable_notification: true }, d)).then(m => { statusMsg = track(m); }).catch(() => { statusMsg = null; }); }
        else if (statusMsg !== 'sending') api('editMessageText', { chat_id: statusMsg.chat.id, message_id: statusMsg.message_id, text: t }).catch(() => {});
      },
      done(text, list) {
        if (statusMsg && statusMsg !== 'sending') api('deleteMessage', { chat_id: statusMsg.chat.id, message_id: statusMsg.message_id }).catch(() => {});
        if (text) sendText(d, text);
        (list || []).forEach(f => { let ok = false; try { ok = fs.statSync(f).isFile(); } catch (e) {} if (ok) sendFile(d, f).catch(() => {}); else sendText(d, 'Файл не найден: ' + f.replace(HOME, '~')); });
      }
    };
    const n = cc.ask(prompt, ctx);
    if (n) reply(msg, 'Принял. Закончу текущее и возьмусь (в очереди: ' + n + '). /stop остановит всё.').catch(() => {});
  }

  // ---------- agent -> Telegram ----------
  const directAt = {};   // agent id -> last time the owner wrote to him directly
  const clip5 = t => { const ls = String(t).split('\n').map(x => x.trimEnd()).filter(x => x.trim()); let out = ls.slice(0, 5).join('\n'); if (out.length > 700) out = out.slice(0, 700).replace(/\s+\S*$/, '') + ' ...'; return out + (ls.length > 5 || out.endsWith('...') ? '\n(детали: спроси PM)' : ''); };
  function notify(agent, msg) {
    if (!st.ownerId || !msg || msg.role !== 'agent') return;
    const text = String(msg.text || '');
    if (/^Target not reached yet/.test(text)) return;            // progress noise: the agent keeps working silently
    const d = dest(agent); if (!d) return;
    const a = o.listAgents().find(x => x.id === agent), who = a ? a.role : agent, inTopic = !!d.message_thread_id;
    // /reports off: the owner hears only the PM and agents he addressed; other agents' finished-run reports shrink to one line (files still arrive)
    const quiet = !!(o.plOn && o.plOn() && !(o.plLive && o.plLive()) && msg.via === 'run' && agent !== 'pm');
        const short = (st.reports === false || quiet) && msg.via === 'run' && agent !== 'pm';
    // owner rule 2026-12-06: only the PM talks to the owner. Other agents report to the PM; their text reaches the owner only when he wrote to that agent himself (max 5 lines). Their files always arrive.
    const direct = agent !== 'pm' && directAt[agent] && Date.now() - directAt[agent] < 6 * 3600000;
    const silent = agent !== 'pm' && msg.via === 'run' && !direct;
    const shown = silent ? '' : (short ? ('finished: ' + (text.split('\n').find(l => l.trim()) || '').slice(0, 200)) : (agent !== 'pm' && msg.via === 'run' ? clip5(text) : text));
    if (shown) sendText(d, inTopic || (st.groupId && agent === 'pm') ? shown : '[' + who + '] ' + shown);
    const lim = (agent === 'designer_organic' || agent === 'designer_meta') ? 8 : agent === 'photojournalist' ? 10 : 0;
    if (lim) pathsIn(text).slice(0, lim).forEach(f => sendFile(d, f, undefined, agent).catch(() => {}));
  }

  // ---------- Telegram -> office ----------
  const HELP = 'Sheltree office bot (senior AI team for the Amazon brand).\nWrite a message (text, voice, files): Claude Code answers you directly with access to this Mac, the browser and the project; /new starts a fresh conversation.\n/pm <text>: to the Senior PM, who splits the work across the team. /mode pm: plain messages go to the PM; /mode claude: back to Claude.\nDirect to an agent: /researcher, /developer, /designer_organic, /designer_meta, /photojournalist, /smm, /meta_ads, /critic, /scaler <text> (or @name text).\n/status: who is doing what, spend today\nReply to a creative video with text: the edit goes to the designer who made it (new version).\n/reports on|off, /clear, /clear all, /invite, /guests, /kick <id>\n/stop: stop all agents; /stop <agent>: only one\n/get <path>: send a file from sheltree/Creatives, Photos, Research or Reports\n/setup: in a forum group, create one topic per agent\n/id: chat ids';
  const agentOf = (chatId, thread) => { if (st.groupId && chatId === st.groupId && thread) { const e = Object.entries(st.topics).find(([, t]) => t === thread); if (e) return e[0]; } return 'pm'; };
  const reply = (msg, text) => api('sendMessage', Object.assign({ chat_id: msg.chat.id, text }, msg.message_thread_id ? { message_thread_id: msg.message_thread_id } : {})).then(track);

  async function download(fileId, name) {
    const f = await api('getFile', { file_id: fileId });
    if (f.file_size && f.file_size > MAX_DL) return { tooBig: true };
    const r = await fetch(BASE + '/file/bot' + TOKEN + '/' + f.file_path, { signal: AbortSignal.timeout(120000) });
    if (!r.ok) throw new Error('download failed ' + r.status);
    const buf = Buffer.from(await r.arrayBuffer()), safe = (path.basename(name || f.file_path).replace(/\s+/g, '_').replace(/[^\p{L}\p{N}._-]/gu, '_').slice(0, 100)) || 'file';
    const id = Date.now() + '-' + Math.random().toString(36).slice(2, 6) + '-' + safe;
    fs.writeFileSync(path.join(o.UPLOAD_DIR, id), buf);
    return { id, name: safe, size: buf.length };
  }

  async function status(msg) {
    const run = {}; try { (o.running ? o.running() : []).forEach(r => { run[r.id] = r; }); } catch (e) {}
    const lines = o.listAgents().map(a => {
      const s = o.stateOf(a.id) || {}, r = run[a.id];
      const task = s.task ? String(s.task).slice(0, 110) : '', act = r && r.activity && r.activity !== 'starting' ? String(r.activity).slice(0, 60) : '';
      if (r) return '🟢 ' + a.role + ' (' + Math.round(r.sec / 60) + ' мин): ' + (task || act || 'работает') + (task && act ? ' | ' + act : '');
      if (s.status === 'waiting') return '🟡 ' + a.role + ': ждёт тебя' + (task ? ' | ' + task : '');
      return '⚪ ' + a.role + ': свободен';
    });
    const cs = cc.status();
    lines.unshift(cs ? '🟢 Claude (' + Math.round(cs.sec / 60) + ' мин): ' + String(cs.activity).slice(0, 80) + (cs.queued ? ' | в очереди ' + cs.queued : '') : '⚪ Claude: свободен' + (st.mode === 'pm' ? ' (режим /mode pm)' : ''));
    return reply(msg, (lines.join('\n') || 'No agents.') + usageText());
  }
  function usageText() {
    try {
      const runs = fs.readFileSync(path.join(o.STATE_DIR, 'runs.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
      const now = Date.now(), d0 = new Date(); d0.setHours(0, 0, 0, 0);
      const sum = (a, f) => a.reduce((x, r) => x + (r[f] || 0), 0), money = v => '$' + v.toFixed(2), tok = v => v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : Math.round(v / 1e3) + 'k';
      const today = runs.filter(r => r.ts >= d0.getTime()), h5 = runs.filter(r => now - r.ts < 5 * 3600e3);
      const by = {}; today.forEach(r => { by[r.agent] = (by[r.agent] || 0) + (r.cost || 0); });
      const top = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => k + ' ' + money(v)).join(', ');
      let t = '\n\n📊 Расход (в ценах API, подписка списывает лимитом):\nСегодня: ' + today.length + ' запусков, ' + money(sum(today, 'cost')) + ', ' + tok(sum(today, 'tokensIn') + sum(today, 'tokensOut')) + ' токенов' + (top ? ' (' + top + ')' : '') + '\nЗа последние 5 ч: ' + h5.length + ' запусков, ' + money(sum(h5, 'cost')) + ', ' + tok(sum(h5, 'tokensIn') + sum(h5, 'tokensOut')) + ' токенов';
      const hit = runs.filter(r => r.note && /hit your .*limit/i.test(r.note) && now - r.ts < 36 * 3600e3).pop();
      if (hit) {
        const m = hit.note.match(/hit your ([\w-]+) limit.*?resets\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
        let when = '';
        if (m) { let h = +m[2] % 12 + (/pm/i.test(m[4] || '') ? 12 : 0); if (!m[4]) h = +m[2]; const rs = new Date(hit.ts); rs.setHours(h, +(m[3] || 0), 0, 0); if (rs.getTime() < hit.ts) rs.setDate(rs.getDate() + 1); when = rs.getTime() > now ? 'сброс в ' + rs.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) + ' (через ' + Math.max(1, Math.round((rs.getTime() - now) / 60000)) + ' мин)' : 'уже сброшен'; }
        const lastOk = runs.filter(r => r.ok && r.ts > hit.ts).length;
        t += '\n' + (when === 'уже сброшен' || lastOk ? '✅ Лимит (' + (m ? m[1] : '5-hour') + ') упирался в ' : '⛔ Упёрлись в лимит (' + (m ? m[1] : '5-hour') + ') в ') + new Date(hit.ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) + (when ? ', ' + when : '');
      } else t += '\nЛимит: за последние сутки в него не упирались.';
      return t;
    } catch (e) { return ''; }
  }

  async function setup(msg) {
    if (msg.chat.type === 'private') return reply(msg, 'Run /setup inside your group: create a group, enable Topics (Group settings > Topics), add me as an admin with "Manage topics", then send /setup there.');
    st.groupId = msg.chat.id; st.topics = st.topics || {}; save();
    const made = [], failed = [];
    for (const a of o.listAgents()) {
      if (a.id === 'pm') continue;
      if (st.topics[a.id]) continue;
      try { const t = await api('createForumTopic', { chat_id: msg.chat.id, name: a.role }); st.topics[a.id] = t.message_thread_id; made.push(a.role); }
      catch (e) { failed.push(a.role + ': ' + e.message); break; }
    }
    save();
    return reply(msg, 'Group linked. Messages in the main chat go to the PM.' + (made.length ? '\nTopics created: ' + made.join(', ') : '') + (failed.length ? '\nCould not create topics (' + failed[0] + '). Check that Topics are enabled and I am an admin with "Manage topics", then send /setup again.' : '\nWrite in a topic to talk to that agent.'));
  }

  async function handle(u) {
    if (u.callback_query) {
      const cq = u.callback_query, m = (cq.data || '').match(/^pl:(\w+):(\w+)$/);
      if (!st.ownerId || cq.from.id !== st.ownerId || !m || !o.pipeline || !o.pipeline()) return api('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      const res = o.pipeline().choose(m[1], m[2]);
      api('answerCallbackQuery', { callback_query_id: cq.id, text: String(res).slice(0, 190) }).catch(() => {});
      if (cq.message) { api('editMessageReplyMarkup', { chat_id: cq.message.chat.id, message_id: cq.message.message_id, reply_markup: { inline_keyboard: [] } }).catch(() => {}); reply(cq.message, res).catch(() => {}); }
      return;
    }
    const isEdit = !u.message && !!u.edited_message;   // owner edited a message he already sent: the agent gets the corrected text
    const msg = u.message || u.edited_message; if (!msg || !msg.from || msg.from.is_bot) return;
    if ((msg.edit_date || msg.date) && (msg.edit_date || msg.date) * 1000 < started - 10 * 60000) return;   // stale messages from before the office started
    let text = String(msg.text || msg.caption || '').trim();
    text = text.replace(/^(\/[A-Za-z_]+)@\w+/, '$1');
    // pairing
    if (!st.ownerId) {
      const m = text.match(/^\/start\s+(\w+)/);
      if (m && code && m[1].toLowerCase() === code) {
        st.ownerId = msg.from.id; if (msg.chat.type === 'private') st.chatId = msg.chat.id; save(); code = null;
        log('Telegram: paired with owner ' + (msg.from.username || msg.from.id));
        return reply(msg, 'Paired. I answer only you.\n\n' + HELP);
      }
      if (msg.chat.type === 'private') return reply(msg, 'Not paired. Send /start <code> with the code shown in the office terminal.');
      return;
    }
    st.guests = Array.isArray(st.guests) ? st.guests : [];
    const isOwner = msg.from.id === st.ownerId;
    if (!isOwner) {
      // a guest pairs with a one-time code from /invite and may then work only inside the linked group
      const gm = text.match(/^\/start\s+(\w+)/);
      if (gm && inviteCode && gm[1].toLowerCase() === inviteCode) { st.guests.push(msg.from.id); save(); inviteCode = null; log('Telegram: guest added ' + (msg.from.username || msg.from.id)); return reply(msg, 'Готово, ты добавлен. Пиши задачи в общей группе с ботом.'); }
      if (!st.guests.includes(msg.from.id) || !st.groupId || msg.chat.id !== st.groupId) return;
    }
    track(msg);
    if (msg.chat.type === 'private' && st.chatId !== msg.chat.id) { st.chatId = msg.chat.id; save(); }
    // voice / audio / round video: transcribe locally with whisper, then handle the text exactly like a typed message
    const vo = msg.voice || msg.audio || msg.video_note;
    if (vo && o.transcribe) {
      const ta = () => api('sendChatAction', Object.assign({ chat_id: msg.chat.id, action: 'typing' }, msg.message_thread_id ? { message_thread_id: msg.message_thread_id } : {})).catch(() => {});
      ta(); const tick = setInterval(ta, 4500);
      let heard = '';
      try {
        const f = await download(vo.file_id, (msg.audio && msg.audio.file_name) || (msg.video_note ? 'round.mp4' : 'voice.ogg'));
        if (f.tooBig) { clearInterval(tick); return reply(msg, 'Голосовое больше 20 МБ: Telegram не даёт боту его скачать. Разбей на части покороче.'); }
        const fp = path.join(o.UPLOAD_DIR, f.id);
        try { heard = await o.transcribe(fp); } finally { try { fs.unlinkSync(fp); } catch (e) {} }
      } catch (e) { clearInterval(tick); log('Telegram voice failed: ' + redact(e.message || e)); return reply(msg, 'Не получилось распознать голосовое: ' + redact(e.message || e)); }
      clearInterval(tick);
      if (!heard) return reply(msg, 'Не расслышал слов в голосовом. Попробуй ещё раз или напиши текстом.');
      reply(msg, '🎙 Распознал: ' + heard).catch(() => {});
      text = (text ? text + '\n' : '') + heard;
      delete msg.voice; delete msg.audio; delete msg.video_note;
    }
    const cmd = (text.match(/^\/([A-Za-z0-9_]+)/) || [])[1], rest = cmd ? text.replace(/^\/[A-Za-z0-9_]+\s*/, '') : text;
    if (isEdit && cmd && !o.listAgents().some(a => a.id === cmd.toLowerCase())) return;   // an edited command (/stop, /go...) is never run twice
    if (cmd === 'start' || cmd === 'help') return reply(msg, HELP);
    if (cmd === 'id') return reply(msg, 'chat ' + msg.chat.id + (msg.message_thread_id ? ', topic ' + msg.message_thread_id : '') + ', you ' + msg.from.id);
    if (cmd === 'status' || cmd === 'agents') return status(msg);
    if (cmd === 'new' && isOwner) { const was = cc.stop(); cc.reset(); return reply(msg, (was ? 'Остановил текущую задачу. ' : '') + 'Начал новый разговор с Claude.'); }
    if (cmd === 'mode' && isOwner) { const v = rest.trim().toLowerCase(); if (v === 'pm' || v === 'claude') { st.mode = v; save(); } return reply(msg, 'Обычные сообщения идут: ' + (st.mode === 'pm' ? 'PM (команде агентов)' : 'Claude Code напрямую') + '. Переключить: /mode claude или /mode pm.'); }
    const OWNER_ONLY = ['setup', 'reports', 'clear', 'stop', 'invite', 'kick', 'guests', 'go', 'pause', 'resume', 'batch', 'find', 'live'];
    if (!isOwner && OWNER_ONLY.includes(cmd)) return reply(msg, 'Эта команда только для владельца.');
    if (['go', 'pause', 'resume', 'queue', 'batch', 'find', 'live', 'digest'].includes(cmd)) { const r = o.pipeline && o.pipeline() ? o.pipeline().cmd(cmd, rest.trim()) : ''; return reply(msg, r || 'Конвейер недоступен.'); }
    if (cmd === 'invite') { inviteCode = crypto.randomBytes(3).toString('hex'); return reply(msg, 'Пусть человек отправит боту (в личку) команду:\n/start ' + inviteCode + '\nКод одноразовый. Потом добавь его в группу с ботом (/setup), задачи он ставит там.'); }
    if (cmd === 'guests') return reply(msg, st.guests.length ? 'Гости (id): ' + st.guests.join(', ') + '\nУбрать: /kick <id>' : 'Гостей нет. Добавить: /invite');
    if (cmd === 'kick') { const id = Number(rest); st.guests = st.guests.filter(x => x !== id); save(); return reply(msg, 'Убрал.'); }
    if (cmd === 'setup') return setup(msg);
    if (cmd === 'reports') { const v = rest.toLowerCase(); if (v === 'on' || v === 'off') { st.reports = v === 'on'; save(); } return reply(msg, 'Reports from agents: ' + (st.reports === false ? 'short (one line + files)' : 'full') + '. Use /reports on or /reports off.'); }
    if (cmd === 'clear') {
      const all = /^all\b/i.test(rest), ids = all ? o.listAgents().map(x => x.id) : ['pm'];
      let wiped = 0; ids.forEach(id => { try { if (o.clearChat && o.clearChat(id)) wiped++; } catch (e) {} });
      const n = await clearAll(msg.chat.id, msg.message_id);
      const m = await reply(msg, 'Почистил чат' + (all ? ' и чаты всех агентов' : '') + ' в офисе.' + (wiped ? '' : ' (кто-то сейчас работает, его чат не тронут)'));
      setTimeout(() => { api('deleteMessage', { chat_id: msg.chat.id, message_id: m.message_id }).catch(() => {}); }, 4000);
      return;
    }
    if (cmd === 'stop') {
      // direct kill of the running agent processes (no PM in between); /stop = everyone, /stop designer = one agent
      const ids = o.listAgents().map(x => x.id), one = rest.trim().toLowerCase().replace(/^[\/@]/, '');
      if (one && one !== 'claude' && !ids.includes(one)) return reply(msg, 'Нет такого агента. Доступны: ' + ids.join(', '));
      if (one === 'claude') return reply(msg, cc.stop() ? 'Остановил Claude.' : 'Claude сейчас ничего не делал.');
      const ccWas = !one && cc.stop();
      const was = (o.running ? o.running() : []).map(r => r.id).filter(id => !one || id === one).concat(ccWas ? ['claude'] : []);
      if (!one) { try { o.pipeline && o.pipeline() && o.pipeline().off(); } catch (e) {} }
      try { o.halt ? o.halt(one ? [one] : 'all') : null; } catch (e) { return reply(msg, 'Не получилось остановить: ' + e.message); }
      return reply(msg, was.length ? 'Остановил: ' + was.join(', ') + '. Незапущенные задачи сброшены, агенты свободны.' : 'Никто сейчас не работал. Очереди сброшены.');
    }
    if (cmd === 'get') {
      const p = rest.startsWith('~') ? path.join(HOME, rest.slice(1)) : rest, r = rest ? realIn(p) : null;
      if (!r || !fs.statSync(r).isFile()) return reply(msg, 'No such file in the allowed folders (sheltree/Creatives, Photos, Research, Reports).');
      const d = { chat_id: msg.chat.id }; if (msg.message_thread_id) d.message_thread_id = msg.message_thread_id;
      return sendFile(d, r);
    }
    // route: /agent text, @agent text, topic, default PM
    let agent = agentOf(msg.chat.id, msg.message_thread_id), body = text;
    const ids = o.listAgents().map(a => a.id), named = cmd && ids.includes(cmd.toLowerCase()) ? cmd.toLowerCase() : (text.match(/^@([A-Za-z0-9_]+)\b/) || [])[1];
    if (named && ids.includes(named.toLowerCase())) { agent = named.toLowerCase(); body = text.replace(/^[\/@][A-Za-z0-9_]+\s*/, ''); }
    else if (cmd) return reply(msg, 'Unknown command. /help');
    const rt = !cmd && msg.reply_to_message && st.vids && st.vids[msg.reply_to_message.message_id];
    if (rt && body && ids.includes(rt.agent)) {
      const nm = path.basename(rt.file), vm = nm.match(/_v(\d+)/i), ver = vm ? +vm[1] : 0, who2 = (o.listAgents().find(a => a.id === rt.agent) || {}).role || rt.agent;
      agent = rt.agent;
      body = 'OWNER EDIT on the creative "' + nm + '" (file ' + rt.file.replace(HOME, '~') + (ver ? ', it is version v' + ver : '') + '). The owner replied to this video in Telegram: "' + body + '". Make the next version' + (ver ? ' (v' + (ver + 1) + ')' : '') + ' with exactly this change and keep everything else (Reference style, your rules, the organic 3-4 s hook, delivery folder from your skills: Creatives/Organic/<Product>/ or Creatives/Meta/<Product>/). Never overwrite the old file. The other designer works on other creatives in parallel: touch only this creative\'s folder. Report the new file path when done.';
      reply(msg, '✍️ ' + who2 + ' получил правку к ' + nm + ', сделает новую версию.').catch(() => {});
    }
    // attachments
    const files = [];
    try {
      const att = msg.photo ? { id: msg.photo[msg.photo.length - 1].file_id, name: 'photo.jpg' } : msg.document ? { id: msg.document.file_id, name: msg.document.file_name } : msg.video ? { id: msg.video.file_id, name: msg.video.file_name || 'video.mp4' } : msg.animation ? { id: msg.animation.file_id, name: msg.animation.file_name || 'animation.mp4' } : null;
      if (att) { const f = await download(att.id, att.name); if (f.tooBig) return reply(msg, 'That file is over 20 MB: Telegram bots cannot download it. Put it in the office chat, or send a link.'); files.push({ id: f.id, name: f.name, size: f.size }); }
    } catch (e) { return reply(msg, 'Could not download the attachment: ' + redact(e.message)); }
    if (!body && !files.length) return;
    if (isOwner && !named && !rt && agent === 'pm' && st.mode !== 'pm') return askClaudeCode(msg, body, files, isEdit);
    api('sendChatAction', Object.assign({ chat_id: msg.chat.id, action: 'typing' }, msg.message_thread_id ? { message_thread_id: msg.message_thread_id } : {})).catch(() => {});
    if (isEdit) { body = 'OWNER CORRECTION: the owner edited his previous message to you in Telegram. The text below REPLACES that earlier message. If you already started on the old text, adjust the work to the new text; do not redo what is finished and still valid. New text: "' + body + '"'; reply(msg, '✍️ Принял правку.').catch(() => {}); }
    const r = o.submit(agent, body || '(see the attached file)', files, 'auto', agent === 'pm');
    if (!r.error && agent !== 'pm') directAt[agent] = Date.now();
    if (r.error) return reply(msg, r.code === 409 ? 'That agent is still answering the previous message, try again in a minute.' : r.error);
  }

  let gen = 0, lastPoll = Date.now(), pollErrs = 0;
  async function poll() {
    running = true; const my = ++gen;
    while (running && my === gen) {
      try {
        lastPoll = Date.now();
        const ups = await api('getUpdates', { offset, timeout: 25, allowed_updates: ['message', 'edited_message', 'callback_query'] }, null, 40000);
        if (my !== gen) return;                      // a newer loop took over while this one was stuck
        if (pollErrs) { log('Telegram: connection is back.'); pollErrs = 0; }
        for (const u of ups) { offset = u.update_id + 1; try { await handle(u); } catch (e) { log('Telegram handler error: ' + redact(e.message || e)); } }
      } catch (e) { pollErrs++; if (pollErrs <= 3 || pollErrs % 10 === 0) log('Telegram poll error (' + pollErrs + '): ' + redact(e.message || e)); await sleep(Math.min(30000, 3000 * pollErrs)); }
    }
  }
  // watchdog: if one poll cycle has been silent for over 2 minutes, start a fresh loop
  setInterval(() => { if (running && Date.now() - lastPoll > 120000) { log('Telegram: poll loop was stuck, restarting it.'); lastPoll = Date.now(); poll(); } }, 30000);

  async function start() {
    try {
      me = await api('getMe');
      await api('setMyCommands', { commands: [{ command: 'new', description: 'New conversation with Claude' }, { command: 'pm', description: 'Message to the Senior PM: /pm <text>' }, { command: 'mode', description: 'Plain messages to: /mode claude | /mode pm' }, { command: 'status', description: 'Who is doing what' }, { command: 'researcher', description: 'Senior Researcher (Helium 10)' }, { command: 'developer', description: 'Senior Developer (Shopify)' }, { command: 'designer_organic', description: 'Senior Designer Organic' }, { command: 'designer_meta', description: 'Senior Designer Meta' }, { command: 'photojournalist', description: 'Senior Photojournalist' }, { command: 'smm', description: 'Senior SMM (Instagram, TikTok)' }, { command: 'meta_ads', description: 'Senior Meta Ads Manager' }, { command: 'critic', description: 'Senior Critic' }, { command: 'scaler', description: 'Senior Scale Strategist' }, { command: 'clear', description: 'Clear chat (/clear all = every agent)' }, { command: 'stop', description: 'Stop agents (/stop or /stop <agent>)' }, { command: 'get', description: 'Send a file: /get <path>' }, { command: 'setup', description: 'Create topics in a forum group' }, { command: 'help', description: 'Help' }] }).catch(() => {});
    } catch (e) { log('Telegram: cannot start (' + redact(e.message) + '). Check TELEGRAM_BOT_TOKEN.'); return; }
    log('Telegram bot @' + me.username + ' is running.' + (st.ownerId ? ' Paired.' : ' NOT PAIRED: open t.me/' + me.username + ' and send:  /start ' + code));
    poll();
  }
  const say = (agent, text) => notify(agent, { role: 'agent', text, via: 'pipeline' });
  const card = (agent, text, rows) => { const d = dest(agent); if (!d || !st.ownerId) return; const a = o.listAgents().find(x => x.id === agent); enqueue(async () => { const body = Object.assign({ text: (d.message_thread_id ? '' : '[' + (a ? a.role : agent) + '] ') + text, disable_web_page_preview: true, reply_markup: { inline_keyboard: rows.map(r => r.map(b => ({ text: b.text, callback_data: b.data }))) } }, d); let last; for (let k = 1; k <= 8; k++) { try { track(await api('sendMessage', body)); if (k > 1) log('Telegram card sent after ' + k + ' tries'); return; } catch (e) { last = e; log('Telegram card try ' + k + '/8 failed: ' + redact(e.message || e)); await new Promise(r => setTimeout(r, 3000 * k)); } } throw last; }); };
  const files = (agent, list, caption) => { const d = dest(agent); if (!d) return; (list || []).forEach(f => { const r = realIn(f); if (r && fs.statSync(r).isFile()) sendFile(d, r, caption, agent).catch(() => {}); }); };
  return { start, say, card, files, notify, stop: () => { running = false; }, state: () => st };
};
