---
name: model-routing
description: How the PM chooses the Claude model and effort for each agent and task - opus with maximum thinking for PM, researcher, critic, scaler, meta_ads strategy; sonnet for developer, designers, photojournalist, smm execution; haiku for tiny mechanical jobs - and how to switch with the office CLI.
---

# Model routing (PM)

Owner's rule: the PM and the Researcher always think on the strongest model with maximum effort; the Developer and other executors use the model that fits the task. The PM watches tasks and decides.

## Defaults (set in agent files and office/runner.js)
| Agent | Model | Effort | Why |
|---|---|---|---|
| pm | opus | max | planning, judgment, quality gates |
| researcher | opus | max | deep analysis, numbers, Helium 10 |
| critic | opus | max | risk and legal reasoning |
| scaler | opus | max | strategy |
| meta_ads | opus | max | money decisions, diagnosis |
| developer | sonnet | xhigh | long coding/browser sessions, speed + quality |
| designer_meta / designer_organic | sonnet | xhigh | long builds, many tool calls |
| photojournalist | sonnet | xhigh | many edits |
| smm | sonnet | high | browser routine |

## When to switch (and switch back after the task)
- Developer → **opus** for: checkout/payment logic, complex Liquid architecture, debugging something that failed twice, a migration. Back to sonnet after.
- Designer → **opus** for the storyboard/creative concept of a new product when the first 2 versions were weak.
- SMM → **opus** for the weekly analysis and winner choice if numbers are mixed.
- Any agent → **haiku** only for trivial mechanical jobs (rename files, convert formats, copy a list) — never for anything the owner will see.
- Researcher and PM never go below opus (owner's rule).

## How
`node office/cli.js model <id> opus "checkout bug, failed twice"` → do the task → `node office/cli.js model <id> sonnet "back to default"`. `node office/cli.js model status` shows the current state. Log the switch in the PM's daily note (why, cost/benefit).

## Cost sense
Opus costs more per token; pay for it where a wrong decision costs money (ads, product choice, legal) or where a weaker model loops. Don't pay for it on routine clicks.
