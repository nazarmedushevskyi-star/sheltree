---
name: pre-mortem
description: Run a pre-mortem on a plan - assume it failed in 6 months and list the most likely stories, rate probability and impact, define early warning signs, mitigations and owners - output a risk table and a GO/conditions/NO-GO verdict.
---

# Pre-mortem

1. **Frame**: "It is <date + 6 months>. <Plan> failed badly. What happened?"
2. **Generate 10-15 failure stories** across: demand, competition, product quality, supply delays, costs/tariffs, cash flow, Amazon account/policy, Meta account/policy, IP/legal claim, team execution (agents stuck on logins, quality), owner-side tax/currency, seasonality.
3. **Score** each: probability L/M/H, impact ($ or "account loss"), detectability (early sign).
4. **Top 5**: for each — early warning metric with threshold, mitigation (cheapest effective), owner (agent), deadline.
5. **Verdict**: GO / GO WITH CONDITIONS (list) / NO-GO; plus "what would change my mind".

Output: section in `Reports/critic/YYYY-MM-DD-<topic>.md`:
| # | Failure story | P | Impact | Early sign (threshold) | Mitigation | Owner |
