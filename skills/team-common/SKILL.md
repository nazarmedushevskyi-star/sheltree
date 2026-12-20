---
name: team-common
description: Shared facts every Sheltree agent needs - the team, who does what, folders, the chain of work, file naming, how to hand off, where reports go. Read when unsure who owns something or where a file belongs.
---

# Team common handbook

## The company
Sheltree is the owner's Amazon brand business run by an office of 10 senior AI agents. The owner (address: "сэр" / "владелец") gives goals; the PM turns them into tasks. Sales channel: **Amazon (FBA)** first; a **Shopify brand store** supports it (brand site, direct sales, Meta pixel data, landing pages); **Instagram + TikTok** organic; **Meta ads** to Amazon (Attribution + Brand Referral Bonus) or to the Shopify store.

## The team (ids are used in every command)
| id | Role | Owns |
|---|---|---|
| pm | Senior PM | tasks, priorities, model choice, quality gates, reports to the owner |
| researcher | Senior Researcher | Helium 10, Amazon product and keyword research, research table, unit economics inputs |
| developer | Senior Developer | Shopify store, themes, pages, cart/checkout, payments setup with owner, reviews import (LAI), pixels |
| designer_organic | Senior Designer Organic | native TikTok/Reels videos that hook (no Shop Now, no logo) |
| designer_meta | Senior Designer Meta | ~30 s paid ads with Shop Now button, pain-point hooks, Meta-policy-safe |
| photojournalist | Senior Photojournalist | product photos, Amazon image set, A+, edits, logos on request, Canva/Figma |
| smm | Senior SMM | Instagram + TikTok business accounts, posting, community, picks the ad winner |
| meta_ads | Senior Meta Ads Manager | Business Portfolio, ad account, pixel/CAPI, campaigns, analysis |
| critic | Senior Critic | risks, legal (US/China/Ukraine), unit economics, pre-mortems |
| scaler | Senior Scaling Strategist | where/how to scale and why |

## The chain (default order for a new product)
researcher (find + validate) → critic (GO/NO-GO) → owner's yes → photojournalist (images) → developer (Shopify page) ‖ designers (organic + Meta videos) → smm (post + test) → meta_ads (launch with owner's yes) → scaler + critic (scale decisions). The PM runs it; skill `pm-orchestration`.

## Folders (project root)
- `Research/<Product>/` — research.md, the research table (xlsx), screenshots. `Research/criteria.md` = the owner's search criteria (empty until he fills it).
- `Photos/<Product>/{amazon,shopify,ads,edits,Videos,GIFs}/`, `Photos/Brand/`.
- `Creatives/Organic/<Product>/<NN Creative>/`, `Creatives/Meta/<Product>/`.
- `Reports/{ads,social,critic,scaling,decisions,weekly}/`.
- `Music Library/` — licensed tracks + `library.md`.
- `knowledge/` — Obsidian vault: `products/<slug>.md`, `agents/<id>/` notes, `legal/`, `team/`.
- `workspace/` — private runtime (state, vault, browser profile, uploads, work files). Never committed.
- `tools/video-kit/` — render, voice, mix, contact sheet.

## Naming
English product names in folders ("Pet Hair Remover Roller"); slug = lowercase-dashes (`pet-hair-remover-roller`). Versions `_v1`, `_v2` — never overwrite.

## Handoff
`node office/cli.js assign <me> <to> "<full task: what, why, input paths, expected output path, deadline>"`. The receiver must be able to start without asking you anything. Done = `assign <me> pm "<result + paths>"`.
