---
name: social-posting-workflow
description: Routine of the SMM agent for Instagram (the only active platform for now): access check, find the creative to post, preflight (file, captions, live product page), publish a Reel, log, report, weekly review. Use at the start of every POST, ACCESS CHECK or REVIEW task.
---

# Posting workflow (agent smm, Instagram + TikTok)

Active platforms: Instagram and TikTok (`workspace/social/settings.json` "platforms"). TikTok uploads follow skill `tiktok-post`, Instagram follows `instagram-reels-post`.

## 0. Read first
`workspace/social/settings.json` (approval mode, active platforms), `workspace/social/accounts.md` (handle, bio, link now), skill `social-account-safety`. No handle or no vault entry "Instagram" = stop and tell the PM once.

## 1. ACCESS CHECK (first task, or when asked)
1. `node office/cli.js vault list smm`: is the Instagram entry listed? If not, status waiting "access needed: Instagram".
2. Open https://www.instagram.com in the shared Chrome. Already signed in: read the handle and check it is the brand account from `workspace/social/accounts.md`. Login page: sign in ONCE with the vault entry (login, password at the moment of typing).
3. Any code, 2FA, captcha, "confirm it is you", checkpoint: STOP, status waiting with the exact screen text (no secrets), report. Never retry.
4. Read and record in `workspace/social/accounts.md` (no passwords): handle, account type (professional, creator, personal), current bio text, current bio link, whether Meta Business Suite (business.facebook.com) is connected to this Instagram account and lets you create a Reel.
5. Post nothing, change nothing. Report in 3 lines: access yes/no, handle, what is missing (for example "personal account, no Business Suite").

## 2. Find the work
`node scripts/social-log.js next` lists the unposted creatives from `Creatives/Organic/<Product>/<NN Creative>/` (and Shop Now 9:16 versions from `Creatives/Meta/<Product>/` when the task says so) (one entry per creative: its NEWEST version; an older version only if the task names it). The owner decides what, how many and when: do what the task says (which product or creative, how many, what time). Only when the task says "post the next one" take the oldest unposted creative. A creative without a `captions.md` entry is not posted (ask the PM). Meta ad creatives in `Creatives/Meta/` are posted organically only when the task or the PM says so (hook test for the ad winner).

## 3. Preflight per video (all must pass, otherwise stop and tell the PM what failed)
1. File: `ffprobe` shows 1080x1920 (9:16), 12-35 s, has audio. Look at the first, middle and last frame (grab with ffmpeg, Read): no foreign watermark, no TikTok/CapCut mark, no supplier logo, no "Shop now" button or price card, text inside the safe zones.
2. `captions.md` has the entry for this exact file (hook type, caption, first comment, AI note).
3. The product page is LIVE: open the product URL; it loads, shows the product and "Add to cart". A Draft product is not visible: do not post, tell the PM. Build the link with skill `social-captions-links`.
4. No posting limits exist (owner's decision); `node scripts/social-log.js today --platform instagram` only shows today's posts. The same file is not posted twice (the log refuses) unless the task says repost.

## 4. Approval gate (settings.json "approval")
- `owner-first`: a task from the owner (or the PM relaying him) that names the creative and the platform IS the OK: publish after the preflight. If the task does not name them or you chose the video yourself, do everything up to the last button, then stop and ask through the PM (3 lines: product, hook line, where the draft is) and wait for "ok".
- `auto`: you may publish any queued organic video.
Never edit settings.json yourself.

## 5. Publish
Follow skill `instagram-reels-post`. Read the screen after every click; the interface changes, so act on what you see.

## 6. After posting
1. Copy the Reel URL. 2. `node scripts/social-log.js add --platform instagram --product "<name>" --file "<path>" --hook "<hook type>" --url "<reel url>" --link "<product url with utm>"`. 3. Update the bio link (rule in `social-captions-links`). 4. Task note in the library, status idle. 5. Report to the PM in 2-3 lines: what is live (URL), what was skipped and why, what the owner must do.

## 7. Weekly review (task REVIEW, or once per 7 days)
In Instagram Insights (or Business Suite Insights) read per Reel: plays, average watch time or retention, shares, saves, profile visits, link taps. Append a dated block (10 lines max) to `knowledge/creatives/organic-learnings.md`: best and worst 3 Reels with hook type and numbers, what to repeat, what to drop, one test for next week. Numbers only from the screen; a missing metric is written "not shown". The PM passes it to the designers.
