---
name: music-library
description: Designers - the shared music library folder. Download royalty-free music once (Christmas and others), save it with a catalog, and reuse tracks instead of generating low-quality music for every creative.
---

# Music library (owner, 2026-12-03)

Why: music generated inside the store pipeline is of poor quality. Use real, good royalty-free tracks instead, and keep every downloaded track for reuse.

## Folder (create once, never re-create)
`Music Library/` in the project root with subfolders `Christmas/`, `Upbeat/`, `Calm/`, `Cinematic/`, `Fun-Kids/`, `SFX/` and a catalog file `Music Library/library.md`.
Catalog line per track: file name, mood, bpm, length, source URL, license (must allow commercial/ads), date added, used in (product numbers).

## Where to get tracks (only sources whose license allows commercial use in ads without per-ad claims)
Pixabay Music, Mixkit, YouTube Audio Library (check each track's license: "no attribution needed"), Free Music Archive (CC0/CC-BY only; CC-BY needs attribution, avoid unless unavoidable), Uppbeat free tier (note attribution rules), Incompetech (CC-BY). Prefer tracks that need NO attribution. SFX: Mixkit/Pixabay SFX, Freesound CC0 only.
NEVER use commercial pop/Christmas hits (e.g. famous Christmas songs recordings) in ads: Meta/Instagram mutes or takes down ads with copyrighted music and the account is at risk. Public-domain compositions are fine only as our own recording or a CC0/royalty-free recording.

## Procedure
1. Before downloading, search `library.md` for a fitting track (mood, bpm 100-130 for fast cuts) - reuse first.
2. Need new ones: open the source in the shared Chrome (`playwright-photo`), download 3-5 candidates per mood at once (e.g. 5 Christmas, 5 upbeat), listen/inspect (ffprobe length, loudness) and keep only good ones (clean loop/ending, no vocals unless a Christmas vocal with a clear license).
3. Normalize a copy to about -16 LUFS (`ffmpeg-normalize` or `loudnorm`), keep the original; name `<mood>-<title>-<bpm>bpm.mp3`.
4. Add to `library.md` with the license text/URL (screenshot of the license page saved next to it when unclear).
5. In the creative, trim/loop to length, fade out the last second, duck music under voice (-22 LUFS) and add NOTHING else: no SFX (owner rule 2026-12-05, skill `creative-feel-and-audio`).
6. Write the used track in storyboard.md and notes.md.

## Seasonal note
Christmas/New Year creatives (format B): choose a track from `Christmas/` (cheerful instrumental, sleigh bells ok). Keep at least 8 Christmas tracks in the library during the season so creatives of different products do not all share one song.
