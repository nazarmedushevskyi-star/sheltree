---
name: amazon-attribution-meta
description: Measure and earn from Meta (and TikTok/organic) traffic sent to Amazon - Amazon Attribution tags per campaign/ad set/ad, Brand Referral Bonus enrolment, reading Attribution reports (clicks, DPV, ATC, purchases, sales), computing true ROAS with the bonus, and limits of attribution.
---

# Amazon Attribution + Brand Referral Bonus

## Requirements
Brand Registry; Seller Central access (vault entry `Amazon Seller Central`, owner's 2FA). Attribution console: Seller Central → Advertising → Amazon Attribution (or advertising.amazon.com → Measurement). Brand Referral Bonus: Seller Central → Brands → Brand Referral Bonus → enrol (owner accepts terms).

## Tags
- Create an Attribution **campaign per Meta campaign**, **ad group per ad set or creative** (naming: `META_<campaign>_<adset>_<creative>`), publisher "Facebook"/"Instagram"/"TikTok"/"Organic social", channel "Social".
- Destination: product detail page (best), or Brand Store page.
- Copy the generated tag URL; it contains `maas=` parameters. Use it as the ad's website URL (Meta); for organic bio links use separate tags per platform.
- Bulk: use the bulk-upload template for many creatives.

## Reading reports (daily, 1-2 day lag)
Clicks, Detail Page Views, Add to Carts, Purchases, Total Sales, plus "Brand halo" (other products of our brand). Compare with Meta link clicks (expect some loss).
**True ROAS** = (Attributed sales + Brand Referral Bonus) / Meta spend; BRB is a percentage of the attributed sale (check the current rate for the category, often ~10%). Also count the organic ranking lift (Keyword Tracker) as a strategic benefit.

## Limits
No pixel-level optimisation for Amazon purchases in Meta → optimise Meta for link clicks/landing page views or use Shopify as the optimisation proxy; judge by Attribution sales. Attribution window is 14 days.

## Report line
`Reports/ads/YYYY-MM-DD.md` → table: creative | Meta spend | Meta clicks | Amazon DPV | ATC | purchases | sales | BRB | true ROAS.
