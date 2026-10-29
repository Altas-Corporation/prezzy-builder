# Example: where Northwall opens its next gym

![The film](northwall-next-gym.gif)

A one-page presentation for an invented company, Northwall Climbing: one continuous 64-second data film that plays as soon as the file opens, with no click. It asks where Northwall should open its fifth gym, states the two tests a town must pass, shows how a research agent checked one town on three web pages, scales that to all 120 towns, applies each test on a scatter of the towns, and ends on Alder Falls. Every company, town, page, and figure is invented.

To view it, build it and open `dist/deck.html`:

```
node ../../skills/prezzy-builder/engine/cli.mjs build .
```

## What went in

The user gave the agent one prompt and four attachments. All of them are in [`inputs/`](inputs):

| File | What it is |
|---|---|
| [`PROMPT.md`](inputs/PROMPT.md) | The prompt, word for word |
| [`search.png`](inputs/search.png) | A search results page for "climbing gym near Alder Falls" |
| [`gym-page.png`](inputs/gym-page.png) | The nearest gym's website |
| [`town-stats.png`](inputs/town-stats.png) | Alder Falls' page on a town statistics site |
| [`towns.csv`](inputs/towns.csv) | The research agent's table: 120 towns, one row each |

Each page also has its `.html` source, so you can open it or change it.

## The storyline

One page, `layout: film`. Every scene in [`film.yaml`](films/shortlist/film.yaml) has `hold: false` except the last, so the film runs start to finish and holds on its final frame. Each step has one caption, in the same place and role, stating one fact.

| Time | Caption | On screen |
|---|---|---|
| 0 s | Where should Northwall open its fifth gym? | Northwall's four gyms, named from `towns.csv`, and an empty fifth |
| 5.5 s | A town must pass two tests | Test 1: 40,000+ people in the town. Test 2: 25+ miles to the nearest climbing gym |
| 12 s | A search found the nearest climbing gym, 31 miles away | The search page; the camera zooms in and 31 mi drops into row 1 of a table |
| 18.5 s | The gym's own site confirmed its address | The gym's site; the address is marked and the gym's name drops into row 1 |
| 24.5 s | The town's statistics page gave 61,200 people | The town page; 61,200 drops into row 1 |
| 30.5 s | The agent repeated this for every town | The table fills with the real rows, slowly then fast, to 120 towns checked |
| 39.6 s | 10 towns have 40,000 or more people | Rows become dots by distance and population; a line at 40,000 and the smaller towns fade |
| 47.9 s | 9 towns pass both tests | A line at 25 miles; Bittern Ford, with a gym 8 miles away, is struck out; the 9 turn blue |
| 54.1 s | Alder Falls is the first town to visit | Alder Falls ringed, and a ranked table: Alder Falls, Kestrel Bay, Marrow Hill |

## How the inputs feed the film

- **The pages are rebuilt, not pasted.** [`film.js`](films/shortlist/scenes/film.js) redraws `search.png`, `gym-page.png`, and `town-stats.png` natively, in neutral grays so that blue marks only what the agent found. Each zoom is framed so no word is cut at the edge
- **The table and the scatter are `towns.csv`.** The module carries the 120 rows verbatim, because a film module runs in the browser and cannot read files. Its `setup()` checks every figure the film states (120 towns, 4 Northwall gyms, 10 large towns, 9 passing both tests, Bittern Ford, and the top 3) and fails the build if the data changes
- **The prompt asked for a two-page deck with a 40-second film.** After review, the user asked for one continuous film with no cover and no pauses, telling a fuller story: the two tests stated up front, then each applied in turn

To rebuild after a change, run the build command above again; an unchanged film is not rendered twice.
