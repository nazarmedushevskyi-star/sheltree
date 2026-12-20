---
name: meta-pixel-capi
description: Install and verify the Meta pixel (dataset) and Conversions API for the Shopify store - Facebook & Instagram app data sharing, events and parameters, deduplication, Event Match Quality, Aggregated Event Measurement/domain, testing, troubleshooting.
---

# Pixel + Conversions API

## Install (with developer)
Shopify → Facebook & Instagram app → Settings → Data sharing → **Maximum** (Pixel + CAPI). Choose the dataset (create one named `Sheltree Store`). Do not also paste a manual pixel code.

## Events to see (Events Manager → dataset → Overview)
PageView, ViewContent, Search, AddToCart, InitiateCheckout, AddPaymentInfo, Purchase — each with Browser + Server, "Deduplicated" status. Purchase has `value` and `currency=USD`; content_ids match catalog IDs.

## Test
1. Test events tab → enter store URL → browse → add to cart → checkout (test mode) → see events live.
2. Meta Pixel Helper (extension) on the store: one pixel, no errors.
3. After real traffic: **Event Match Quality** for Purchase ≥ 6 (more customer info parameters via CAPI improve it — the app handles hashing).
4. Diagnostics tab: fix warnings (duplicate events, missing parameters, domain not verified).

## Domain & AEM
Verify the store domain (Brand safety → Domains). Configure web event priority if Events Manager still requires it for the account.

## UTMs
Ads Manager → ad level → URL parameters: `utm_source=facebook&utm_medium=paid_social&utm_campaign={{campaign.name}}&utm_content={{ad.name}}` (+ `utm_term={{adset.name}}`).

## Troubleshooting
No server events → reconnect the app / check data sharing level; double Purchases → remove extra pixel code/apps; values wrong → check currency and discounts; events missing on checkout → Shopify customer events permissions/consent mode.
Record the final state in `knowledge/agents/meta_ads/Meta setup.md`.
