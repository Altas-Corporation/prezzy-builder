# prezzy-builder

An agent skill that turns a plain-language request into a polished presentation: one HTML file that opens by double-click, works offline, and moves one click at a time. Every page is a short, readable settings file, so a change is one line and a rebuild.

![How prezzy-builder works, an animation made with prezzy-builder](examples/how-it-works/how-it-works.gif)

This animation was made with prezzy-builder from one prompt. [See the prompt and how it became the deck](examples/how-it-works).

## What it starts from

- **A PowerPoint file:** it rebuilds every slide to match the original, then can tidy pages onto a grid
- **A video:** it plays the video one scene per click, or rebuilds it as an animation you can edit
- **A topic and some notes:** it agrees the goal, the argument, and one takeaway per page with you before building anything

## Install

| Agent | Steps |
|---|---|
| Claude Code | `claude plugin marketplace add Altas-Corporation/prezzy-builder`, then `claude plugin install prezzy-builder@prezzy-builder` |
| pi | `pi install git:github.com/Altas-Corporation/prezzy-builder` |
| Codex | Clone the repo, then link `skills/prezzy-builder` into `~/.agents/skills/` |

## Dependencies

You will need up to three other programs. Your agent will install everything required the first time it runs (nothing for you to do).

- **Node 20 or later:** runs the build
- **ffmpeg:** turns animations and videos into the video inside the presentation
- **LibreOffice and poppler:** only for PowerPoint imports, to match PowerPoint's line breaks

The finished presentation needs none of these. It opens in any modern browser, with no internet.

<details>
<summary>What the skill installs, and what each part does</summary>

The skill runs `npm ci` and `npx playwright install chromium` in its `engine` folder. All versions are pinned, so every machine builds the same file.

| Package | Version | What it does | License |
|---|---|---|---|
| `playwright` and Chromium | 1.64.1 | A browser with no window: measures text, records animations, and saves the PDF copy | Apache-2.0 |
| `d3` | 7.9.0 | Lays out charts and maps once, at build time | ISC |
| `yaml` | 2.9.1 | Reads the settings files | ISC |
| `@fontsource/inter` | 5.3.0 | The default font, embedded in each presentation | OFL-1.1 |
| `us-atlas` | 3.0.1 | US state and county shapes for maps | ISC |
| `world-atlas` | 2.0.2 | Country shapes for maps | ISC |
| `topojson-client` | 3.1.0 | Converts the map shapes for `d3` | ISC |

The tests regenerate their sample PowerPoint file with Python and `python-pptx`. Using the skill never needs Python.

</details>

## Use

Ask your agent for a presentation, for example "Turn `board-q3.pptx` into an HTML deck" or "Build a 10-page deck on our warehouse plan from these notes". The agent asks what it needs, then builds `dist/deck.html`.

To present, open `dist/deck.html`:

- Click, or press the right arrow, to move on; the left arrow goes back
- Press F for full screen
- Move the mouse to show a bar with every page; click a page to jump to it
- On a page with a film, the same movement shows video controls above that bar: play or pause, and click or drag the track to jump through the film

## Examples

- [How prezzy-builder works](examples/how-it-works): the five-page explainer whose animation leads this page, built in one shot from one prompt
- [Fernhill Bikes](examples/fernhill-bikes): a board deck asking a fictional bike rental company's board to approve a second depot, using every transition type, six layouts, and an animation, built in one shot from one prompt with one later edit
- [Northwall's next gym](examples/northwall-next-gym): a one-minute film that rebuilds the web pages a research agent read, then turns its table into a shortlist of towns, built in one shot from one prompt
- [Corlett's next 10 fast chargers](examples/corlett-next-chargers): a 72-second film with no slides, where one map zooms from the US into Arizona's counties and onto a highway to place 10 chargers, then pulls back out

## License

MIT. See [`LICENSE`](LICENSE).
