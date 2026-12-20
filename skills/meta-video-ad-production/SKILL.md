---
name: meta-video-ad-production
description: Full production protocol for a paid Meta video ad (~30 s, 4:5 + 9:16) - brief, angle, script, dynamic storyboard with vizavi-motion, build on the HTML/JS timeline, voice, music, captions, Shop Now end card, two reviews, compliance, export and delivery. Use for every designer_meta task.
---

# Meta video ad production

Read `references/handbook.md` (the owner's proven production rules) once per session; it is binding.

## 0. Inputs (gate)
Task with product, angle(s) or "choose", source footage/photos paths, link target (Amazon or Shopify). Product facts from `knowledge/products/<slug>.md` and `Research/<Product>/`. Missing footage → ask the photojournalist via the PM; never fake the product.

## 1. Angle and script (15 min)
- 2-3 angles from `pain-point-angles` (or the task). For each: hook line (≤ 8 words), pain beat, reveal line (sounds like a person, never repeated across creatives), 2-4 proof beats (one benefit each), honest reason to act, CTA "Tap Shop Now" / "Get yours on Amazon".
- ~70-80 words for 30 s. Run `meta-ad-policy-compliance` on the script. Save `script_v<N>.md`.

## 2. Storyboard (vizavi-motion)
Load `vizavi-motion` with the Skill tool, read its references (`storyboard.md`, `motion-and-sound.md`, `review-and-export.md`, `video-references.md` when footage is given). Write `storyboard_v<N>.md`: one idea/thread, per scene 3-5 options → chosen one + why, camera, layers, text motion, light, transition, music accent; probe the riskiest scene first.

## 3. Build (skill `video-production-kit`)
- Copy `tools/video-kit/template/` to `Creatives/Meta/<Product>/_work/v<N>/`; scene timeline in `index.html` with `renderFrame(frame)`; footage as image sequences or `<video>` frames seeked deterministically; kinetic captions from `words.json`.
- Voice: `tools/video-kit/tts.py samples` → pick → `say` → `vo.wav` + `vo.words.json`.
- Music: from `Music Library/` (licence noted) → `tools/video-kit/mix.py` (duck ~20 dB, -14 LUFS). No SFX.
- End card ~2.5 s: product hero + one benefit line + animated **Shop Now** pill button (template `shopNow()`), inside safe zones. No logo.
- Render stills first (`render.mjs … stills 0,45,90,…`), look, then `video` with `--audio mix.wav`.

## 4. Reviews (minimum two)
- `review_1.md`: contact sheet (`tools/video-kit/sheet.py`), hook check frames 0/0.5/1/2/3/4 s, every scene & transition, caption sync, audio levels, compliance → defects → fix.
- `review_2.md` on the decoded final: `python3 scripts/check-creative.py <mp4>`, ffprobe values, loudness, compliance PASS, start/end time of work.

## 5. Export & delivery
- 4:5 1080x1350 main; 9:16 1080x1920 re-composed (not just padded) when asked or for the SMM test.
- `Creatives/Meta/<Product>/<Product>_meta_<angle>_v<N>.mp4` (+ `_9x16`), `script_v<N>.md`, `storyboard_v<N>.md`, `review_1.md`, `review_2.md`, `sources.md` (footage, stock, music licences), `ad-copy.md` (5 primary texts ≤ 125 chars visible, 5 headlines ≤ 40 chars, description — all compliant).
- Status idle, task note, `assign designer_meta pm "<result + paths>"`; SMM and meta_ads are told by the PM.
