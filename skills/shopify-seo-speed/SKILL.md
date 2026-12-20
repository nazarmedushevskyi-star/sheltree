---
name: shopify-seo-speed
description: SEO and speed for Shopify - information architecture, keyword mapping from Helium 10/Research, titles and metas, structured data, internal links, blog, redirects and 404s, sitemaps, image SEO; Core Web Vitals audit and fixes (images, apps, scripts, fonts, LCP/CLS/INP).
---

# SEO & speed

## SEO
- **Keyword map**: from `Research/<Product>/keywords.xlsx` — one primary keyword per page (home, collection, product, blog post). Buyers' language (Cerebro/Magnet + Google related searches).
- **On-page**: SEO title ≤ 60 chars (keyword first, brand last), meta description ≤ 155 (benefit + CTA), H1 once, handles short and clean, image file names and alt texts descriptive, internal links (collections ↔ products ↔ blog).
- **Structured data**: Product (price, availability, brand, GTIN if any), AggregateRating only from real reviews (LAI), Breadcrumb, Organization; validate with Google Rich Results Test.
- **Collections**: 100-200 words of helpful intro text (top or bottom), filters (Search & Discovery).
- **Blog**: helpful how-to/use-case articles that target informational keywords and link to products; no keyword stuffing; real author info.
- **Technical**: `/sitemap.xml` (auto), submit in Google Search Console (owner verifies the property; meta tag via theme), redirects for changed handles (Online Store → Navigation → URL redirects), fix 404s, avoid duplicate content (canonical is theme-handled; don't index tag pages), robots.txt.liquid only if needed.

## Speed (Core Web Vitals)
1. Measure: PageSpeed Insights mobile for home, collection, product; Shopify Online Store speed report.
2. Fix in this order: (a) hero image size/format (`image_url: width:` + `widths`, `fetchpriority: 'high'`, no lazy on LCP), (b) remove unused apps and their leftover scripts, (c) replace big GIFs with MP4/WebM loops, (d) defer non-critical JS, (e) limit font families/weights (`font_display: swap`), (f) reserve space for images/embeds (CLS), (g) reduce third-party pixels to what meta_ads needs.
3. Re-measure; log before/after in the task note.
