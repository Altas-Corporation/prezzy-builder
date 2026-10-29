# Example: where Northwall opens its next gym

![The film](northwall-next-gym.gif)

A one-page presentation for an invented company, Northwall Climbing: one continuous 63-second film that plays as soon as the file opens, with no clicks. It shows how a research agent chose a town for a fifth gym, then ends on Alder Falls. It is one-shot: a fresh agent with the prezzy-builder skill built it from the prompt below and the files in [`inputs/`](inputs), without seeing any earlier version or this folder, and nobody edited it afterward. Every company, town, page, and figure is invented.

To view it, build it and open `dist/deck.html`:

```
node ../../skills/prezzy-builder/engine/cli.mjs build .
```

## The prompt

The user attached three web pages the research agent read, each as a picture and as HTML, and the agent's table of 120 towns. All of them are in [`inputs/`](inputs).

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

## The storyline

One page, `layout: film`. Every scene in [`film.yaml`](films/gym-search/film.yaml) runs into the next without a click, and the last one holds. Each scene has one caption, where a page title would sit.

| Caption | On screen |
|---|---|
| Where should we open our fifth gym? | Northwall's four gyms, named from the table, and an empty fifth |
| A town must pass two tests | 40,000 people or more, and 25 miles with no climbing gym |
| An agent searched for climbing gyms near each town | The search page, rebuilt; the camera moves in and marks 31 mi |
| It read the nearest gym's page for its address | The gym's page, rebuilt, with its address marked |
| It read the town's page for its population | The town's page, rebuilt, with 61,200 marked |
| It put the three values in the town's row | Each marked value moves into Alder Falls' row |
| It filled one row per town, 120 rows in all | The real rows fill the table, slowly and then faster |
| The 120 rows become 120 dots, one per town | Each town placed by its people and its miles to the nearest climbing gym |
| First test: 10 towns have 40,000 or more people | A line at 40,000; the smaller towns fade in place |
| Second test: Bittern Ford is 8 miles from a gym | A line at 25 miles; Bittern Ford fades |
| 9 of the 120 towns pass both tests | The chart closes in on the 9, each with its name |
| Alder Falls is the strongest of the 9 towns | Alder Falls, 61,200 people and 31 miles, with Kestrel Bay and Marrow Hill below |

## How the inputs feed the film

- **The pages are rebuilt, not pasted.** One custom scene, [`story.js`](films/gym-search/scenes/story.js), redraws the three web pages in the theme's colors, so blue marks only what the agent found
- **The table and the chart read the agent's file.** [`data/towns.csv`](data/towns.csv) is the attached table, unchanged. `film.yaml` lists it, so the film reads its rows at build time
