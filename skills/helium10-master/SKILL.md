---
name: helium10-master
description: Map of the whole Helium 10 platform (2026) for the researcher - every tool and tab, what question each answers, where it is in the menu, the Chrome extension, exports, plan limits, and the order to use them in. Load first, then the specific h10-* skill.
---

# Helium 10 master map

Login: vault entry `Helium 10` (members.helium10.com). The Chrome extension (Xray, Review Insights, Profitability Calculator, Inventory Level, Demand Analyzer) is installed in the agents' Chrome by the owner once. Plan limits apply (searches/day, Cerebro results, tracked keywords): when a limit message appears, stop and report — never create extra accounts.

## Menu → tools → question answered
| Area | Tool | Question | Skill |
|---|---|---|---|
| Product Research | **Black Box** (Products, Keywords, Competitors, Niche, Product Targeting tabs) | Which products/niches match our filters? | `h10-black-box` |
| Product Research | **Xray** (web app + Chrome extension on Amazon search/ASIN pages) | How big is this market page: revenue, sales, price, reviews, sellers, fees? | `h10-xray` |
| Product Research | **Sales Graph** (replaced Trendster) / **Demand Analyzer** | Is demand stable or seasonal? Price & BSR history? | `h10-market-tracker-sales-graph` |
| Product Research | **Review Insights** (Chrome ext.) | What do buyers love/hate? | `amazon-review-mining` |
| Keyword Research | **Cerebro** (reverse ASIN, up to 10 ASINs; Magnet now merged as keyword-seed mode) | Which keywords drive competitors' sales; search volume; ranking difficulty? | `h10-cerebro-magnet` |
| Keyword Research | **Keyword Processor** | Clean/merge big keyword lists | `h10-cerebro-magnet` |
| Listing Optimization | **Scribbles**, **Listing Builder**, **Listing Analyzer**, **Index Checker**, **Audience** (listing test panels) | Is the listing complete, indexed, persuasive? | `h10-listing-tools` |
| Operations | **Inventory Management**, **Refund Genie**, **Alerts** (hijackers, listing changes), **Follow-Up** (Request a Review automation) | Keep stock, recover FBA reimbursements, protect the listing, get legit reviews | `h10-operations-analytics` |
| Analytics | **Profits**, **Market Tracker** (competitor share, 360), **Keyword Tracker** | Are we profitable? Are we winning the market/keywords? | `h10-operations-analytics`, `h10-market-tracker-sales-graph` |
| Marketing | **Helium 10 Ads** (ex-Adtomic), **Portals** (landing pages), **Account Audit**, **URL Builder (GEMS)**, QR codes, **Anomaly Tracker** | PPC automation and external traffic | `h10-operations-analytics` |

## Standard order for a new idea
1. Black Box (find) → 2. Xray on the main keyword search page (size & competition) → 3. Sales Graph/Demand Analyzer (stability) → 4. Cerebro on top 3-5 competitors (keywords & volume) → 5. Review Insights (pains & improvements) → 6. Profitability Calculator (fees) → 7. Record in the table.

## Evidence
Every number gets: tool, filters, date, screenshot or CSV in `Research/<Product>/evidence/`. Prefer CSV exports (Black Box, Xray, Cerebro all export) and parse with `.venv/bin/python`.

## Accuracy notes
Helium 10 revenue/sales are ESTIMATES (from BSR models). Use them for relative comparison and ranges, cross-check with review velocity and Sales Graph; never present as exact.
