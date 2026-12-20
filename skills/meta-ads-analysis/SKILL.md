---
name: meta-ads-analysis
description: Deep daily and weekly analysis of Meta ads - the metric funnel, breakdowns, creative diagnostics (hook/hold/CTR), cost diagnostics (CPM/CPC/CPA), landing vs offer problems, kill/iterate/scale rules, Attribution blend for Amazon, and the daily report format.
---

# Meta ads analysis

## Daily pull (Ads Manager, last 1/3/7 days, campaign → ad set → ad)
Columns preset `Sheltree Daily`: spend, impressions, reach, frequency, CPM, link clicks, CTR (link), CPC (link), landing page views, 3-s video plays, ThruPlays, hook rate (3-s plays / impressions), hold rate (ThruPlays / 3-s plays), ATC, IC, purchases, CPA, purchase value, ROAS. Amazon: add Attribution numbers (`amazon-attribution-meta`).

## Diagnose top-down (stop at the first broken step)
1. **Tracking**: events arriving? spend with zero clicks/LPV = delivery or link problem.
2. **Delivery**: learning limited? CPM very high (> 2× account median) → audience/placement constraints or low-quality creative signals.
3. **Creative**: hook rate < 20-25% → new first 3 seconds; hold rate low → middle is boring; CTR < 0.8% → weak promise/CTA.
4. **Landing**: CTR fine, LPV/click < 70% → slow page or redirect; ATC rate < 5% → page/offer mismatch (tell developer).
5. **Checkout/Offer**: ATC ok, purchases low → price, shipping cost, trust, payment options (critic + developer).
6. **Economics**: CPA vs breakeven CPA (`unit-economics-amazon`).

## Breakdowns
Age, gender, placement, platform, device, region, time of day; creative-level by ad. Don't over-segment on tiny numbers; look for big, consistent differences.

## Decisions (write them, then do after the owner's yes where money changes)
- **Kill**: spend ≥ 2× target CPA with 0 purchases; CTR < 0.6% after 2,000 impressions; CPA > 1.5× target for 3 days.
- **Iterate**: good hook/CTR but weak CVR → landing; weak hook but good CVR → new hooks on the same body.
- **Scale**: CPA ≤ target for 3+ days with ≥ 10 purchases → +20-30% budget or move to the scale campaign.
- **Fatigue**: frequency > 3 (prospecting) + rising CPA → new creatives.

## Daily report `Reports/ads/YYYY-MM-DD.md`
1. Line 1: spend, purchases/Amazon orders, CPA, ROAS (true ROAS for Amazon) vs target.
2. Table per active ad.
3. 3 decisions (what, why, expected effect) + which need the owner's yes.
4. Requests to designers/developer.
Owner summary (via PM): 3 lines, Russian, formal.

## Weekly
Trend charts (CPA, ROAS, CPM, CTR), creative leaderboard, learning-phase status, budget plan for next week (with scaler), risks (critic).
