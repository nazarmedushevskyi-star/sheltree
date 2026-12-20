---
name: shopify-shipping-taxes-markets
description: Shipping, taxes and international selling on Shopify - shipping profiles, zones and rates (flat, free over threshold, calculated), processing times and delivery promises, local delivery, US sales tax basics (nexus, collection settings), Shopify Markets, currencies, duties, languages.
---

# Shipping, taxes, markets

## Shipping (Settings → Shipping and delivery)
- **Profiles**: General profile + custom profiles for products with different rules (heavy/oversize).
- **Zones**: start with United States (domestic). Rates: e.g. free over $X (threshold matches the cart bar) and a flat standard rate below; expedited option if the fulfilment partner supports it. Carrier-calculated rates need the right plan/app.
- **Fulfilment source**: if fulfilled by Amazon MCF or a 3PL, rates and delivery promises must match their real SLAs (skill `shopify-amazon-integration`).
- **Processing time & delivery dates**: set real handling time; delivery date promises only if accurate (FTC Mail Order Rule: ship within the stated time or 30 days, notify delays and offer cancellation).
- **Packages & weights** accurate.
- **Local pickup/delivery** only if the owner operates it.

## US sales tax (basics — critic confirms; owner's accountant decides)
- Collect where the business has nexus (physical presence or economic nexus thresholds per state). Shopify Tax shows liability insights by state.
- Settings → Taxes and duties → United States → collect sales tax in registered states (registration done by the owner/accountant first).
- Product tax codes via categories; shipping taxability per state is handled by Shopify Tax.
- Marketplace facilitator laws: Amazon collects sales tax for Amazon sales; the Shopify store is our responsibility.

## Markets (Settings → Markets)
Primary market US. Add Canada/UK/EU only with the scaler/critic decision: local currency, rounding, duties/import taxes (DDP vs DDU), languages (Translate & Adapt app), domains/subfolders, compliance (EU GPSR, VAT/IOSS, UK VAT).

## Checks
Test checkout for 3 US addresses (CA, TX, NY) — shipping rate and tax lines; screenshots in the task folder.
