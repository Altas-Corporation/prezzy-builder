# Example: where Northwall opens its next gym

![The animation from page 2](northwall-next-gym.gif)

A 2-page presentation for an invented company, Northwall Climbing, built around a 39-second animation. The animation shows how a research agent chose towns for a new gym: it rebuilds the web pages the agent read, then turns the agent's table into one dot per town. Every company, town, page, and figure is invented.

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

1. **Story first.** The prompt gave the audience, the six story beats, and the answer, so the agent wrote them into [`deck.yaml`](deck.yaml) as the goal, narrative, and one takeaway per page.
2. **The pages are rebuilt, not pasted.** The skill never puts a screenshot in an animation. The agent redrew the search page, the gym page, and the town page in the deck's own fonts and colors, inside one custom scene, [`story.js`](films/story/scenes/story.js). The camera zooms into each value the agent found and marks it in blue.
3. **The data takes over.** The three values fly into the first row of a table. The table fills with the real rows from `towns.csv`, and then the 120 rows collapse into 120 dots. The 9 towns that qualify turn blue, and the animation ends on Alder Falls.
4. **Captions carry the story.** [`film.yaml`](films/story/film.yaml) lists the 8 scenes and their captions, one plain line each, in one position. All scenes play straight through on one click.
5. **The cover gives the answer first.** The title states the result, and the same 120 dots preview it. The dots are one small image, [`towns-grid.svg`](assets/towns-grid.svg).

## One round of feedback

After the first build, the user reviewed images of the animation and asked for:

- Larger captions, readable from the back of a room
- A stronger blue mark on each value the agent found
- Less zoom on the gym page, so it still reads as a website
- No empty half-frames, especially where the values move into the table
- Whole miles everywhere, to match the search page
- Dots and the final numbers that use the full width
- A cover that previews the answer
- A cut into the animation, because a fade showed the cover through it

The agent made each change in the same files and rebuilt.
