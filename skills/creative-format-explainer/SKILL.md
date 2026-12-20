---
name: creative-format-explainer
description: Format C - explainer creative: a voice explains ONE specific thing about the product (problem, mechanism, myth, comparison) with b-roll swaps and word-by-word captions, like the owner's talking-head reference. Structure, hook types, script formula, build method.
---

# Format C: explainer

Reference file: `knowledge/references/creative-formats/format-C-explainer-reference.mp4` (look at it with ffmpeg frames). Reference (owner, 2026-12-03): a ~3 min talking-head video of a woman explaining one thing in a living room. Every ~2 seconds a picture/clip pops in below the face to illustrate the exact words (urine foam, a swollen foot, a lymph diagram, a plant), big word-by-word captions in a white box, a question hook in the first line ("Do you have X? That's your Y"), a story proof, the solution and a "link below" CTA.

## What we copy (the format) and what we do NOT copy
COPY: spoken explanation of ONE concrete point; the question/symptom-style hook; visual swap every 1.5-3 s that shows what is being said; captions one to three words at a time; calm human pacing; "here is why" logic that leads to the product as the answer.
DO NOT COPY: medical or health claims, fake doctor/nurse/expert personas, "clinical proof", before/after claims, shock images. Our products are gadgets: explain real, checkable facts (how it works, what problem it removes, what is inside, how it compares). No claims we cannot support from the supplier page or the product test. Anything that sounds like treating a disease = stop and rewrite.

## Length and structure (ours: 20-45 s, 4:5 or 9:16 as the order says)
1. **Hook 0-3 s** - a question or a "you are doing X wrong" line that names the problem the viewer feels (see `hook-library`, explainer hooks). Face/presenter or product b-roll + big caption.
2. **Problem 3-10 s** - 2-3 concrete everyday pictures of the problem (b-roll swaps).
3. **Why it happens 10-18 s** - one simple reason/mechanism (a diagram/animation drawn in the vizavi pipeline or a clip).
4. **The answer 18-30 s** - the product doing the thing, close-ups, GIF loops from `GIFs/`, the key benefit in one line.
5. **Proof/ease 30-38 s** - what is in the box, how simple, buyer photos from `Review Photos/` (as they are), rating if real.
6. **CTA 38-45 s** - product + SHOP NOW button, one-line honest reason to buy now (no logo).

## The "presenter" (no real people filmed by us)
Options in order: (1) voice-over only (English neural voice from the pipeline) with the product/b-roll on screen the whole time - the default; (2) a stock/supplier clip of a real person talking is used only as b-roll, never as "our expert"; (3) animated explainer graphics (diagram, arrows, counters) with voice. Never an AI "doctor". If the owner provides a presenter/face, use it.

## Script formula (write the script before building; put it in storyboard.md)
Line 1 hook question -> line 2 "here's why" -> line 3 the one mechanism -> line 4 "that's exactly what [product] does" -> line 5 proof -> line 6 CTA. Max 90-110 words for 40 s. Each sentence maps to ONE visual in the table; no sentence without a visual.

## Build
- Word-by-word captions in a rounded white box (like the reference) or bold white with outline, centered above the lower third; style stays the same across the video.
- B-roll inserts as framed cards (rounded corners, slight pop/scale-in 6-8 frames) in the lower half, or full-screen cutaways; always real aspect ratio (see `visual-quality-guard`).
- Background music low (-22 LUFS under voice), voice -14 LUFS total; calm bed from the music library.
- Cut every 1.5-3 s; at least 12 distinct visuals per 40 s.

## Checklist
Hook is a question/problem line; ONE point explained; every sentence has a visual; no medical/fake-expert claims; storyboard with the script; quality guard passed.
