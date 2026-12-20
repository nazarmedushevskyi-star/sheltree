---
tags: [team, setup]
---
# Team setup

- Office UI: http://localhost:4848 (`npm start`). Agents' Chrome: CDP port 9334, profile `workspace/browser-profile` (`npm run browser`).
- Agents: [[Agents map]]. Rules for all: `CLAUDE.md` in the project root.
- Passwords: office vault (UI → Сейф), granted per agent. Money/irreversible clicks need the owner's yes recorded with `node scripts/approve.js`.
- Telegram: put the bot token and owner id into `.env` (see `.env.example`), restart the office.
- MCP servers: playwright, shopify-dev, google-trends, youtube-transcript, canva, figma (`.mcp.json`; canva/figma need `/mcp` → Authenticate once).
