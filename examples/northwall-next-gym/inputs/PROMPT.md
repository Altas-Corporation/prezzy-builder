# Prompt

This is the full prompt given to the agent, with the files in this folder attached. Northwall Climbing, its towns, and every figure are invented.

```text
Make a two-page presentation with a 40-second animation for Northwall Climbing's leadership team. Northwall runs four indoor climbing gyms and wants to open a fifth. Last month a research agent checked 120 towns in our region to find where. The animation should show how it worked and what it found, so the team trusts the shortlist.

Story, in order:
1. We asked the agent: "Find towns in our region that could support a new gym."
2. For each town, it searched for climbing gyms nearby (search.png).
3. It read the nearest gym's page for its location (gym-page.png) and the town's page for its population (town-stats.png).
4. It filled one row per town, 120 rows in all (towns.csv).
5. 9 towns have 40,000 or more people and no gym within 25 miles.
6. Alder Falls is the strongest: 61,200 people, and the nearest gym is 31 miles away. Kestrel Bay and Marrow Hill come next.

The pages it used are attached. Rebuild them in the animation so the team sees what the agent saw: zoom into the value it found on each page (31 mi, the gym's address, 61,200), mark it in blue, and carry the three values into the first row of a table. Then fill the table with real rows from towns.csv, slowly at first and then faster, up to 120. Then let the data take over: the rows become 120 dots, the 9 towns turn blue, and the 9 holds long enough to read. End on Alder Falls with the next two below it.

Page 1 is a title page whose title is the answer. Page 2 is the animation, full page, playing straight through on one click. Calm motion, one gentle ease, no bounce. Plain words, no jargon. Colors: white, navy #0F1E33, and one blue #0A5CB8 for the thing that matters.
```

## Attached files

| File | What it is |
|---|---|
| `search.html`, `search.png` | Search results for "climbing gym near Alder Falls" |
| `gym-page.html`, `gym-page.png` | The nearest gym's website: Basecamp Bouldering in Linden Cross |
| `town-stats.html`, `town-stats.png` | Alder Falls' page on a town statistics site |
| `towns.csv` | The agent's output: one row per town |
