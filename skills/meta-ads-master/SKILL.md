---
name: meta-ads-master
description: Map of Meta advertising for the meta_ads agent (2026) - platform facts (Andromeda retrieval, Advantage+ sales, creative diversification, Flexible format, Advantage+ creative, CAPI), where each task lives in Business Suite/Ads Manager/Events Manager, and which skill to load for it.
---

# Meta ads master map

## 2026 platform facts that drive decisions
- **Andromeda** (Meta's ad retrieval system) matches ads to people largely by the CREATIVE. Many genuinely different creatives (angle, hook, format, person, setting) = more reach and lower cost; 10 colour variants of one video = one creative. Creative is the new targeting.
- **Broad targeting + Advantage+ audience** usually beats narrow interests for sales once the pixel has data; use suggestions, not hard limits (except legal age/location).
- **Advantage+ sales campaigns** (formerly ASC) automate audience/placements/budget; good for scaling proven creatives. Manual sales campaigns for controlled tests.
- **Flexible ad format**: up to 10 images/videos in one ad; Meta picks the best per placement/person. **Advantage+ creative** enhancements (text improvements, visual touch-ups, music, etc.): turn OFF anything that could change claims or add music we haven't licensed; keep safe ones after review.
- Up to **5 primary texts and 5 headlines** per ad (text variations).
- **Conversions API** + pixel with dedup; Event Match Quality matters for optimisation.
- Learning phase ≈ 50 optimisation events per ad set per week; frequent big edits reset it.
- Attribution default 7-day click / 1-day view; compare windows in reporting.

## Where things live
| Task | Place | Skill |
|---|---|---|
| Portfolio, Page, IG, ad account, people, payment | business.facebook.com → Settings | `meta-business-setup` |
| Pixel/dataset, CAPI, domains, AEM | Events Manager, Brand safety | `meta-pixel-capi` |
| Amazon traffic measurement | Amazon Attribution + BRB | `amazon-attribution-meta` |
| Campaign build & tests | Ads Manager | `meta-campaign-structure`, `ads-create`, `ads-test` |
| Policy | Advertising Standards, Account Quality | `meta-ad-policy-compliance`, `meta-account-safety` |
| Analysis & optimisation | Ads Manager reports, breakdowns | `meta-ads-analysis`, `ads-monitor`, `ads-optimize`, `ad-campaign-review` |
| Budgets & math | — | `ads-budget`, `ads-math`, `launch-forecast` |
| Competitor recon | Ads Library | `ads-library-us`, `meta-ads-library-recon`, `ads-competitor` |
| Reports | `Reports/ads/` | `ads-report` |

## Golden rules
Tracking verified before spend · owner's yes before any launch/budget change · one change at a time with a written reason · kill losers fast, scale winners slowly · creative volume and diversity every week · honest claims only.
