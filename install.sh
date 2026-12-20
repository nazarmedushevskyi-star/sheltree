#!/usr/bin/env bash
# Sheltree — one command that installs everything the agents need on a new computer:
#   npm run setup        (or: bash install.sh)
#   npm run doctor       (only check, change nothing)
# What it does: checks the tools, installs Node packages (Playwright MCP etc.), Python tools (.venv), ffmpeg,
# links the skills for Claude Code, pre-downloads the MCP servers, creates .env and the work folders.
# Safe to run again any time (idempotent). It never touches .env values or the vault.
set -u
cd "$(dirname "$0")" || exit 1
ROOT="$PWD"; CHECK=0; [ "${1:-}" = "--check" ] && CHECK=1
ok()   { printf "  \033[32m✓\033[0m %s\n" "$*"; }
warn() { printf "  \033[33m!\033[0m %s\n" "$*"; }
bad()  { printf "  \033[31m✗\033[0m %s\n" "$*"; }
step() { printf "\n\033[1m%s\033[0m\n" "$*"; }
have() { command -v "$1" >/dev/null 2>&1; }
OS="$(uname -s)"

step "1/8 Tools"
if have node; then NV=$(node -p 'process.versions.node.split(".")[0]'); [ "$NV" -ge 18 ] && ok "node $(node -v)" || bad "node $(node -v) is too old, need 18+"; else bad "node not found: install Node.js 18+ (https://nodejs.org or brew install node)"; [ $CHECK = 1 ] || exit 1; fi
have npm && ok "npm $(npm -v)" || bad "npm not found"
have python3 && ok "python3 $(python3 -V 2>&1 | cut -d' ' -f2)" || bad "python3 not found (brew install python)"
have git && ok "git" || warn "git not found (needed only to update from GitHub)"
if have claude; then ok "claude CLI $(claude --version 2>/dev/null | head -1)"; else warn "claude CLI not found: npm install -g @anthropic-ai/claude-code, then run: claude (and log in)"; fi
if have ffmpeg; then ok "ffmpeg"; elif [ $CHECK = 0 ] && [ "$OS" = Darwin ] && have brew; then brew install ffmpeg && ok "ffmpeg installed"; else warn "ffmpeg not found (brew install ffmpeg / apt install ffmpeg) — needed for video"; fi
if [ "$OS" = Darwin ]; then [ -d "/Applications/Google Chrome.app" ] && ok "Google Chrome" || warn "Google Chrome not found: the agents' browser needs it (https://www.google.com/chrome/)"; fi

[ $CHECK = 1 ] && { step "Check only: done"; exit 0; }

step "2/8 Node packages (Playwright MCP, playwright-core)"
npm install --no-audit --no-fund --loglevel=error && ok "node_modules ready" || bad "npm install failed"

step "3/8 Python tools (.venv: Pillow, OpenCV, rembg, edge-tts, openpyxl...)"
if [ ! -d .venv ]; then python3 -m venv .venv && ok ".venv created" || bad "could not create .venv"; fi
if [ -x .venv/bin/pip ]; then
  .venv/bin/pip install -q --upgrade pip >/dev/null 2>&1
  .venv/bin/pip install -q -r requirements.txt && ok "python packages installed" || warn "some python packages failed (see above); photo tools fall back to Pillow"
fi

step "4/8 Skills for Claude Code"
mkdir -p .claude
if [ ! -L .claude/skills ]; then rm -rf .claude/skills; ln -s ../skills .claude/skills; fi
ok "$(ls -d skills/*/ | grep -v '/_' | wc -l | tr -d ' ') project skills linked (.claude/skills -> skills/)"
[ -f .claude/settings.local.json ] || echo '{"enableAllProjectMcpServers": true, "enabledMcpjsonServers": ["playwright","shopify-dev","google-trends","youtube-transcript","canva","figma"]}' > .claude/settings.local.json
ok "project MCP servers approved locally (.claude/settings.local.json, not committed)"

step "5/8 MCP servers (pre-download so the first agent run is fast)"
for p in "@shopify/dev-mcp@latest" "google-trends-mcp" "@kimtaeyoon83/mcp-server-youtube-transcript"; do
  (npm exec --yes --package="$p" -- node -e 0 >/dev/null 2>&1 || true) </dev/null & done; wait
ok "playwright, shopify-dev, google-trends, youtube-transcript cached"
warn "canva and figma are remote MCP servers: authorise once in Claude Code: run 'claude' in this folder, type /mcp, choose canva and figma, sign in (free accounts work)"

step "6/8 Browser for rendering videos (Chromium for Playwright, used only if Chrome is missing)"
if [ "$OS" = Darwin ] && [ -d "/Applications/Google Chrome.app" ]; then ok "Google Chrome will be used"; else npx -y playwright install chromium >/dev/null 2>&1 && ok "chromium installed" || warn "chromium install failed"; fi

step "7/8 Settings and folders"
[ -f .env ] || { cp .env.example .env; ok ".env created from .env.example (put your Telegram token there later)"; }
[ -f .env ] && ok ".env present (values are never printed)"
mkdir -p workspace/{state,inbox,chats,uploads,logs,vault,social,playwright,photo-tmp} knowledge/agents
for a in agents/*.md; do id=$(basename "$a" .md); mkdir -p "knowledge/agents/$id"; done
mkdir -p "Creatives/Organic" "Creatives/Meta" Photos/Brand Research Reports/{ads,social,critic,scaling,decisions,weekly} "Music Library" workspace/store-backups knowledge/legal
[ -f Research/criteria.md ] || printf '# Product criteria (owner)\n\nEmpty on purpose: the owner will set the criteria. The researcher writes here every criterion the owner gives, with the date.\n' > Research/criteria.md
[ -f workspace/social/settings.json ] || cp workspace/social/settings.example.json workspace/social/settings.json 2>/dev/null
chmod 700 workspace/vault 2>/dev/null; chmod +x scripts/*.sh scripts/hooks/*.js 2>/dev/null
ok "work folders ready"

step "8/8 Self-test"
node --check office/server.js && node --check office/cli.js && ok "office code OK"
AG_BAD=0; for a in agents/*.md; do id=$(basename "$a" .md); node office/cli.js agent-check "$id" >/tmp/sheltree-ac.txt 2>&1 || { AG_BAD=1; bad "agent $id:"; tail -5 /tmp/sheltree-ac.txt; }; done
[ $AG_BAD = 0 ] && ok "$(ls agents/*.md | wc -l | tr -d ' ') agents valid"
.venv/bin/python -c "import PIL, numpy, edge_tts, openpyxl; print('ok')" >/dev/null 2>&1 && ok "python tools OK" || warn "python tools incomplete"
node --check tools/video-kit/render.mjs && ok "video kit OK"
[ -d skills/vizavi-motion ] && [ -L .claude/skills ] && ok "$(ls -d skills/*/ | wc -l | tr -d ' ') skills linked (incl. vizavi-motion)"

printf "\n\033[1mDone.\033[0m Next:\n"
echo "  1) claude            # in THIS folder: log in, answer YES to 'trust this folder' (without it the agents get no MCP servers and no safety hooks), then /mcp -> authorise canva and figma"
echo "  2) npm run browser   # opens the agents' Chrome (port 9334): sign in once to Amazon, Helium 10, Shopify, Facebook, Instagram, TikTok"
echo "  3) npm start         # office UI: http://localhost:4848  (create the vault master password, add logins in the safe)"
echo "  4) optional: npm run autostart   # office starts by itself at login (macOS)"
