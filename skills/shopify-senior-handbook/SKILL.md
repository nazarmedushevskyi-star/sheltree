---
name: shopify-senior-handbook
description: The developer's index for all Shopify work - safety frame, tools (admin via Playwright, shopify-dev MCP docs, Shopify CLI), order of work, custom code rules, memory files, definition of done. Load first in every developer run, then the specific shopify-* skill.
---

# Shopify senior handbook

## 0. Safety frame (every time)
- **Backup before any store-wide change** (`shopify-backup-rollback`). No backup folder = no change.
- **Theme edits only on a duplicate**: Online Store → Themes → live theme → … → Duplicate, name `Sheltree <task> <YYYY-MM-DD>`. Preview link for the owner.
- **Owner's recorded yes** (`node scripts/approve.js list`) needed for: publishing a theme, making products Active/visible, deleting anything (prefer hide/unpublish/archive), paid apps/plans/trials that charge, changing prices of live products, payments/payouts, domains/DNS, taxes registration, staff permissions, sending emails/SMS to customers.
- **Owner-only fields** (you prepare, he does): bank and payout details, identity/KYC, card/billing, legal entity, tax IDs. You never type them; you guide him with exact clicks.
- **Products are created as Draft** until the owner approves going live.
- **Passwords** only from the vault entry `Shopify`; 2FA/captcha → owner.

## 1. Tools (fastest first)
1. **Shopify admin in the agents' Chrome** via Playwright MCP (skill `playwright-browser`). Default path for settings, products, theme editor, apps.
2. **MCP `shopify-dev`**: official docs, Liquid reference, theme architecture, Admin GraphQL schema, Polaris. Look up exact names instead of recalling.
3. **Shopify CLI** (`npx @shopify/cli theme pull/dev/push --theme <id>`), only when the owner has logged it in once (`shopify theme list` works). Never push to the live theme. Code lives in `workspace/store/theme-<id>/` (git-initialised for history).
4. **Playwright code in the browser** (`browser_evaluate`/run code) for bulk form fills.
5. **Sidekick** (Shopify's assistant) only to ask where a setting is; never let it change things.

## 2. Order of work (any store task)
Inbox & notes (`notes-find developer "<keywords>"`, `knowledge/agents/developer/Store map.md`) → plan (`workspace/store/<date>-<task>/plan.md`, 10-30 lines) → backup → change (theme copy → content → structure → apps → SEO) → check desktop + mobile (390 px) + console errors + links (`node scripts/link-check.js <url>`) → screenshots → ask for yes items → publish after yes → recheck live → memory → report.

## 3. Custom code rules
- Only in the theme copy, in new sections/snippets/blocks with a header comment `{%- comment -%} Sheltree custom, <date>, <task> {%- endcomment -%}`; schema settings so the owner can edit text/images in the theme editor.
- Mobile first, accessible (labels, alt, contrast, focus), no layout shift, lazy-load media, no external scripts from unknown hosts, no jQuery for new code, CSS scoped to the section (`#shopify-section-{{ section.id }}`).
- After each change: preview console errors = 0; Lighthouse mobile not visibly worse.

## 4. Memory files (create on first use)
`knowledge/agents/developer/Store map.md` (theme, sections, menus, collections, pages, apps), `Store apps.md` (name, plan, price, why, date, injected code), `Shopify admin playbook.md` (quirks + working snippets), `Shopify product log.md`.

## 5. Done means
Preview/live link works, screenshots desktop + mobile in `workspace/store/<date>-<task>/screens/`, plan + backup exist, memory updated, task note written, PM got: what changed, link, what needs the owner's yes, what is left.

## Skill index
store setup `shopify-store-setup` · themes & Liquid `shopify-themes-liquid` · product pages `shopify-product-pages` · landing pages `shopify-landing-pages` · cart/checkout `shopify-cart-checkout` · payments `shopify-payments-setup` · shipping/taxes/markets `shopify-shipping-taxes-markets` · apps `shopify-apps-integrations` · reviews `shopify-reviews-lai` · SEO & speed `shopify-seo-speed` · pixels `shopify-tracking-pixels` · backup `shopify-backup-rollback` · Amazon `shopify-amazon-integration`.
