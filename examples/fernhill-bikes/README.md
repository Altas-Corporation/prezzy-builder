# Example: Fernhill Bikes

A 7-page board deck for a fictional bike rental company, asking the board to approve a second depot. It follows the skill's storyline method: the cover states the answer, each title is a conclusion with its number, and the last page asks for the decision. It also uses every transition type, five of the eleven layouts, and one animation, so it is the reference to copy from. Every name and number in it is made up.

To view it, build it and open `dist/deck.html`:

```
node ../../skills/prezzy-builder/engine/cli.mjs build .
```

| File | What it holds |
|---|---|
| [`deck.yaml`](deck.yaml) | Goal, audience, narrative, and one takeaway per page |
| [`theme.yaml`](theme.yaml) | Colors, fonts, text sizes, and the grid |
| [`pages/`](pages) | One settings file per page |
| [`films/fleet/film.yaml`](films/fleet/film.yaml) | The animation on page 4, three scenes |
| [`data/`](data) | The numbers behind the charts on pages 2, 5, 6, and 7 |
