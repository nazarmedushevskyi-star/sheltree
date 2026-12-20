#!/bin/bash
# Switch which Chrome the agents' browser tools (playwright, playwright-shopify, playwright-photo) work in.
#   bash scripts/browser-mode.sh status
#   bash scripts/browser-mode.sh agents   default: the agents' own Chrome (port 9334, profile workspace/browser-profile)
#   bash scripts/browser-mode.sh own      the OWNER's Chrome through the "Playwright MCP Bridge" extension (his logged-in profile)
# own mode needs: the extension installed in the owner's Chrome (Chrome Web Store: "Playwright MCP Bridge"), Chrome open, and the
# connection approved in the extension (see the extension page for the token / approval). Restart the office after switching (agents read .mcp.json at start).
cd "$(dirname "$0")/.." || exit 1
python3 - "$1" <<'PY'
import json, sys, os
mode = sys.argv[1] if len(sys.argv) > 1 else 'status'
p = '.mcp.json'; d = json.load(open(p)); names = ['playwright']
def cur():
    a = d['mcpServers']['playwright']['args']
    return 'own' if '--extension' in a else 'agents'
if mode == 'status':
    print('browser mode:', cur()); sys.exit(0)
if mode not in ('own', 'agents'):
    print('usage: browser-mode.sh status|agents|own'); sys.exit(1)
for n in names:
    s = d['mcpServers'][n]
    s['args'] = ['@playwright/mcp', '--extension', '--output-dir', 'workspace/playwright'] if mode == 'own' else ['@playwright/mcp', '--cdp-endpoint', 'http://localhost:9334', '--output-dir', 'workspace/playwright']
    if mode == 'agents': s.pop('env', None)
json.dump(d, open(p, 'w'), indent=2, ensure_ascii=False); open(p, 'a').write('\n')
os.makedirs('workspace', exist_ok=True); open('workspace/browser-mode', 'w').write(mode + '\n')
print('browser mode set to:', mode, '(restart the office to apply)')
PY
