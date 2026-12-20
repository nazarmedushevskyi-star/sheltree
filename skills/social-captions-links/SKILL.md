---
name: social-captions-links
description: How the SMM agent writes the Instagram caption, hashtags and first comment for the brand's Reel/TikTok, builds the product link with UTM tags, and sets the bio link.
---

# Captions and links (Instagram)

## Caption (start from the designer's `captions.md`, then polish)
- Line 1 = the hook, the same idea as the first seconds of the video, about 90 characters at most: it is what shows before "more".
- Lines 2-3: the benefit or the payoff in plain speech. No hype words ("amazing", "game changer"), no health claims, no invented numbers, reviews or discounts.
- One soft CTA line, never "Shop now": "Link in bio." or "Comment LINK and I will send it." Instagram captions have no clickable links, so the clickable one is the bio link.
- 3-5 hashtags, specific to the use of the product (#kitchenhacks, #cleaninghacks, #homegadgets) and true to the video; no other brands' names, no hashtag walls. 0-2 emoji.
- Short wins: 150-300 characters in total is normal (limit about 2,200). English for the US audience, spelling checked.
- AI label (owner, 2026-12-10): on only when an AI avatar/presenter is on screen; off when only the voice-over is AI. If Instagram warns about it, tell the PM. See `instagram-reels-post`.

## First comment
Post it right after publishing: the soft CTA plus the product name. Do not edit it later.

## Product link
1. Product URL = the Shopify product page `https://<store-domain>/products/<handle>` (domain in `workspace/social/accounts.md`, handle from the developer) OR the Amazon listing with an Amazon Attribution tag from `meta_ads` (skill `amazon-cta-compliance`). Which one: `workspace/social/settings.json` "link_target".
2. Open it: it must load and show the product and an "Add to cart" button. Draft or hidden products cannot be linked: tell the PM.
3. Tracking: `?utm_source=instagram&utm_medium=organic_social&utm_campaign=<product-slug>&utm_content=<hook-type>` (lowercase, dashes, no spaces). Shopify then shows organic sessions and sales by source.
4. One product per Reel: link the product page, never a collection.

## Bio link
- Bio link = the product page of the NEWEST Reel with the UTM above. Change it in the same session as the post (Edit profile, Links or Website). If the owner later sets up a link page for all organic products, use that and stop changing it.
- Do not change the bio text, name, photo or username. If the account cannot hold a link, say so in the report instead of working around it.

## Record
Every post keeps its link in `posts.csv` (`social-log.js add --link`) so organic sales can be matched in Shopify.
