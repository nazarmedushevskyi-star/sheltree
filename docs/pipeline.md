# Work order (the PM hands tasks out in this order)

1. **researcher** — finds and checks the product in Helium 10 (Black Box, Xray, Cerebro, Market Tracker). Output: research brief in `Research/<Product>/brief.md` + row in the research table.
2. **critic** and **scaler** — read the brief. Critic: risks (legal US/China/Ukraine, Amazon policy, money). Scaler: upside and path to scale. If they disagree, they run the debate protocol (skill `critic-scaler-debate`) and give the owner ONE recommendation.
3. **owner** decides GO / NO-GO (PM asks in one line).
4. **photojournalist** — product photos, generated scenes, Amazon listing images, infographics into `Photos/<Product>/`.
5. In parallel: **designer_meta** (paid video ads with Shop Now into `Creatives/Meta/<Product>/`), **designer_organic** (organic videos into `Creatives/Organic/<Product>/`), **developer** (Shopify brand store / product page, if the task needs it).
6. **smm** — posts organic + Meta versions to Instagram and TikTok, measures, picks the best creative and sends it to meta_ads.
7. **meta_ads** — pre-launch forecast, owner's yes for the budget, launch, daily analysis, kill or scale.
8. **scaler** + **critic** — scale plan or stop, owner decides.

Questions go to the PM; the PM answers itself when it can. Agents that are not needed for a task are not woken.
