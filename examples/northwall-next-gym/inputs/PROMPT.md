# Prompt

This is the full prompt given to the agent, with the files in this folder attached. Northwall Climbing, its towns, and every figure are invented.

```text
Make a one-minute animation for Northwall Climbing's leadership team. Northwall runs four indoor climbing gyms and wants to open a fifth. Last month a research agent checked 120 towns in our region to find where. The animation should show how it worked and what it found, so the team trusts the shortlist.

Story, in order:
1. Where should we open our fifth gym? Show our four gyms first.
2. A town must pass two tests: 40,000 or more people, and no climbing gym within 25 miles.
3. For each town, the agent searched for climbing gyms nearby (search.png).
4. It read the nearest gym's page for its location (gym-page.png) and the town's page for its population (town-stats.png).
5. It filled one row per town, 120 rows in all (towns.csv).
6. Apply the tests one at a time: first population, then distance. 9 towns pass both.
7. Alder Falls is the strongest: 61,200 people, and the nearest gym is 31 miles away. Kestrel Bay and Marrow Hill come next.

The pages it used are attached. Rebuild them in the animation so the team sees what the agent saw: zoom into the value it found on each page (31 mi, the gym's address, 61,200), mark it in blue, and carry the three values into the first row of a table. Then fill the table with real rows from towns.csv, slowly at first and then faster, up to 120. Then let the data take over: the rows become 120 dots, each test removes the towns that fail it, and the 9 hold long enough to read. End on Alder Falls with the next two below it.

The whole presentation is this one animation, full page, with no title page. It plays straight through as soon as the file opens, with no clicks, and holds on the last frame. Calm motion, one gentle ease, no bounce. Plain words, no jargon. Colors: white, navy #0F1E33, and one blue #0A5CB8 for the thing that matters.
```

## Attached files

| File | What it is |
|---|---|
| `search.html`, `search.png` | Search results for "climbing gym near Alder Falls" |
| `gym-page.html`, `gym-page.png` | The nearest gym's website: Basecamp Bouldering in Linden Cross |
| `town-stats.html`, `town-stats.png` | Alder Falls' page on a town statistics site |
| `towns.csv` | The agent's output: one row per town |
