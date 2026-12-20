---
name: social-analytics-winner
description: Read Instagram and TikTok analytics, compare organic videos fairly, score them, and pick the winner to hand to meta_ads for paid testing - metrics, timing, scoring formula, thresholds, cross-platform confirmation, and the weekly social report.
---

# Social analytics & choosing the ad winner

## When
Read each post at 48-72 h (most organic reach happens by then) and again at 7 days.

## Where
Instagram: post → View insights (accounts reached, plays, watch time, avg watch time, skip rate if shown, likes, comments, shares, saves, profile activity, link taps). Professional dashboard for account trends. TikTok: TikTok Studio → Analytics → video: views, total play time, average watch time, watched full video %, new followers, traffic source (For You %), retention curve, likes/comments/shares/saves.

## Log
Append to `Reports/social/metrics.csv`: date, platform, post url, file, product, hook type, views, avg watch (s), completion %, likes, comments, shares, saves, profile visits, link clicks.

## Score (per video)
- Hook rate ≈ share of viewers past 3 s (TikTok retention at 3 s; IG: 1 − skip rate if shown).
- Hold = completion %.
- Engagement score = (shares×3 + saves×2 + comments + likes) / views.
- Intent = link clicks + "where to buy" comments per 1,000 views.

## Winner rule (for paid testing)
Views ≥ 2× the account median of the last 10 posts AND hook rate ≥ 30% AND engagement score above median; ideally confirmed on both platforms or by 2 similar variants. A video with high intent but average views can also be a candidate (note it).

## Hand-off
`Reports/social/<date>-winner-<product>.md`: table of candidates, why the winner, which hook type/angle; then `node office/cli.js assign smm meta_ads "Ad candidate: <file>, why: <numbers>, report: <path>"` and tell designers (via PM) to make 2-3 iterations of the winning hook.

## Weekly report `Reports/social/<YYYY-Www>.md`
Followers, reach, top 3 / bottom 3 with reasons, best hook types, posting times that worked, community themes, plan for next week.
