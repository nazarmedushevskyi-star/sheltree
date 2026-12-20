// usage: node scripts/tg-send-video.js <root> <file.mp4> <caption>   (sends an inline, streamable video to the owner's chat; max 50 MB)
const fs = require('fs'), path = require('path'), cp = require('child_process');
const [root, file, caption] = process.argv.slice(2);
const env = fs.readFileSync(path.join(root, '.env'), 'utf8').split('\n').reduce((a, l) => { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/); if (m) a[m[1]] = m[2].replace(/^["']|["']$/g, ''); return a; }, {});
const TOKEN = (env.TELEGRAM_BOT_TOKEN || '').trim();
const chat = JSON.parse(fs.readFileSync(path.join(root, 'workspace/state/telegram.json'), 'utf8')).chatId;
if (!TOKEN || !chat) { console.log('missing token or chat'); process.exit(2); }
const info = JSON.parse(cp.execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', file]));
(async () => {
  const fd = new FormData();
  fd.append('chat_id', String(chat));
  fd.append('caption', caption || '');
  fd.append('supports_streaming', 'true');
  fd.append('width', String(info.streams[0].width));
  fd.append('height', String(info.streams[0].height));
  fd.append('duration', String(Math.round(+info.format.duration)));
  fd.append('video', new Blob([fs.readFileSync(file)], { type: 'video/mp4' }), path.basename(file));
  try {
    const r = await fetch('https://api.telegram.org/bot' + TOKEN + '/sendVideo', { method: 'POST', body: fd, signal: AbortSignal.timeout(300000) });
    const j = await r.json();
    if (j.ok) console.log('OK video delivered, message_id', j.result.message_id, 'bytes', j.result.video && j.result.video.file_size);
    else { console.log('REJECTED:', j.error_code, String(j.description).split(TOKEN).join('***')); process.exit(1); }
  } catch (e) { console.log('ERROR:', String(e.message).split(TOKEN).join('***')); process.exit(1); }
})();
