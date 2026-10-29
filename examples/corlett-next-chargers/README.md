# Example: where Corlett puts its next 10 fast chargers

![The film](corlett-next-chargers.gif)

A one-page presentation that is only an animation: one continuous 72-second data film that plays as soon as the file opens, with no clicks, and holds on its last frame. A map carries the whole story. It starts on the US, zooms into Arizona's counties, closes in on Interstate 40, places 10 chargers, then pulls back out. Corlett Charging, its sites, and every figure are invented; the state, county, and highway shapes are real, and the film says once, in small type, that the figures are illustrative.

To view it, build it and open `dist/deck.html`:

```
node ../../skills/prezzy-builder/engine/cli.mjs build .
```

## The prompt

The user attached four small tables, all in [`inputs/`](inputs).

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

## The storyline

One page, `layout: film`. Every scene in [`film.yaml`](films/arizona-chargers/film.yaml) runs into the next without a click. Each scene has one caption, where a page title would sit.

| Time | Caption | On screen |
|---|---|---|
| 0 to 5 s | Where should Corlett put its next 10 fast chargers? | The US, every state plain |
| 5 to 12 s | Arizona has the most electric cars per fast charger | States shaded in four steps; Arizona, 68, in blue; a legend names each step |
| 12 to 20 s | 6 of Arizona's 15 counties are far from a fast charger | The other states fade, the camera zooms into Arizona, and its counties appear; 6 turn red |
| 20 to 26 s | 4 of those 6 counties sit on Interstate 40 | The highway appears; the 2 counties off it fade to pale red |
| 26 to 33 s | Its longest gap between fast chargers is 154 miles | The southern counties fade and the camera closes in on the highway; the 3 chargers today, and the 154-mile gap in red |
| 33 to 38 s | 24 sites along the highway could take a charger | The possible sites appear as open circles |
| 38 to 51 s | Each new charger splits the widest gap left | Ten times: the widest gap turns red, a blue charger lands in it, the red fades. The unused sites then fade |
| 51 to 56 s | Now no gap between chargers is over 36 miles | The widest gap left, 36 miles, in red |
| 56 to 64 s | Most drivers in the 4 counties will be within 30 miles | The 4 counties lose their red as a counter runs from 34% to 81% |
| 64 to 72 s | Work on the 10 chargers starts in March 2027 | The camera pulls back to Arizona, which turns blue, then out to the US |

## How the inputs became the film

- **The state and county shading is set in `film.yaml`.** The agent binned `states.csv` into four steps and listed each state's color under the map's `highlight`; the far counties come from `counties.csv`, by county id
- **The highway and sites are one small map file.** The agent turned `i40-route.csv` and `i40-sites.csv` into [`i40.geojson`](films/arizona-chargers/i40.geojson): the highway as a line, each charger and site as a point, and each step's widest gap as a short line, worked out from the sites' mile markers and order
- **All the maps share one projection.** Every map layer has the same `area` and `fit: us-states`, so states, counties, and the highway line up, and the camera moves between them as one zoom. The two camera targets, Arizona and the five counties Interstate 40 crosses, were measured from that projection
- **No custom code.** Every scene uses the built-in items: `map`, `text`, `rect`, `line`, and `counter`

## What changed after the first build

This example was not one-shot. The engine had no way to keep separate maps aligned, so this build added three things to the `map` item, documented in [`films.md`](../../skills/prezzy-builder/references/films.md): `fit`, to share one projection; lines and points in a custom map file; and borders, lines, and dots that keep their size on screen as the camera zooms. Fixes after the first look at the frames:

- The highway first drew in the wrong place: a custom map file defaulted to a world projection. A map now takes its default projection from `fit`
- The country sat left of center at the open and close, leaving the right third empty. A camera move at `at: 0` with `dur: 0` now sets the opening frame, and the film opens and closes with the US centered
- Possible sites and chargers today were both dark dots. Sites became open circles
- The two gap labels sat across county borders, and the state legend faded in while the map was still moving beside it. Both moved
- At the state view the 13 chargers crowded until two touched, so the result now stays on the highway view and the film zooms out only at the close
