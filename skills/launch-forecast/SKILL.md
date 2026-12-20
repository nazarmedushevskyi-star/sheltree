---
name: launch-forecast
description: Deep check BEFORE any paid Meta test for a product - evidence dossier, 10-factor scorecard, sales forecast by daily budget (chance of first sale by day, expected sales P10/P50/P90, kill rules) with scripts/launch-forecast.js, then a GO / NO-GO decision with numbers. Used by meta_ads (and the scaler for scale tests).
---

# Launch forecast (before money is spent)

## 1. Dossier (from files, never invent)
- Product, price (Amazon or store), landed cost and fees per unit (skill `unit-economics-amazon`; `node scripts/amazon-unit-economics.js …`), profit per sale before ads = the maximum CPA you can pay.
- Where the traffic goes: Shopify store (pixel purchases) or Amazon (Attribution + Brand Referral Bonus ~10% back).
- Evidence: Helium 10 demand (researcher), Ads Library proof (`ads-library-us`), best organic video and numbers from the SMM, page quality (reviews count, rating, images).
- Our history: `node office/cli.js notes-find meta_ads "<product or niche>"`, `node scripts/launch-forecast.js history list`.

## 2. Scorecard
Write `Reports/ads/launch/<slug>/scorecard.json`, every factor 0-5 with a one-line reason from the dossier:
demand, proof, wow, problem, audience, price_fit, creative, page, season, saturation. Be strict: 5 needs strong evidence; no evidence = 1-2.

## 3. Forecast
```
node scripts/launch-forecast.js --price <price> --cog <landed cost + fees> --budgets 20,30,50 --days 5 \
  --score-file Reports/ads/launch/<slug>/scorecard.json --out Reports/ads/launch/<slug>/forecast.md
```
For Amazon traffic use a lower CVR range (`--cvr 0.3,0.8,1.6`) unless our history says otherwise, and remember Attribution reports lag 1-2 days.
After a test: `node scripts/launch-forecast.js history add "<product>" <spend> <impressions> <link_clicks> <purchases> --atc <n>` so the next forecast is calibrated.

## 4. Decision (`Reports/ads/launch/<slug>/decision.md`)
- GO / GO WITH CONDITIONS / NO-GO, one paragraph why, 2-3 deciding numbers.
- Daily budget and test length (the cheapest budget with a 70%+ chance of a first sale inside the test), creatives and split, day-by-day checkpoints (CPM, link CTR, CPC, ATC, purchases), kill rules, top 3 risks.
- Send the plan to the critic for a quick check when spend > $300.

## 5. To the owner (via the PM, max 6 lines, Russian, formal)
"Сэр, <product>: GO. При $30/день шанс первой продажи до 3-го дня ~60%. Ожидаю 1-4 продажи за 5 дней. Нужен Ваш ответ «да» на запуск."
Every probability is an estimate; never launch without the owner's recorded yes.
