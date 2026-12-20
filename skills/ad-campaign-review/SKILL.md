---
name: ad-campaign-review
description: Review and diagnose Meta ad campaigns for the brand's products (Amazon or Shopify traffic) (the owner's own campaigns or competitor ads): what worked, what failed, why, and what to test next. Constructive, evidence-based, read-only. Use when asked to check, audit or analyze ads, campaigns, creatives or test results.
---

# Ad campaign review

Goal: turn campaign data into clear decisions. Be specific, constructive and honest: name what works, what does not, the most likely cause, and the next test. Never blame; never vague advice like "improve the creative".

## Rules
- READ-ONLY. Never change budgets, pause/launch/edit ads, or touch the Ads Manager settings. Recommendations only; the owner or PM decides.
- Use only real data: an exported CSV/XLSX, screenshots, Ads Manager pages opened in the signed-in Playwright browser, or the Marketing API if a token is configured. If the data is missing, say exactly what you need (date range, columns). Never invent or estimate figures; mark estimates as "estimate".
- Pull the product's economics from the product note / `unit-economics-amazon` first: landed cost, fees, price, margin, break-even ROAS. Break-even ROAS = price / (price - landed cost - fees). Amazon fees = referral (usually 15%) + FBA fulfilment; Shopify fees ≈ 2.9% + $0.30. For Amazon traffic subtract the Brand Referral Bonus (~10%) from fees. Target CPA = margin before ad cost.
- Judge by enough data: do not call a winner or loser on tiny samples. Rule of thumb: a creative/ad set needs about 1x to 2x target CPA of spend (or 1,000+ impressions for hook metrics) before a verdict; say "too early" when below it.
- Benchmarks below are rules of thumb for US e-commerce, not facts about this account. Compare against the account's own history and the break-even math first.

## Step 1. Intake
Product, dates, objective, budget, structure (campaign / ad set / ad), audiences, placements, creatives, landing page, price/offer, tracking status (pixel/CAPI events firing?). Ask PM/owner for the missing items once.

## Step 2. Metrics funnel (read top to bottom, find the first broken step)
1. Delivery: spend, impressions, reach, frequency, CPM. High CPM (compared with account history) = weak relevance/creative or narrow/competitive audience. Frequency above ~2.5 in prospecting = fatigue.
2. Hook: 3-second video plays / impressions (thumbstop). Weak hook = first 3 seconds fail.
3. Hold: ThruPlay or average watch time. Drop-off point tells which scene loses people.
4. Click: CTR (link) and CPC. CTR (link) around 1% or more is healthy for prospecting; far lower = message/offer/creative mismatch. Check outbound vs all clicks.
5. Landing: landing page views / link clicks. Big gap = slow page, tracking loss, wrong link, mobile issues.
6. Intent: add to cart rate and cost, initiate checkout rate. Low ATC with good CTR = page/price/trust problem. High ATC with low checkout = shipping cost/trust/checkout friction.
7. Purchase: conversion rate, CPA, ROAS, AOV vs break-even. Compare CPA with target CPA from the margin.
Also check: tracking (events counted, duplicate purchases, attribution window), learning phase status, budget changes, edits that reset learning, rejected/limited ads.

## Step 3. Diagnosis (pick the most probable cause, give evidence)
- Good CTR, poor ATC → landing page, price, offer, trust (reviews, shipping time), page speed.
- Good ATC, poor purchases → checkout friction, shipping costs/time, payment options, price shock.
- Low thumbstop → new first 3 seconds (pattern interrupt, result shown first, problem hook).
- Good hook, low hold → pacing/story; cut dead scenes, show the demo earlier.
- High CPM and low CTR → creative fatigue or irrelevance; new angle, not just a new cut.
- Spend with no sales but healthy funnel metrics → check tracking and attribution first.
- Product problem signals: comments/returns/questions about quality, size, delivery time, "is this a scam".
For each finding rate confidence: high / medium / low, with the data that supports it.

## Step 4. Output (write to `knowledge/research/ad-review-<product>-<YYYY-MM-DD>.md`, summary to PM)
```
Verdict (2 lines): scale / iterate / pause / too early, and why
Economics: price, COG, break-even ROAS, target CPA vs actual
What worked (with numbers): creatives/angles/audiences/placements to keep or scale
What did not work (with numbers): and the most likely cause + confidence
Funnel: the first broken step
Next tests (max 5, prioritized): hypothesis, change, success metric, budget/time to decide
For the designer: hooks/angles/scenes that performed or failed (concrete)
Data gaps and risks
```
Keep it short, numbers first, one idea per bullet. End every review with the single most valuable next action. Never recommend relaunching unchanged losing ads, never recommend scaling before enough purchases, and never promise results.

## Competitor ad review (Ads Library)
For competitor ads use `meta-ads-library-recon`: how long ads run, how many variations, hooks, offers, formats, landing page structure, price. Longer-running ads with many variations signal winners. Report what they do well and which gaps we can beat (angle, offer, UGC, shipping promise). Do not copy their creatives or text.

## Helpful references
Skills `ads-meta`, `ads-audit`, `ads-math`, `ads-test`, `ads-creative` contain deeper checklists. Use them when the review needs more depth.
