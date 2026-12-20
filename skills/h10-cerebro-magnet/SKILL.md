---
name: h10-cerebro-magnet
description: Helium 10 Cerebro (reverse ASIN, with Magnet merged in as seed-keyword mode) and Keyword Processor - finding the keywords that drive competitors' sales, search volume, Cerebro IQ score, competing products, organic/sponsored ranks, filtering and building the master keyword list.
---

# Cerebro (+ Magnet) and Keyword Processor

## Cerebro reverse ASIN
Keyword Research → Cerebro → paste up to 10 competitor ASINs (top sellers + fast risers). Key columns: Search Volume, Search Volume Trend, Cerebro IQ Score (volume vs competition), Competing Products, Keyword Sales, Title Density, Organic Rank / Sponsored Rank of each ASIN, Amazon Recommended, Amazon Choice, Position (Rank) avg.
Filters to start: Search Volume ≥ 300, Ranking competitors (≥ 2 of the ASINs ranking top 30), exclude competitor brand terms.

## Magnet mode (seed keyword)
Enter 1-3 seed keywords → related keywords with volume and IQ. Use to expand beyond what competitors rank for.

## Keyword Processor
Merge Cerebro + Magnet exports, dedupe, remove brand names and irrelevant terms, group by root word.

## Output
`Research/<Product>/keywords.xlsx`: tiers
- **Tier 1** (main 3-5): highest relevant volume — title + PPC exact.
- **Tier 2** (10-30): bullets + PPC phrase.
- **Tier 3** (long tail): backend search terms + PPC auto harvesting.
Record total relevant search volume of Tier 1 as a demand metric. Give the developer/photojournalist the language buyers use.
