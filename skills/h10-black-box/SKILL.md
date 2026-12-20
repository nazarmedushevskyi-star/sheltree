---
name: h10-black-box
description: Helium 10 Black Box in depth - Products, Keywords, Competitors, Niche and Product Targeting tabs, every filter, sensible starting presets (empty until the owner sets criteria), saving searches, exporting and triaging results.
---

# Black Box

Menu: Product Research → Black Box. Tabs: **Products**, **Keywords**, **Competitors**, **Niche** (Cerebro-style niche view), **Product Targeting**.

## Products tab filters (know them all)
Marketplace (US), Category (multi), Monthly Revenue, Price, Monthly Sales, Review Count, Review Rating, BSR, Number of Sellers, Fulfillment (FBA/FBM/AMZ), Weight, Size tier, Listing Quality Score, Number of Images, Variation count, Sales trend (90-day), Price trend, Seller country, Listing age, Include/Exclude keywords, Brand exclusions. Advanced: Sales Year-over-Year, Best Sales Period, Revenue per review, etc.

## Owner's criteria
Read `Research/criteria.md`. **Empty = no fixed criteria.** Then run broad exploratory searches and REPORT the metric distribution so the owner can decide. Commonly used starting ranges among private-label sellers (only as an exploratory example, never as the owner's rule): price $20-70, monthly revenue $5k-50k, reviews < 500 for several top sellers, weight < 3 lb, not hazmat/gated, not dominated by big brands.

## Keywords tab
Find keywords by search volume, number of competitors, title density, sales trend → niche ideas with demand but weak listings.

## Competitors tab
Enter a keyword: shows top sellers and their share; good to see brand concentration.

## Product Targeting tab
For a chosen ASIN: which competitor ASINs are weak (low rating, few images) → for PPC product targeting later.

## Workflow
1. Save each search with a name `YYYY-MM-DD <idea/filters>`.
2. Export CSV → `Research/_blackbox/<date>-<name>.csv`.
3. Triage with pandas: drop brands with > 40% share, gated/hazmat, seasonal-only, fragile/oversize; keep 10-20 ideas.
4. For each keeper go to Xray (`h10-xray`).
