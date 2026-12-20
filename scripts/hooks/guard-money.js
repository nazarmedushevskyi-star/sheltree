#!/usr/bin/env node
// PreToolUse hook: money and irreversible actions in the browser need the owner's recorded "yes".
// When an agent is about to click something like "Publish" (campaign/theme), "Place order", "Pay", "Buy", "Add payment method",
// "Delete", "Confirm purchase", the click is blocked unless the owner approved it: `node scripts/approve.js add "<what>" --hours 12`
// (run by the owner, or by the PM when the owner's own message says yes; the approval text is logged).
const fs = require('fs'), path = require('path');
let raw = '';
process.stdin.on('data', d => (raw += d)).on('end', () => {
  let ev = {}; try { ev = JSON.parse(raw); } catch (e) { process.exit(0); }
  const name = ev.tool_name || '', inp = ev.tool_input || {};
  if (!/^mcp__playwright__browser_(click|press_key|fill_form|select_option)$/.test(name)) process.exit(0);
  const label = JSON.stringify(inp).toLowerCase();
  const RISK = /(publish (campaign|ads?|theme|changes)|\bpublish\b|place order|complete order|pay now|\bpay\b|buy now|confirm (purchase|payment|order)|add payment|payment method|start (subscription|trial|plan)|upgrade plan|\bsubscribe\b|delete|remove (product|theme|app|campaign)|uninstall|transfer (funds|money)|increase budget|boost post)/;
  if (!RISK.test(label)) process.exit(0);
  const f = path.join(process.env.CLAUDE_PROJECT_DIR || process.cwd(), 'workspace', 'state', 'approvals.jsonl');
  let ok = false;
  try {
    fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).forEach(l => { try { const a = JSON.parse(l); if (a.until > Date.now() && !a.used) ok = true; } catch (e) {} });
  } catch (e) {}
  if (ok) process.exit(0);
  process.stderr.write('BLOCKED by guard-money: this click looks like money or an irreversible action (' + label.slice(0, 120) + '). Prepare everything up to this button, then ask the owner through the PM. After the owner says yes, the approval is recorded with: node scripts/approve.js add "<what exactly>" --hours 12');
  process.exit(2);
});
