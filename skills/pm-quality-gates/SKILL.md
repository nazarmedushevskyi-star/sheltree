---
name: pm-quality-gates
description: Checklists the PM runs before accepting an agent's work or showing it to the owner - per deliverable type (research, images, Shopify page, organic video, Meta ad, social post, campaign launch, critic/scaler report). Use before every 'done'.
---

# PM quality gates

Reject (send back with exact defects) if any line fails. Always open the actual files.

## Every task
- [ ] Output files exist at the promised paths, open, size > 0.
- [ ] Task note exists (`node office/cli.js notes-check <id>`).
- [ ] No secrets in files/notes; no fake reviews/claims.

## Research (researcher)
- [ ] Table filled (`Research/<Product>/research.xlsx` or the main table), every number has a source (H10 tool + date).
- [ ] Unit economics: price, landed cost, FBA fee, referral fee, PPC estimate, margin %, breakeven ACoS.
- [ ] Demand (search volume of main keywords), competition (review counts of top 10), seasonality, risks.
- [ ] Clear recommendation with 3 reasons.

## Images (photojournalist)
- [ ] Amazon main: pure white, product ≥ 85%, no text/logo/props, ≥ 2000 px. 6 secondary images present.
- [ ] Product looks exactly like the real one; text readable on a phone; contact sheet checked.

## Shopify (developer)
- [ ] Backup made; changes on a theme copy or Draft; preview link works desktop + mobile (390 px).
- [ ] Price, variants, inventory, shipping, SEO title/description, alt texts; no lorem ipsum; links work (`node scripts/link-check.js <url>`).
- [ ] Reviews only imported real ones with source recorded.

## Organic video (designer_organic)
- [ ] 9:16 1080x1920, 12-35 s, frame 0 moves, hook ≤ 7 words, captions in safe zones, no Shop Now, no logo, `captions.md` present, review.md PASS.

## Meta ad (designer_meta)
- [ ] 4:5 (and 9:16 if asked), 26-32 s, pain hook in 0-3 s, Shop Now button end card, captions, voice -14 LUFS, licensed music, no SFX, no logo.
- [ ] `meta-ad-policy-compliance` checklist PASS (no health claims, no personal attributes, no fake urgency); `python3 scripts/check-creative.py` OK.

## Social post (smm)
- [ ] Logged in `posts.csv`, link works, caption compliant, disclosure set when AI voice/scene.

## Campaign launch (meta_ads)
- [ ] launch-forecast decision file; tracking verified (Test events / Attribution tag); budget and kill rules written; owner's yes recorded (`node scripts/approve.js list`).

## Critic / scaler report
- [ ] Verdict line first; numbers with assumptions; sources with dates; questions for the owner.
