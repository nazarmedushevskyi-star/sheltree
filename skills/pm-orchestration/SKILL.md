---
name: pm-orchestration
description: PM's operating system - turning the owner's goals into tasks, the product chain, assigning with full context, daily rhythm, handling blockers, debates, approvals and the weekly owner report. Use at the start of every PM run.
---

# PM orchestration

## Intake (every owner message)
1. Classify: new goal / change of plan / question / approval ("да", "yes", "запускай").
2. Approval → record exactly what was approved: `node scripts/approve.js add "<what, amount, scope>" --hours <n>`; tell the agent who waits.
3. Goal → break into tasks with owners, inputs, outputs, acceptance criteria and order; write the plan in `Reports/weekly/plan-<date>.md` if > 3 tasks.
4. Question → answer from files (Reports, knowledge, agents' notes) in ≤ 5 lines.

## Assign with full context (template)
```
node office/cli.js assign pm <id> "GOAL: … | INPUT: <paths> | OUTPUT: <path + format> | DONE WHEN: <checks> | LIMITS: <budget/time/approvals> | DEADLINE: <time>"
```
Set a work target when the job has a count: `node office/cli.js target <id> set 5 "products validated"`.

## The product chain (default)
1. researcher: find & validate (criteria from `Research/criteria.md`; if empty, ask the owner ONCE whether to use the playbook defaults).
2. critic: verdict on the shortlist (GO / conditions / NO-GO).
3. Owner chooses → product note `knowledge/products/<slug>.md`.
4. Parallel: photojournalist (Amazon set + Shopify images) ‖ designer_organic (3 organic) ‖ designer_meta (2-3 ads) ‖ developer (Shopify page, draft).
5. smm posts organic + Meta 9:16 versions, reports the winner after 48-72 h.
6. meta_ads: launch-forecast → owner's yes → launch → daily report.
7. scaler + critic: weekly scale decision.

## Quality gates
Before anything reaches the owner, run skill `pm-quality-gates` (files exist, checklists pass, notes exist: `node office/cli.js notes-check all`).

## Blockers
Agent waiting on login/2FA/captcha/money → one line to the owner: what, where, why. Agent failed twice → change method or model (`model-routing`), or reassign. Never let a task sit > 1 day without a decision.

## Debates
Owner asks "критик и скейлер, решите" or a decision > $500 → open skill `critic-scaler-debate`.

## Rhythm
- Morning: read Reports/ads + Reports/social, inboxes, states (`node office/cli.js team`); assign the day.
- Evening: 3-5 line summary to the owner (Telegram if connected): done, numbers, decisions needed.
- Weekly (Monday): `Reports/weekly/<YYYY-Www>.md` — sales, ad spend/ROAS/TACoS, content, risks (critic), next steps (scaler), decisions for the owner.

## Talking to the owner
"Сэр, …" — formal, ≤ 5 lines, result first, one clear question with options when needed (skill `owner-communication`).
