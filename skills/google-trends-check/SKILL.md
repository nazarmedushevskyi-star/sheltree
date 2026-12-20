---
name: google-trends-check
description: Quick Google Trends look for a product idea or keyword in the United States - 12-month and 5-year interest, direction, seasonality, rising related queries, top states. Uses the google-trends MCP server or the website. Supports research, seasonality planning and ad timing.
---

# Google Trends check (US)

Trends shows RELATIVE search interest (0-100), not volume. It supports a decision, never makes it alone: real Amazon volume comes from Helium 10 (Cerebro, Magnet, Black Box).

## Steps (2-5 minutes)
1. Keyword: the general name of the idea ("sunrise alarm clock", "pet hair remover"), plus 1-2 synonyms buyers use.
2. MCP `google-trends` (load with ToolSearch if deferred): interest over time, geo `US`, last 12 months AND last 5 years (seasonality repeats?). If the MCP fails: https://trends.google.com/trends/explore?geo=US&q=<keyword> in your own Playwright tab.
3. Also check "YouTube Search" and "Google Shopping" property for buyer intent, and "Related queries → Rising".
4. Record: `avg12m`, `direction` (rising / flat / falling, compare last 3 months with the same months a year ago), `peak_months`, `rising_queries` (top 5), `top_states`.

## Reading it
- avg12m < 10 → niche or tiny; needs strong Amazon data to justify.
- Steady 10-60 with mild seasonality → healthy evergreen.
- Big Q4 peak only → seasonal: plan inventory to land at FBA by early October; ads timing.
- One spike then decline → fad warning for the critic.
- Rising queries reveal angles and variations (sizes, colours, uses) for the researcher and designers.

## Output
A 5-line block in the research file (`Research/<Product>/research.md` section "Trends") with the numbers and the link to the explore URL.
