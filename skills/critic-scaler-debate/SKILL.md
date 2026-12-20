---
name: critic-scaler-debate
description: Protocol for the critic and the scaler to decide something together at the owner's request (or for decisions over $500) - proposal, objections, answers, joint decision file with conditions and numbers, max 2 rounds.
---

# Critic + Scaler debate

## Trigger
Owner says "критик и скейлер, решите вместе / обсудите", or the PM opens it for: a new product launch, spend > $500, a new channel/marketplace, a big inventory order, anything legal-sensitive.

## Steps (files in `Reports/decisions/YYYY-MM-DD-<topic>/`)
1. **PM** writes `00-question.md`: the question, constraints (budget, timeline, owner's goals), data links. Assigns both.
2. **Scaler** writes `01-proposal.md`: recommendation, expected effect (conservative/base/optimistic), cost, time to signal, kill criterion, team plan.
3. **Critic** writes `02-objections.md`: top risks ranked (probability × impact), what must be true for it to work, cheaper tests, legal/policy flags with sources.
4. **Scaler** writes `03-answer.md`: accepts/refutes each objection with numbers, adjusts the plan.
5. Optional round 2 (only if a major objection stands): `04-objections-2.md`, `05-answer-2.md`.
6. **Joint** `DECISION.md` (one of them drafts, the other signs by adding "Agreed: <id>"):
   - Decision: GO / GO WITH CONDITIONS / NO-GO / TEST FIRST.
   - Conditions and numbers (budget cap, stop-loss, checkpoints with dates).
   - Who does what (tasks for the PM to assign).
   - If no agreement: both positions side by side, 3 lines each, and the question for the owner.
7. PM sends the owner 3-5 lines + path, and records the owner's answer (`approve.js` for money).

## Rules
- Max 2 rounds; argue with data, not opinions; change your mind when the other is right.
- Respect the owner's time: the final summary fits on a phone screen.
