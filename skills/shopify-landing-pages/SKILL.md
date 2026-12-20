---
name: shopify-landing-pages
description: Build high-converting Shopify landing pages of any complexity for Meta/TikTok traffic - product landing (long-form PDP), advertorial, listicle, quiz/bundle pages - with sections or custom Liquid, message match with the ad, speed and tracking; honest claims only.
---

# Landing pages

## Types
- **Long-form product page** (`templates/product.landing.json`): for cold ad traffic to the store.
- **Advertorial** (page template `page.advertorial.json`): editorial-style story about the problem and the solution → product page. Must be clearly labelled as an ad/sponsored where required (FTC: native ads must not deceive about being ads); no fake news-site look, no fake author/doctor.
- **Listicle** ("5 reasons…") → product.
- **Bundle/offer page**: packs with real savings.
- **Pre-launch / waitlist page** with email capture (Shopify Forms).

## Structure that converts (long-form)
1. Hero: headline = the ad's promise (message match), sub-headline, hero image/GIF of the product working, price + ATC, trust row (only true).
2. Problem → agitation (2-3 short lines with an image).
3. Solution: how it works in 3 steps (GIFs).
4. Benefits grid (4-6), each with proof media.
5. Social proof: real reviews widget, real UGC (with permission), press only if real.
6. Comparison table vs "the old way" (no false claims about competitors).
7. Offer: variants/bundles, guarantee (only what the owner actually offers), shipping times (real).
8. FAQ (objections).
9. Final CTA + sticky mobile ATC.

## Build
Theme editor sections first; missing pieces as custom sections (`shopify-themes-liquid` skeleton) with schema settings; one template per landing; assign it to the product or page.

## Performance & tracking
Lighthouse mobile ≥ 60, LCP image preloaded (first section image `loading: 'eager'`, `fetchpriority: 'high'`), compress GIFs (or MP4 loops `<video autoplay muted loop playsinline>`), UTMs preserved, pixel events (ViewContent/AddToCart) firing — test with Meta Pixel Helper / Events Manager Test events.

## Copy rules
Source claims from the product note and real tests only; no medical/health promises, no "guaranteed", no fake countdown/stock, no fabricated reviews or testimonials. The critic reviews new landing copy.

## Hand-off
Preview link + screenshots (mobile first) to the PM; meta_ads gets the final URL with UTM template.
