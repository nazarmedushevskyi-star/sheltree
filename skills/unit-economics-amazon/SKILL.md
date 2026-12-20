---
name: unit-economics-amazon
description: Calculate Amazon FBA unit economics - landed cost, referral and FBA fees, storage, PPC and returns, contribution margin, breakeven ACoS/ROAS, ROI, cash needed - with scripts/amazon-unit-economics.js; always state assumptions and sources.
---

# Unit economics (Amazon FBA)

## Inputs (each with a source)
- Price (target selling price).
- Product cost per unit (supplier quote at MOQ), packaging, labels/inserts.
- Freight per unit (sea/air to the US warehouse or straight to FBA; weight/volume based), duties & tariffs (HTS code rate + any extra China tariffs in force — check current rates), customs brokerage, inspection, prep.
- Amazon referral fee (% of price, category-specific; mostly 15%).
- FBA fulfilment fee (size tier/weight; from the Revenue Calculator or Helium 10), inbound placement fee, monthly storage per unit (seasonal), low-inventory risk.
- PPC per unit (launch: high; steady: target TACoS × price).
- Returns/refunds rate × cost (category typical; returns processing fees for some categories).

## Command
```
node scripts/amazon-unit-economics.js --price 34.99 --cost 6.20 --freight 1.10 --duty 1.50 --fba 5.80 \
  [--referral 0.15] [--storage 0.25] [--ppc 5.00] [--returns 0.05] [--other 0.30] [--moq 500] [--json]
```
Output: landed cost, total Amazon fees, profit per unit before/after ads, margin %, ROI %, breakeven ACoS (= profit before ads / price), cash for the first order, and a sensitivity table (price −10%, PPC ×2, freight ×1.5).

## Rules of thumb (not rules)
Many private-label sellers aim for ≥ 25-30% margin before ads and ROI ≥ 100% on landed cost; below ~$20 price fees usually crush margins. Use the owner's criteria when he sets them.
