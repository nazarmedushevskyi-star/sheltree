---
name: research-table
description: Format and commands of the research table (Excel) - one row per product candidate with all standard metrics, sources and verdict; adding/updating rows with scripts/research-table.py; the owner will refine columns later.
---

# Research table

File: `Research/research-table.xlsx` (sheet `Products`). The owner will refine the columns as the next step: keep the script's column list as the single source of truth and add columns there when he asks.

## Commands
```
.venv/bin/python scripts/research-table.py init                       # creates the file with headers if missing
.venv/bin/python scripts/research-table.py add Research/<Product>/row.json   # add or update a row (key = Product)
.venv/bin/python scripts/research-table.py list                        # print the table briefly
.venv/bin/python scripts/research-table.py columns                     # show columns and meaning
```
`row.json` = an object with any of the column keys (see `columns`). Unknown keys are refused (so typos don't create columns). Each run keeps a backup `Research/.backup/research-table-<timestamp>.xlsx`.

## Rules
- One row per product; update instead of duplicating (matched by Product name, case-insensitive).
- Numbers as numbers (no "$" in cells); dates ISO; links as full URLs (clickable).
- `Source / date` column: which H10 tools and when.
- Verdict values: strong / possible / weak / rejected (+ reason).
