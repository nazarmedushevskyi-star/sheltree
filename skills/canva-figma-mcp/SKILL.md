---
name: canva-figma-mcp
description: Use the Canva and Figma MCP servers - one-time authorisation via /mcp, what each can do (Canva: create/edit designs from templates, brand kit, export; Figma: read files and frames, variables, export assets, generate code context), typical tasks for Amazon images, A+ modules, social posts and logos, and fallbacks to the browser.
---

# Canva & Figma MCP

## Setup (once, by the owner)
`.mcp.json` already declares `canva` (https://mcp.canva.com/mcp) and `figma` (https://mcp.figma.com/mcp). In Claude Code run `/mcp` → select canva → Authenticate (Canva login in the browser) and the same for figma. Free Canva accounts work; some features (Brand Kit, premium elements, Magic tools limits) need Canva Pro — never upgrade without the owner's yes. Figma remote MCP works with the owner's Figma account (Dev Mode features may need a paid seat).

## Canva (tools `mcp__canva__*`, load with ToolSearch)
- Search/create designs from templates (Instagram post/story, Amazon A+ sizes via custom dimensions, infographic), edit text/images, upload our product images, use the brand kit (colours/fonts), export PNG/JPG/PDF/MP4, list folders/designs.
- Typical: Amazon infographic (2000x2000) from a clean template; A+ modules (970x600, 300x300); social covers; quick ad statics (1080x1350).
- After export: verify size/colour in code, fix to exact specs.

## Figma (tools `mcp__figma__*`)
- Read a file/frame by link: layout, styles, variables (colours, typography), components; export frames/assets as PNG/SVG; get code context for the developer (sections that mirror a design).
- Typical: logo vectors and brand system (`logo-and-brand-kit`), pixel-exact A+ layouts, store design specs for the developer.

## Fallback
If an MCP tool fails or isn't authorised: tell the PM in one line ("нужна авторизация Canva/Figma через /mcp"), and do the job in the browser (canva.com / figma.com in your own Playwright tab) or in code (HTML→PNG).
