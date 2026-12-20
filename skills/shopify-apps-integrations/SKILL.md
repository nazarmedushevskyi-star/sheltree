---
name: shopify-apps-integrations
description: Choosing, installing, configuring and removing Shopify apps safely - evaluation checklist, permissions review, app embeds vs code injection, the essential app stack for an Amazon brand's store, cost control, leftovers cleanup and the apps register.
---

# Apps & integrations

## Evaluate before installing
- Do we already have an app for this job? (Settings → Apps) — never two apps for one job.
- Built for Shopify badge, rating ≥ 4.5 with many recent reviews, active support, privacy policy, works with our theme (app blocks/embeds), performance impact.
- Pricing: free plan or the owner's yes for any charge (trials that auto-charge count as paid).
- Permissions screen: read it; access unrelated to the job (e.g. customer data export for a countdown app) = stop and ask.

## Install & configure
Install → enable its **app embed** on the theme DUPLICATE (Theme editor → App embeds) → place its **app block** → configure → test on one product (desktop + mobile) → record in `knowledge/agents/developer/Store apps.md` (name, plan, price, why, date, embeds/blocks, settings).

## Essential stack (start minimal; owner approves paid ones)
| Job | Typical choice |
|---|---|
| Reviews | LAI Product Reviews (`shopify-reviews-lai`) |
| Meta pixel/CAPI + catalog | Facebook & Instagram by Meta (`shopify-tracking-pixels`) |
| Google | Google & YouTube app (GA4, Merchant Center) |
| Search & recommendations | Shopify Search & Discovery (free) |
| Email/SMS | Shopify Email (free tier) or Klaviyo (free tier) — consent required |
| Forms/pop-up | Shopify Forms (free) |
| Amazon | Buy with Prime / Amazon MCF (`shopify-amazon-integration`) |
| Translate | Translate & Adapt (free) when adding markets |
| SEO/speed | theme-native first; apps only when needed |

## Remove
Owner's yes → uninstall → remove leftover app blocks/snippets/script tags from the theme duplicate (search code for the app name) → check speed and console → update `Store apps.md`.

## Integrations
Google Merchant Center (product feed), TikTok channel (catalog/pixel) when smm/meta_ads need it, Shop app. Each with the same evaluate/test/record routine.
