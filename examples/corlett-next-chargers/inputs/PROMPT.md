# Prompt

This is the full prompt given to the agent, with the files in this folder attached. Corlett Charging, its sites, and every figure are invented. The state, county, and highway shapes are real.

```text
Make a one-minute animation for Corlett Charging's leadership team. Corlett runs fast chargers for electric cars and has 10 new ones to place. Show where they should go and why, so the team agrees the plan.

Story, in order:
1. Where should our next 10 fast chargers go? Start on a map of the US.
2. Shade each state by electric cars per fast charger (states.csv). Arizona has the most: 68.
3. Zoom into Arizona's counties. In 6 of the 15, the typical driver lives over 30 miles from a fast charger (counties.csv).
4. 4 of those 6 sit on Interstate 40 (i40-route.csv).
5. Zoom closer onto Interstate 40. Show the 3 fast chargers on it today; its longest gap between them is 154 miles.
6. Show the 24 possible sites along it (i40-sites.csv). Place the 10 new chargers one at a time, each in the widest gap left, in the order in the file. Afterward no gap is over 36 miles.
7. Show the result as one number: drivers in those 4 counties within 30 miles of a fast charger go from 34% to 81%.
8. Pull back out to the US with Arizona lit, and close on: work on the 10 chargers starts in March 2027.

The whole presentation is this one animation, full page, with no title page. It plays straight through as soon as the file opens, with no clicks, and holds on the last frame. The map should zoom in and out like a camera, never cut. Say once, in small type, that the figures are illustrative. Calm motion, one gentle ease, no bounce. Plain words, no jargon. Colors: white, navy #0F1E33, one blue #0A5CB8 for the thing that matters, and red for the counties and gaps that fall short.
```

## Attached files

| File | What it is |
|---|---|
| `states.csv` | Electric cars and fast chargers in each state, with cars per fast charger |
| `counties.csv` | Arizona's 15 counties: electric cars, the typical driver's miles to a fast charger, drivers within 30 miles today and with the new chargers, and whether Interstate 40 crosses the county |
| `i40-route.csv` | Points along Interstate 40 across Arizona, west to east |
| `i40-sites.csv` | The 3 fast chargers on the highway today and the 24 possible sites, each with its mile marker and position; the 10 chosen sites carry their order |
