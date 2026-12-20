---
name: playwright-browser
description: How every agent works in the shared agents' Chrome through the Playwright MCP - own tab, snapshot-driven clicks, logins from the vault, uploads/downloads, waiting, dialogs, 2FA/captcha stops, guard for money clicks, troubleshooting the CDP connection on port 9334.
---

# Playwright browser (the agents' Chrome)

## Setup facts
- MCP server `playwright` = `@playwright/mcp` attached over CDP to the agents' Chrome at `http://localhost:9334` (profile `workspace/browser-profile`). The owner signs in to Amazon, Helium 10, Shopify, Meta, Instagram, TikTok, Canva, Figma there once (`npm run browser`); cookies persist.
- If tools fail with "connect ECONNREFUSED 9334": `bash scripts/open-browser.sh` then retry once. Alternative mode (owner's own Chrome via the Playwright extension): `bash scripts/browser-mode.sh extension` — only if the owner asks.
- Tools are deferred: load once with ToolSearch, e.g. `select:mcp__playwright__browser_navigate,mcp__playwright__browser_snapshot,mcp__playwright__browser_click,mcp__playwright__browser_type,mcp__playwright__browser_fill_form,mcp__playwright__browser_tabs,mcp__playwright__browser_file_upload,mcp__playwright__browser_wait_for,mcp__playwright__browser_take_screenshot,mcp__playwright__browser_press_key,mcp__playwright__browser_select_option,mcp__playwright__browser_evaluate,mcp__playwright__browser_handle_dialog`.

## Tab discipline (several agents share one Chrome)
1. `browser_tabs` action `new` → your own tab; remember its index. Never select, use or close another agent's tab.
2. Close your tabs at the end (`browser_tabs` action `close` with your index).

## Working loop
- navigate → `browser_snapshot` (accessibility tree with refs) → act on a ref → snapshot again. Never click by guessing coordinates; never act on a stale snapshot.
- Typing: `browser_type` into the ref; multi-field forms `browser_fill_form`. For search boxes press Enter with `browser_press_key`.
- Waiting: `browser_wait_for` text/time (max 10-20 s); no sleep loops.
- Uploads: click the upload control, then `browser_file_upload` with absolute paths.
- Downloads land in `workspace/playwright/` (output dir) or Chrome's Downloads; move them to the right project folder.
- Screenshots only when needed as evidence (`browser_take_screenshot`, save under the task folder), never of password fields or payment data.
- Dialogs (confirm/alert): `browser_handle_dialog` — accept only if it is the expected, approved action.
- Big data tables: prefer the site's Export/Download CSV over scraping by snapshot.

## Logins
Login page → `node office/cli.js vault get <me> "<entry>" login` and `… password` right before typing; type them into the fields; never echo, store or screenshot them. "Remember me"/"Keep me signed in" = yes.
2FA code, SMS, email code, passkey, captcha, "confirm it's you", new-device check → STOP: `node office/cli.js state <me> waiting "<site>: needs owner (2FA/captcha)"` and tell the PM. Never try to solve captchas or bypass checks.

## Guard (money and irreversible)
Clicks on Publish / Launch / Pay / Buy / Place order / Delete / Add payment / Subscribe / Increase budget are blocked by `scripts/hooks/guard-money.js` unless an approval is active (`node scripts/approve.js list`). If blocked: prepare everything up to that click, screenshot the summary, ask the PM for the owner's yes.

## Respect sites
Human pace (no hundreds of requests per minute), obey robots/ToS limits for scraping, use official exports and APIs the owner already has, never create fake accounts.
