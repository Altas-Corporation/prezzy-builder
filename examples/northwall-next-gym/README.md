# Example: where Northwall opens its next gym

![The animation from page 2](northwall-next-gym.gif)

A 2-page presentation for an invented company, Northwall Climbing, built around a 40-second animation. The animation shows how a research agent chose towns for a new gym: it rebuilds the web pages the agent read, then turns the agent's table into one dot per town, placed by distance and population. Every company, town, page, and figure is invented.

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

## How the inputs became the animation

A fresh agent built this deck from the prompt, the attachments, and the skill alone, without seeing any earlier version.

1. **Story first.** Following the skill's storyline method, the agent wrote the answer into [`deck.yaml`](deck.yaml) before any page: Alder Falls, with 61,200 people and the nearest gym 31 miles away. The cover states that answer, and the film proves it.
2. **The pages are rebuilt, not pasted.** The skill never puts a screenshot in an animation. The agent redrew the search page, the gym's site, and the town page in one custom scene, [`film.js`](films/shortlist/scenes/film.js), in neutral tones so that blue marks only what the agent found. The camera zooms into each finding, and each one drops into the first row of a table at the foot of the frame.
3. **The data takes over.** The table fills with the real rows from `towns.csv`. The rows then become a scatter of distance against population, with lines at 25 miles and 40,000 people. The 9 towns past both lines turn blue, and the animation ends on Alder Falls, Kestrel Bay, and Marrow Hill.
4. **One caption per step.** [`film.yaml`](films/shortlist/film.yaml) lists the 7 scenes. Each caption states one fact, and all scenes play straight through on one click.
5. **The cover previews the evidence.** A small copy of the scatter, [`cover-scatter.svg`](assets/cover-scatter.svg), sits beside the title.

## One round of feedback

After the first build, the user reviewed images of the animation and asked for:

- Zooms framed so no word is cut at the edge
- Whole miles everywhere, to match the search page
- A cover that previews the evidence for its title
- A calmer change from the table to the scatter
- A moment on the gym's homepage before the zoom, so it reads as a real site

The agent made each change in the same files and rebuilt.
