---
name: shopify-amazon-integration
description: Connecting the Shopify brand store with Amazon - Buy with Prime, Amazon Multi-Channel Fulfillment (MCF) from FBA inventory, 'Buy on Amazon' buttons with Amazon Attribution links, consistent prices/claims/images across channels, inventory sync, and when to send traffic to Amazon vs the store.
---

# Shopify ↔ Amazon

## Options
1. **Buy with Prime** (Shopify app by Amazon): shoppers check out with their Amazon account on our Shopify store, Prime delivery from our FBA inventory, Amazon reviews can be shown (via the app's review widget — real reviews of our own product). Requires Brand Registry? (check current eligibility) and an FBA-enabled seller account. Fees apply (owner's yes).
2. **Amazon MCF** (Multi-Channel Fulfillment app for Shopify): Shopify orders fulfilled from FBA stock; unbranded packaging available; set Shopify shipping rates/promises to MCF SLAs (standard/expedited/priority).
3. **"Buy on Amazon" button** on the product page: link to our listing with an **Amazon Attribution** tag (from meta_ads) — earns Brand Referral Bonus on non-Amazon traffic. Use when the goal is Amazon ranking; keep the Shopify ATC too, or make it the only CTA for an "Amazon-first" landing (owner decides).

## Choosing where ads send traffic (with meta_ads and scaler)
- To **Amazon**: boosts Amazon sales velocity/ranking, BRB rebate, high trust/Prime conversion; less data (no pixel purchase), Attribution reporting lag.
- To **Shopify**: full pixel data, email/SMS capture, higher margin per order, retargeting; needs strong landing + trust.
Common: launch with Amazon traffic for ranking; build Shopify for retargeting and owned audience.

## Consistency rules
Same product name, images (photojournalist set), claims, and price parity considerations (Amazon may suppress the Buy Box if the item is much cheaper elsewhere, including our own store — keep prices aligned). Inventory: when using MCF/Buy with Prime, the Shopify inventory comes from FBA — never oversell.

## Setup steps (owner approves app install and fees)
Install the app → connect Seller Central (owner logs in/approves) → map SKUs (Shopify SKU ↔ Amazon MSKU) → choose products → configure shipping/display → test order (test mode or a real order + cancel, owner's yes) → record in `Store apps.md`.
