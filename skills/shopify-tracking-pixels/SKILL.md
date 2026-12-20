---
name: shopify-tracking-pixels
description: Tracking on Shopify for ads - Meta pixel + Conversions API through the Facebook & Instagram app (maximum data sharing), domain verification, event testing and deduplication, customer events (custom pixels), UTM conventions, GA4 via Google & YouTube app, TikTok pixel; privacy and consent.
---

# Tracking & pixels

## Meta (with meta_ads)
1. Install **Facebook & Instagram** (by Meta) app → connect the owner's Business Portfolio, ad account, Page, Instagram, pixel (dataset) and catalog (the owner may need to log in/approve — 2FA is his).
2. **Data sharing: Maximum** (pixel + Conversions API server-side). Events: PageView, ViewContent, Search, AddToCart, InitiateCheckout, AddPaymentInfo, Purchase (value + currency), with `event_id` dedup handled by the app.
3. **Domain verification** in Business Settings → Brand safety → Domains (DNS TXT by the owner, or meta-tag in the theme head via the theme duplicate).
4. **Test**: Events Manager → Test events with the store URL; Meta Pixel Helper extension; place a test order (test mode) → Purchase received both Browser and Server, deduplicated; Event Match Quality visible after traffic.
5. Don't add a second manual pixel snippet (double counting).

## Customer events (Settings → Customer events)
Custom pixels run in a sandbox; use for extra tools (e.g. TikTok if no app) — subscribe to standard events (`analytics.subscribe('product_added_to_cart', …)`). Keep them minimal.

## Google
Google & YouTube app → GA4 + Merchant Center; or GA4 via custom pixel. Search Console verification (owner).

## TikTok
TikTok app/channel → pixel + Events API when smm/meta_ads start TikTok ads.

## UTM convention (with meta_ads and smm)
`utm_source=facebook|instagram|tiktok&utm_medium=paid_social|organic_social&utm_campaign=<product-slug>-<yyyymm>&utm_content=<creative-id>`. Meta dynamic parameters: `{{campaign.name}}`, `{{adset.name}}`, `{{ad.name}}`.

## Privacy
Shopify Customer Privacy settings: cookie banner for regions that need it, honour opt-outs (US state privacy laws, e.g. CCPA "Do not sell or share" link); privacy policy mentions pixels. The critic checks.
