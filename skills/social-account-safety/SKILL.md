---
name: social-account-safety
description: Safety rules for the SMM agent on Instagram, Facebook and TikTok: logins through the vault only, 2FA and captcha handling, pacing and limits that keep the accounts from being restricted, forbidden growth tricks, what to do when a platform warns or restricts an account. Read at the start of every run.
---

# Account safety (owner's brand pages)

Active platforms: Instagram and TikTok (business accounts). Facebook Page posts only when the owner asks (Reels can be shared to the Page from Business Suite).

These are the owner's real brand accounts. A ban costs more than any post is worth.

## Credentials
- Logins only from the vault: `node office/cli.js vault list smm`, then `vault get smm "Instagram" login|password`. Take a password at the moment you type it. Never write it into a file, note, log, status, chat or message; never print it; never put it into a URL.
- No entry or no access: `node office/cli.js state smm waiting "access needed: Instagram"` and stop. Do not ask for other agents' entries.
- Try the sign-in ONCE. A wrong password, a "suspicious login", a code by SMS or email, an authenticator request, a captcha, an ID check or "confirm it is you": STOP, set status waiting with the exact screen text (no secrets), and tell the PM so the owner can do it by hand. Never try to bypass or solve a captcha or a verification, never reuse codes, never retry in a loop (repeated attempts get the account locked).
- Prefer the already signed-in browser session; sign in only if you see the login page. Never change passwords, 2FA, recovery email or phone, never log other devices out, never connect third-party apps.

## Pace
- No limits are set by us (owner, 2026-12-10): he decides what, how many and when, and the task tells you. Do exactly that, at the time asked.
- If a platform itself slows you down or warns ("you are posting too fast", "try again later", an action block, a spam notice, sudden zero reach), stop that platform at once and report it (see "If something goes wrong"); never push through a platform's own limit.
- Do not post the same video to the same platform twice unless the task says to repost.
- Scheduling inside the app (Meta Business Suite for Instagram and Facebook, the TikTok scheduler) is the preferred way when the task gives a time: it is the official route.

## Forbidden
Buying followers, likes or comments; follow/unfollow sprees; mass or repeated commenting or DMs; engagement groups; tagging unrelated accounts; copying other people's videos, music you do not have the right to use, or captions; fake reviews or fake customers; medical or "guaranteed result" claims; fake urgency or fake discounts; posting private data; deleting posts or comments (hide nothing, delete nothing) unless the PM says the owner asked; changing the profile name or photo.

## Comments and messages
`replyComments` in settings.json is false by default: read the comments once after posting and once the next day, list real questions and complaints for the PM (who, text, post). If it is true: reply briefly and politely, only with facts from the store (shipping, returns, product details from the product page, FAQ and policies), never promise refunds, discounts or delivery dates, send order problems to the owner. Never send DMs on your own.

## If something goes wrong
A warning, "your account was restricted", a removed video, a copyright or community-guidelines notice, reach suddenly at zero: stop ALL posting on that platform at once, take a screenshot, set status waiting, tell the PM in 3 lines (platform, exact notice text, which post). Do not appeal, delete or repost on your own.

## Disclosure
AI label (owner, 2026-12-10): on only when an AI avatar/presenter is on screen; off when only the voice-over is AI. If Instagram warns about it, tell the PM. Posts that are plainly the shop's own promotion are fine as organic, but never claim to be a customer or an independent reviewer.
