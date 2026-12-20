---
name: tiktok-post
description: How the SMM uploads and publishes a video on TikTok through the web (TikTok Studio in the browser) - upload, cover, caption, hashtags, settings (comments, duet/stitch, AI label, disclosure), schedule or post with approval, and logging.
---

# TikTok post (web)

1. Open https://www.tiktok.com/tiktokstudio/upload (signed in to the brand Business account; vault `TikTok` if needed).
2. **Preflight** (as in `social-posting-workflow`): 9:16 1080x1920, 12-35 s (or up to 60 s if the creative is longer), audio present, captions inside safe zones (TikTok UI covers the right ~12% and bottom ~20%), no watermark of other apps.
3. **Upload**: click Select video → `browser_file_upload` with the absolute path → wait until "Uploaded" and the preview plays.
4. **Caption**: first line = the hook (from `captions.md`, TikTok version), 1-2 lines, soft CTA ("Link in bio", "Search <brand> on Amazon"), 3-5 relevant hashtags (#amazonfinds only if it's really on Amazon). Mentions only with permission.
5. **Cover**: choose the hook frame; optional cover text short.
6. **Settings**: Who can view = Everyone; comments on; Duet/Stitch on (reach) unless the owner says otherwise; **AI-generated content** toggle ON if AI voice/visuals make realistic content; **Content disclosure** → "Your brand" for own-brand promotion (and "Branded content" if a paid partner); location off.
7. **Music**: our audio only or Commercial Music Library; never trending copyrighted songs.
8. **Schedule or Post**: posting is a publish click (guard). With an approved content plan (`node scripts/approve.js list`) → Post or Schedule at the planned time (Eastern 11-13 or 19-21 by default). Otherwise stop before the button and ask via the PM.
9. After posting: copy the video URL (profile → video), `node scripts/social-log.js add --platform tiktok --product "<name>" --file "<path>" --hook "<type>" --url "<url>" --link "<link>"`.
10. Check after 1 h: video processed, not restricted ("Under review"/"Ineligible for For You" → read the reason, report).
