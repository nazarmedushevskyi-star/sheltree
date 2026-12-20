---
name: shopify-product-pages
description: Create and perfect Shopify product pages - product fields, variants and options, inventory, media (photos, GIFs, video, 3D), rich description with proof, metafields, alternative product templates, collections, SEO, Draft-first workflow, verification and memory.
---

# Product pages

## Inputs
Product note `knowledge/products/<slug>.md`, `Research/<Product>/listing.md` (copy and keywords), photos `Photos/<Product>/shopify/` (from the photojournalist), GIFs `Photos/<Product>/GIFs/`, videos `Creatives/`, price from the owner (never invent).

## Fields (Products → Add product)
1. **Title**: `<Brand if any> <Clear product name>` — benefit-clear, ≤ 70 chars, no supplier codes.
2. **Description** (rich text / HTML): one-line promise → 3-5 benefit blocks (bold benefit + 1-2 sentences, each with a GIF/photo proving it) → What's in the box → Specs (only real) → Care/How to use → FAQ (3-5 real questions). American English, no medical/guaranteed claims, no fake urgency.
3. **Media**: 6-10 images in order (hero, in-use, detail, size, box, lifestyle), 1 short video if available; alt text on each; GIFs in the description where they prove a claim (upload via Insert image, then place in HTML).
4. **Category** (Shopify taxonomy, most specific), **Product type**, **Vendor** (brand), **Tags** (for smart collections, e.g. `col:bestsellers`).
5. **Price**, **Compare-at** only if a real previous price; **Cost per item** (for margin reports), **Charge tax** on.
6. **Inventory**: SKU (brand-product-variant), barcode (GTIN if any), track quantity; for Amazon MCF/FBA stock see `shopify-amazon-integration`.
7. **Shipping**: physical product, weight (accurate — rates depend on it), customs info (HS code, country of origin) for international.
8. **Variants**: options (Color/Size/Pack), each variant image, price, SKU; use "bundle"/pack variants for AOV.
9. **Metafields** (Settings → Custom data): e.g. `custom.benefits`, `custom.faq`, `custom.size_chart` — render via dynamic sources in the theme so pages stay consistent.
10. **Search engine listing**: SEO title ≤ 60, meta description ≤ 155, handle short with main keyword.
11. **Theme template**: default product or `product.landing` (long-form) for ad traffic.
12. **Collections**: All products + fitting ones.
13. **Status: Draft** + Save. Active only after the owner's yes.

## Product template upgrades (theme editor, on the duplicate)
Above the fold: title, rating stars (real reviews app), price, short benefit bullets (3), variant picker, quantity, ATC + dynamic checkout buttons, trust row (shipping/returns/secure checkout — only true statements), delivery estimate (real). Below: benefits with media, how it works, comparison (no competitor brand names unless factual and legal), reviews widget (`shopify-reviews-lai`), FAQ accordion, sticky ATC on mobile.

## Verify
Preview as a customer on mobile: images load, variant switching changes image/price, ATC works, cart drawer shows correct item, no console errors, links ok. Screenshots → `workspace/store/<date>-<product>/screens/`.

## Memory
`Shopify product log.md` row, `## Shopify page` section in the product note (URL, price source, media list), playbook snippets that worked.
