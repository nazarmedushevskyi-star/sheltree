---
name: shopify-reviews-lai
description: LAI Product Reviews on Shopify - installing and styling widgets, importing ONLY real reviews (our own Amazon listing, real customer CSV, real photo reviews), review request emails, moderation, star ratings in collections and Google rich results - and why fabricated or borrowed reviews are refused (FTC rule).
---

# Reviews with LAI Product Reviews ("LAI Reviews")

## Owner's rule
"Отзывы должны быть все оригинальные." Only real reviews from real buyers of THIS product. FTC's Rule on the Use of Consumer Reviews and Testimonials (in force since Oct 2024) bans fake reviews, reviews by people who didn't use the product, buying positive reviews, suppressing negative reviews, and "review hijacking" (showing reviews written for a different product). Penalties are per violation. Amazon and Shopify also ban review manipulation.

## Allowed sources
1. **Our own Amazon listing** (same product, our brand): LAI's import from Amazon by our ASIN/URL. Keep the original text, rating, date, reviewer first name/initial; mark the source "Verified Amazon buyer" style only as LAI shows it; import ALL ratings fairly (or a representative filter), not only 5★.
2. **Real store customers**: LAI review request emails after delivery (neutral wording: "How did we do?"), photo/video reviews from customers.
3. **CSV of real reviews** we collected (e.g. from our earlier sales, email replies with consent), using LAI's CSV template.
4. **Supplier/other sellers' reviews of a "similar" item**: NOT allowed by default (risk of review hijacking). Only if the critic confirms it's the substantially identical product AND the owner says yes in writing — and then disclose the source. Default answer: no.

## Never
Write, generate, paraphrase or "improve" reviews; change ratings; hide negative reviews to inflate the average; offer discounts for positive reviews (incentives allowed only for ANY honest review and must be disclosed — and never on Amazon).

## Setup
Install LAI (free plan first; paid plan = owner's yes) → app embed on the theme duplicate → product page widget (block under the description), star rating block under the title, collection card stars, carousel on home (only if enough reviews) → match theme fonts/colours → review request emails (timing: delivery + 7 days) → moderation: auto-publish 4-5★, manual check 1-3★ (publish them; only remove spam/abusive/personal data) → Google rich snippets (LAI JSON-LD) → test on mobile.

## Record
`knowledge/agents/developer/Reviews log.md`: date, product, source (ASIN / CSV / requests), count imported, star distribution.
