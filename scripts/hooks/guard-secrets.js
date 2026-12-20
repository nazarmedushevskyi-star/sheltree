#!/usr/bin/env node
// PreToolUse hook: agents and Claude never read secrets files directly.
// Blocks: Read/Edit/Write of .env (not .env.example) and workspace/vault/*, and shell commands that print or copy them.
// Passwords are taken only through `node office/cli.js vault get <agent> "<entry>"` at the moment of typing.
let raw = '';
process.stdin.on('data', d => (raw += d)).on('end', () => {
  let ev = {}; try { ev = JSON.parse(raw); } catch (e) { process.exit(0); }
  const name = ev.tool_name || '', inp = ev.tool_input || {};
  const SECRET_PATH = /(^|[\/\s"'])\.env(?!\.example)(\b|$)|workspace\/vault\//;
  const deny = why => { process.stderr.write('BLOCKED by guard-secrets: ' + why + ' Use the vault: node office/cli.js vault get <agent> "<entry>" <field> only at the moment you type it, and never print or save it.'); process.exit(2); };
  if (['Read', 'Edit', 'Write', 'MultiEdit'].includes(name)) {
    const p = String(inp.file_path || inp.path || '');
    if (SECRET_PATH.test(p)) deny('secrets files (.env, workspace/vault) are not opened by tools.');
  }
  if (name === 'Bash') {
    const c = String(inp.command || '');
    if (/\b(cat|less|more|head|tail|grep|rg|sed|awk|strings|xxd|od|base64|cp|mv|scp|rsync|curl|wget|tar|zip|open|code)\b[^|;&]*(\s|\/|^)\.env(?!\.example)\b/.test(c)) deny('reading or copying .env from the shell.');
    if (/workspace\/vault\//.test(c) && !/office\/cli\.js\s+vault/.test(c)) deny('workspace/vault is touched only by the office.');
    if (/^\s*(printenv|env)\s*$/.test(c) || /\bprintenv\b/.test(c)) deny('printing the environment can leak tokens.');
  }
  process.exit(0);
});
