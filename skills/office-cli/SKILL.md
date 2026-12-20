---
name: office-cli
description: Reference for the Sheltree office command line (node office/cli.js) - status, inbox, assign, notes, targets, models, hiring, vault access, autorun - and the approvals script. Use whenever you need an office command and are unsure of its exact form.
---

# Office CLI reference

All commands run from the project root.

## Status and messages
- `node office/cli.js state <id> working "<task>" --stage "<stage>"` / `idle` / `waiting "<what is needed>"` — drives the pixel office and the PM's view.
- `node office/cli.js inbox <id>` — read new instructions (marks them read). Check between steps.
- `node office/cli.js assign <from> <to> "<task>" [--after "<condition>"] [--type task|direction]` — a real task in the receiver's inbox; the runner wakes them.
- `node office/cli.js say <from> <to> "<text>"` — only a speech bubble in the UI, NOT a task.

## Knowledge
- `node office/cli.js notes-find <id> "<keywords>" [--product <slug>]` — search the Obsidian notes.
- `node office/cli.js notes-check <id|all>` — validates the task notes (PM uses it).
- `node office/cli.js notes-index` — rebuild the index.

## Work targets (the agent cannot stop early)
`node office/cli.js target <id> set <n> "<what>"` · `done <n>` · `blocked "<hard blocker>"` · `clear` · `show`.

## Team and models (PM)
- `node office/cli.js team` — who exists, model, state.
- `node office/cli.js model status` · `node office/cli.js model <id> <haiku|sonnet|opus|inherit> "<reason>"` — skill `model-routing`.
- `node office/cli.js hire <id> "<Role>" --desc "<one line>" [--model m] [--voice "слово"] [--body-file f]` · `fire <id>` (owner's yes).
- `node office/cli.js agent-check <id>` — validates an agent file.
- `node office/cli.js autorun status|on|off|roles <a,b|all>|max <n>`.
- `node office/cli.js tools [allow|deny <name>]` — skills and MCP servers visible to agents.

## Vault (passwords; you only see entries granted to you)
- `node office/cli.js vault list <id>` · `node office/cli.js vault get <id> "<entry>" [login|password|url|note]`.
- The owner unlocks the vault in the office UI (http://localhost:4848 → Сейф) with his master password and grants entries per agent.

## Owner approvals (money / irreversible clicks)
- `node scripts/approve.js add "<what exactly, amount>" [--hours 12]` — only the PM, only after the owner wrote "да"/"yes" for exactly that.
- `node scripts/approve.js list` · `node scripts/approve.js clear`.
The guard hook blocks publish/pay/buy/delete/launch/budget clicks in the browser without an active approval.

## Telegram (after the owner connects a bot in .env)
`node scripts/tg-send-text.js <id> "<text>"` · `node scripts/tg-send-document.js <id> <file> ["caption"]` · `node scripts/tg-send-video.js <id> <file> ["caption"]`.
