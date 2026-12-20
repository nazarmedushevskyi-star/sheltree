---
name: amazon-product-research-playbook
description: The researcher's master workflow for finding and validating a private-label product for Amazon US with Helium 10 - idea sources, funnel, metrics to record, red flags, supplier sanity check, unit economics, brief format and handoff to the critic. Use at the start of every research task.
---

# Amazon product research playbook

## 0. Criteria
`Research/criteria.md` = the owner's rules. Empty → exploratory mode: no hard filters; collect the standard metrics below for every candidate so the owner can set criteria from data. Never invent criteria and present them as the owner's.

## 1. Idea sources
Black Box (filters/keywords tab), Amazon Movers & Shakers / New Releases, TikTok Creative Center & #tiktokmademebuyit (skill `tiktok-creative-center`), Google Trends rising queries, Reddit/Facebook groups pains, improving existing products from 1-3★ reviews, adjacent products to a winner.

## 2. Funnel
Ideas (30-50) → quick Xray screen (10-20) → deep check (5) → brief (top 3) → critic → owner.

## 3. Metrics to record (always, for each candidate)
- Demand: Tier-1 keyword search volume (Cerebro/Magnet), total relevant volume, top-10 revenue (Xray), median monthly sales of top 10, 12-month trend & seasonality (Sales Graph, Google Trends).
- Competition: review counts of top 3 and top 10 (median), rating, number of sellers/brands, brand concentration (% revenue of top 3 brands), listing quality of top 10 (images, video, A+), newcomers (< 12 months) with revenue.
- Price & economics: avg price, our target price, size tier, FBA fee, referral fee, estimated landed cost (supplier price + freight + duty), margin %, breakeven ACoS, cash needed for the first order (MOQ × landed cost).
- Differentiation: top complaints from reviews (Review Insights) and how we fix them; bundle/variation ideas.
- Risk flags: gated/hazmat, patents/trademarks, fragile, oversize, seasonal-only, compliance documents needed, IP-heavy niche (big brands), electrical/children's.
- Marketing fit: is it visual/demonstrable for TikTok/Meta video (designers and smm need this)?

## 4. Supplier sanity check (no purchase)
Alibaba/1688/Made-in-China search: 3+ suppliers make it, typical unit price ranges at MOQ, MOQ, sample cost, lead time. Record links. Ordering, sampling and payments are the owner's decisions.

## 5. Unit economics
`node scripts/amazon-unit-economics.js --price … --cost … --freight … --duty … --fba … [--referral 0.15] [--ppc …] [--returns …]` (skill `unit-economics-amazon`). Mark every input's source.

## 6. Brief (`Research/<Product>/brief.md`)
1. Verdict line (strong / possible / weak) + why in 3 bullets. 2. Metrics table (above). 3. Differentiation plan. 4. Risks. 5. Next steps (samples, trademark, images). 6. Evidence links (CSV, screenshots).
Then add the row to the table (`research-table`) and assign the critic: `node office/cli.js assign researcher critic "Verdict on <Product>: Research/<Product>/brief.md"`.

## Red flags (report, don't silently drop — the owner may still want it)
Top 3 brands > 60% revenue; all top 10 > 1,000 reviews; price < $15 (fees eat margin); heavy/oversize; strong seasonality only; patents; regulated claims; declining trend; Amazon itself sells it.
