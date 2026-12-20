---
name: browser-image-generation
description: Generate images without paid APIs through free web image generators in the agents' Chrome via Playwright - which services (Canva Magic Media, Microsoft Designer/Bing Image Creator, Adobe Firefly free credits, Ideogram, Krea free, Gemini/ChatGPT web if the owner has accounts), prompt recipes, limits, licences, downloading, and the product-fidelity rule.
---

# Image generation in the browser (no API)

## Services (owner signs in once in the agents' Chrome; check free limits on the day)
- **Canva** (Magic Media / Dream Lab) — also via Canva MCP (`canva-figma-mcp`).
- **Microsoft Designer / Bing Image Creator** (Microsoft account).
- **Adobe Firefly** (free monthly credits; commercially safer training data).
- **Ideogram** (good with text in images; free tier may make images public — never upload confidential product shots there).
- **Krea** (free daily units), **Gemini web** and **ChatGPT web** (image edits from a reference) if the owner has accounts.
See also `vizavi-motion/references/image-providers.md` for current free routes.
Never enter payment details or start a paid trial; if a service asks for a card → stop.

## Prompt recipe
`<subject>, <setting>, <action/composition>, <light: soft window light / golden hour / studio softbox>, <camera: 50mm, f/2.8, eye level / top-down>, <style: photorealistic lifestyle photo>, <aspect>, no text, no logo, no watermark`. Generate 4; pick; regenerate with one change at a time.

## Product fidelity (critical)
Generators redraw products wrongly. Generate the SCENE (empty counter, hands, room) and composite the REAL product cut-out (`photo-compose`). An image-to-image edit of our product is acceptable only if, at 200% zoom, shape, colours, parts and text are identical to the real product — otherwise discard.

## Licences & disclosure
Check each service's terms for commercial use; record service + date + prompt in `sources.md`. Realistic AI people in ads → AI disclosure per platform. Don't generate real people, celebrities, brands, or copyrighted characters.

## Download
Use the service's download (full resolution) → move from Downloads/`workspace/playwright/` to `Photos/<Product>/edits/gen/`; upscale/cleanup in code if needed.
