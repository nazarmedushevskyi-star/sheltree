#!/usr/bin/env python3
"""Research table (skill research-table). Run with the project venv: .venv/bin/python scripts/research-table.py <cmd>

  init                 create Research/research-table.xlsx with headers (if missing)
  add <row.json>       add or update a row (key = Product, case-insensitive)
  list                 short print of all rows
  columns              list columns and meanings
"""
import json, sys, shutil, datetime, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
FILE = ROOT / 'Research' / 'research-table.xlsx'
# key, header, meaning. The owner will refine these: edit here only.
COLUMNS = [
    ('product', 'Product', 'English product name (same as the folder name)'),
    ('date', 'Date', 'ISO date of the research'),
    ('idea_source', 'Idea source', 'Black Box / TikTok / reviews / Trends / owner'),
    ('main_keyword', 'Main keyword', 'Tier-1 keyword'),
    ('kw_volume', 'KW search volume', 'monthly search volume of the main keyword (Cerebro/Magnet)'),
    ('total_volume', 'Total relevant volume', 'sum of Tier-1 volumes'),
    ('top10_revenue', 'Top-10 revenue $/mo', 'Xray estimate'),
    ('median_sales', 'Median sales top-10 /mo', 'Xray estimate'),
    ('avg_price', 'Avg price $', 'Xray'),
    ('target_price', 'Our price $', 'planned selling price'),
    ('reviews_top3', 'Reviews top-3 (median)', 'Xray'),
    ('reviews_top10', 'Reviews top-10 (median)', 'Xray'),
    ('rating_avg', 'Avg rating', 'Xray'),
    ('brand_concentration', 'Top-3 brands share %', 'Xray / Market Tracker'),
    ('newcomers', 'Newcomers <12m with revenue', 'count, Xray listing age'),
    ('trend_12m', 'Trend 12m %', 'Sales Graph / Trends'),
    ('seasonality', 'Seasonality', 'peak months or "evergreen"'),
    ('size_tier', 'Size tier', 'FBA size tier'),
    ('fba_fee', 'FBA fee $', 'Revenue Calculator / H10'),
    ('landed_cost', 'Landed cost $', 'product + freight + duty + other'),
    ('margin_pct', 'Margin % after PPC', 'scripts/amazon-unit-economics.js'),
    ('breakeven_acos', 'Breakeven ACoS %', 'unit economics'),
    ('moq_cash', 'Cash first order $', 'MOQ x landed'),
    ('differentiation', 'Differentiation', 'how we beat top complaints'),
    ('video_fit', 'Video/ads fit 0-5', 'demonstrable for TikTok/Meta'),
    ('risks', 'Risks', 'gated, hazmat, patents, compliance, seasonal...'),
    ('suppliers', 'Suppliers (links)', 'Alibaba/1688 links, price range, MOQ'),
    ('verdict', 'Verdict', 'strong / possible / weak / rejected'),
    ('critic', 'Critic verdict', 'GO / conditions / NO-GO + report path'),
    ('brief', 'Brief path', 'Research/<Product>/brief.md'),
    ('sources', 'Source / date', 'H10 tools used and dates'),
]
KEYS = [c[0] for c in COLUMNS]

def need():
    try:
        import openpyxl  # noqa
        return openpyxl
    except ImportError:
        sys.exit('openpyxl missing: run `npm run setup` (or .venv/bin/pip install openpyxl)')

def init():
    op = need()
    if FILE.exists():
        return op.load_workbook(FILE)
    FILE.parent.mkdir(parents=True, exist_ok=True)
    wb = op.Workbook(); ws = wb.active; ws.title = 'Products'
    ws.append([c[1] for c in COLUMNS])
    from openpyxl.styles import Font, PatternFill
    for cell in ws[1]:
        cell.font = Font(bold=True, color='FFFFFF'); cell.fill = PatternFill('solid', fgColor='2F4A34')
    ws.freeze_panes = 'B2'
    for i, c in enumerate(COLUMNS, 1):
        ws.column_dimensions[op.utils.get_column_letter(i)].width = max(12, min(40, len(c[1]) + 4))
    wb.save(FILE); print('created', FILE)
    return wb

def backup():
    if FILE.exists():
        b = FILE.parent / '.backup'; b.mkdir(exist_ok=True)
        shutil.copy2(FILE, b / f"research-table-{datetime.datetime.now():%Y%m%d-%H%M%S}.xlsx")

def add(path):
    row = json.load(open(path, encoding='utf-8'))
    bad = [k for k in row if k not in KEYS]
    if bad:
        sys.exit(f'unknown keys {bad}; see `columns`')
    if not row.get('product'):
        sys.exit('row needs "product"')
    wb = init(); ws = wb['Products']; backup()
    target = None
    for r in range(2, ws.max_row + 1):
        v = ws.cell(r, 1).value
        if v and str(v).strip().lower() == row['product'].strip().lower():
            target = r; break
    new = target is None
    if new:
        target = ws.max_row + 1
    row.setdefault('date', datetime.date.today().isoformat())
    for i, k in enumerate(KEYS, 1):
        if k in row:
            val = row[k]
            cell = ws.cell(target, i, val)
            if isinstance(val, str) and val.startswith('http'):
                cell.hyperlink = val; cell.style = 'Hyperlink'
    wb.save(FILE); print(('added' if new else 'updated'), row['product'], 'row', target)

def lst():
    if not FILE.exists():
        print('no table yet (init)'); return
    op = need(); ws = op.load_workbook(FILE)['Products']
    for r in ws.iter_rows(min_row=2, values_only=True):
        d = dict(zip(KEYS, r))
        print(f"{d['product']} | price {d['target_price']} | vol {d['kw_volume']} | margin {d['margin_pct']} | {d['verdict']} | critic {d['critic']}")

if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    c = sys.argv[1]
    if c == 'init': init()
    elif c == 'add' and len(sys.argv) > 2: add(sys.argv[2])
    elif c == 'list': lst()
    elif c == 'columns':
        for k, h, m in COLUMNS: print(f'{k:20} {h:28} {m}')
    else: sys.exit(__doc__)
