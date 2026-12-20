---
name: creative-formats
description: Designers (both) - the THREE creative formats (A product demo, B gift/family reaction for Christmas and gift products, C explainer), how to pick one, when to ask the owner, and the mandatory storyboard before building.
---

# Creative formats (owner, 2026-12-03) - applies to designer_meta AND designer_organic

Every creative is built in ONE of three formats. Pick before you plan.

| Format | Name | Use when | Skill |
|---|---|---|---|
| A | Product demo / organic hook (the standard we already had: problem first, organic hook, reference style, existing rules of this agent file) | default for most gadgets, kitchen, problem-solution products | the older sections in your handbook (organic hook, reference style, creative format) |
| B | Gift / family reaction (Christmas style) | the product is a gift, toy, game, fun gadget for kids/family/friends, or the season is Christmas/New Year/Valentine | `creative-format-gift-reaction` |
| C | Explainer (someone explains one specific thing about the product, voice + b-roll + word captions) | the product needs an explanation: how it works, why it is different, a problem people do not understand, a "did you know" angle | `creative-format-explainer` |

## How to choose (no asking needed when it is clear)
1. Christmas/New Year/gift/toy/game/party/kids/family product, or the owner says "New Year", "gift" -> **B** (with seasonal music from the music library).
2. The product only sells once something is explained (mechanism, hidden problem, comparison, myth) -> **C**.
3. Everything else -> **A**.
4. THREE creatives per product (the standing order): normally mix formats: e.g. 1 x best-fit format + 2 other formats with different hooks, so the owner can test. If a format truly does not fit (explainer for a pure toy), use another hook of the fitting format instead.
5. The owner names a format ("make it like the Christmas one", "explainer") -> use exactly that.

## When to ask the owner
Only if the choice is genuinely unclear AND a wrong choice would waste a whole production (two formats fit equally, or the product is seasonal borderline). Then send ONE short question to PM/owner with your recommendation ("I suggest B + C + A, ok?") and meanwhile prepare the storyboard; do not wait idle: if there is no answer when the storyboard is done, go with your recommendation and say so. When it is clear, do not ask: decide and say which format in the report.

## STORYBOARD (mandatory, before any build) - owner: "make a storyboard so everyone understands"
For EACH creative write `storyboard.md` next to the creative (and show the owner the table in your report):
- Header: product, number, format (A/B/C), hook type (from `hook-library`), length, music track (from the music library), voice (yes/no).
- Table, one row per shot: `# | time | what we see (footage file/source) | on-screen text / voice line | sound (music + voice only, no SFX) | camera/motion`.
- Hook row (0-3 s) first, product shown by second 3, payoff, proof/benefit, CTA end card (product + benefit line + SHOP NOW button, no logo).
- Source column per shot: which file in `Photos/<Product>/` (Videos, GIFs, Photos/edited) or which stock clip/URL. No shot without a real source.
- Optional: a contact sheet of the source frames (`storyboard.png`) made with ffmpeg tile so the owner sees the look.
Time: 5-8 min. Then build exactly the storyboard; if you change it, update the file.

## Always (all formats)
- Skill `visual-quality-guard` before and after rendering (no stretched, cropped-off or blurry images).
- Skill `hook-library` for the first 3 seconds.
- Skill `music-library` for music (never invent a track from scratch when a fitting one is in the library).
- 4:5 1080x1350 unless told otherwise; product + SHOP NOW button end card, no logo; no supplier brand/watermark on the finished creative; no false claims (see Meta guardrails in your handbook).

## Format D (2026-12-05): presenter + product
(No paid AI presenter services in this project; an on-camera person only from real footage the owner provides.)
