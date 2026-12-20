// usage: node send.js <root> <file> <caption>
const fs = require('fs'), path = require('path');
const [root, file, caption] = process.argv.slice(2);
const env = fs.readFileSync(path.join(root, '.env'), 'utf8').split('\n').reduce((a, l) => { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/); if (m) a[m[1]] = m[2].replace(/^["']|["']$/g, ''); return a; }, {});
const TOKEN = (env.TELEGRAM_BOT_TOKEN || '').trim();
const st = JSON.parse(fs.readFileSync(path.join(root, 'workspace/state/telegram.json'), 'utf8'));
const chat = st.chatId;
if (!TOKEN || !chat) { console.log('missing token or chat'); process.exit(2); }
(async () => {
  const fd = new FormData();
  fd.append('chat_id', String(chat));
  fd.append('caption', caption);
  fd.append('document', new Blob([fs.readFileSync(file)]), path.basename(file));
  try {
    const r = await fetch('https://api.telegram.org/bot' + TOKEN + '/sendDocument', { method: 'POST', body: fd, signal: AbortSignal.timeout(300000) });
    const j = await r.json();
    if (j.ok) console.log('OK delivered as document:', j.result.document.file_name, j.result.document.file_size, 'bytes, message_id', j.result.message_id);
    else console.log('REJECTED:', j.error_code, String(j.description).split(TOKEN).join('***'));
  } catch (e) { console.log('ERROR:', String(e.message).split(TOKEN).join('***')); process.exit(1); }
})();
