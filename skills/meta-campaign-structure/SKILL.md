---
name: meta-campaign-structure
description: How to structure Meta campaigns for an Amazon/Shopify brand in 2026 - testing vs scaling campaigns, Advantage+ sales vs manual, CBO/ABO, audiences, placements, optimisation events (Shopify purchase vs Amazon traffic), creative testing method, naming conventions, budgets and scaling steps.
---

# Campaign structure

## Objective & optimisation
- Traffic to **Shopify**: Sales objective, optimise for Purchase (pixel/CAPI). If not enough purchases (< ~50/week), optimise for Add to Cart or Initiate Checkout temporarily.
- Traffic to **Amazon**: Sales or Traffic objective optimised for **Landing page views** (no Amazon purchase signal); measure with Attribution. Consider routing via a Shopify "Buy on Amazon" landing to keep pixel data (test).

## Default structure
1. **TEST** campaign (manual Sales, ABO or CBO with min spend): 1 ad set per concept group or 1 ad set with 3-6 different concepts; broad US 18-65+ with Advantage+ audience; Advantage+ placements; 7-day click attribution.
2. **SCALE** campaign: Advantage+ sales campaign with proven winners (3-10 creatives), higher budget, cost cap/bid cap optional once CPA is known.
3. **Retargeting** (Shopify only, when traffic exists): site visitors/ATC 30d, engaged IG/FB 60d — small budget, objection-handling creatives.

## Creative testing method
- Test **concepts** (angle/hook/format), not tiny edits. 3-6 per round; each needs ~1-2× target CPA of spend or ≥ 1,000-2,000 impressions for hook metrics before a verdict.
- Winners: hook rate ≥ 25-30%, link CTR ≥ 1%, CPA ≤ target. Iterate winners: new hooks on the same body, new first 3 s, new format (static/carousel/UGC-style).
- Use Flexible format and up to 5 texts/headlines; turn off Advantage+ creative options that alter claims or add unlicensed music.

## Naming
`<objective>_<dest>_<product>_<stage>_<yyyymmdd>` → e.g. `SALES_AMZ_petroller_TEST_20261220`; ad set `BROAD_US_18-65_<note>`; ad `<creativeId>_<angle>_<format>_v<N>` (same id as the file name in `Creatives/Meta/`).

## Budgets (proposal → owner's yes)
Test: enough for ~50 link clicks per creative within 3-4 days. Scale: +20-30% every 48 h on stable winners, or duplicate into the scale campaign; never double overnight. Stop-loss written in the plan.

## Every launch file
`Reports/ads/plans/YYYY-MM-DD-<name>.md`: goal, structure, budgets, creatives, URLs (UTM/Attribution), kill & scale rules, owner's approval line.
