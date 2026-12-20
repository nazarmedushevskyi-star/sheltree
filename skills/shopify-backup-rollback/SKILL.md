---
name: shopify-backup-rollback
description: Full Shopify store backup before any store-wide change and the rollback procedure - products CSV, theme duplicate and files, menus, collections, pages, policies, store texts, apps, manifest - stored in workspace/store-backups with dated folders.
---

# Store backup & rollback

Run (a) before the first change of every store-wide task, (b) when the owner/PM says "бэкап магазина", (c) before publishing a theme.

**Where:** `workspace/store-backups/<YYYY-MM-DD-HHMM>-<reason>/` (never overwrite or delete an old one; private, not committed).

## What goes in
1. **Products**: Products → Export → All products → CSV for Excel → `products.csv` (if emailed for big stores: note it in the manifest; the owner saves it).
2. **Theme in store**: live theme → … → Duplicate → rename `BACKUP <date> <reason>` (never edit/delete it). Note live theme name/id.
3. **Theme files**: with CLI `npx @shopify/cli theme pull --theme <live-id> --path <backup>/theme` (read-only pull is safe); otherwise "Download theme file" (emailed to the owner — note it).
4. **Menus** → `menus.md` (titles, links, nesting).
5. **Collections** → `collections.md` (title, handle, description, smart conditions, SEO, sort, manual product lists).
6. **Pages** → `pages/<handle>.html` (body HTML + SEO); **policies** → `policies/<name>.html`.
7. **Store texts** → `store-texts.md` (home title/meta, announcement, header/footer texts).
8. **Apps** → `apps.md` (name, plan, price).
9. **Discounts** → `discounts.md` (codes, rules, dates).
10. **MANIFEST.md**: date, reason, contents, what couldn't be saved, rollback steps with real names.
Check: every file exists and isn't empty; product rows match the admin count (variants count).

## Rollback (only when the owner asks, naming the backup)
- Design: publish the `BACKUP …` theme or the old live theme (owner's yes).
- Menus/collections/pages/policies/texts/discounts: restore from files one by one, compare.
- Products: only what changed, via import "Overwrite products with matching handles" (owner's explicit yes), never delete products not in the CSV; check 3 by hand.
- After rollback: new backup `after-rollback`; report what was and wasn't restored.
