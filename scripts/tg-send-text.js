#!/usr/bin/env node
'use strict';
// Send a short TEXT message to the owner in Telegram (owner, 2026-12-12). For urgent problems and plan changes only.
// Usage: node scripts/tg-send-text.js <agent id> "<message>"
// The message is sent as "<agent id>: <message>" to the owner's chat (workspace/state/telegram.json). Max 4000 characters.
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const [who, ...rest] = process.argv.slice(2), text = rest.join(' ').trim();
if (!who || !text) { console.log('usage: node scripts/tg-send-text.js <agent id> "<message>"'); process.exit(2); }
const env = fs.readFileSync(path.join(root, '.env'), 'utf8').split('\n').reduce((a, l) => { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/); if (m) a[m[1]] = m[2].replace(/^["']|["']$/g, ''); return a; }, {});
const TOKEN = (env.TELEGRAM_BOT_TOKEN || '').trim();
let chat = null; try { chat = JSON.parse(fs.readFileSync(path.join(root, 'workspace/state/telegram.json'), 'utf8')).chatId; } catch (e) {}
if (!TOKEN || !chat) { console.log('missing token or chat'); process.exit(2); }
(async () => {
  try {
    const r = await fetch('https://api.telegram.org/bot' + TOKEN + '/sendMessage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text: (who + ': ' + text).slice(0, 4000), disable_web_page_preview: true }), signal: AbortSignal.timeout(60000) });
    const j = await r.json();
    if (j.ok) console.log('OK delivered, message_id', j.result.message_id);
    else { console.log('REJECTED:', j.error_code, String(j.description).split(TOKEN).join('***')); process.exit(1); }
  } catch (e) { console.log('ERROR:', String(e.message).split(TOKEN).join('***')); process.exit(1); }
})();
