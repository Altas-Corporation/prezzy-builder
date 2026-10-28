# prezzy-builder

![An animation made with prezzy-builder, showing how prezzy-builder works](examples/how-it-works/how-it-works.gif)

An agent skill that builds a presentation as one HTML file, from YAML configs you can read and edit. Films (code-built data animations) and existing videos play inside it, one scene per click. The file opens by double-click and needs no internet.

It works three ways:

- **From a PowerPoint file:** imports every slide to match the original, then tidies pages onto a grid
- **From a video:** steps it scene by scene, or rebuilds it as an editable film
- **From scratch:** settles the goal, narrative, and storyline with you before building pages

## Install

| Agent | Steps |
|---|---|
| Claude Code | `claude plugin marketplace add Altas-Corporation/prezzy-builder`, then `claude plugin install prezzy-builder@prezzy-builder` |
| pi | `pi install git:github.com/Altas-Corporation/prezzy-builder` |
| Codex | Clone the repo, then link `skills/prezzy-builder` into `~/.agents/skills/` |

The skill sets up its engine on first use. It needs Node 20 or later and ffmpeg. PowerPoint imports also need LibreOffice.

## Use

Ask your agent for a deck, for example: "Turn `board-q3.pptx` into an HTML deck" or "Build a 10-page deck on our warehouse plan from these notes". The agent asks what it needs to know, then builds `dist/deck.html`.

To present, open `dist/deck.html`. Click or press the right arrow to move on; press F for full screen. Moving the mouse shows a bar with the page number and buttons.

## Examples

| Example | What it shows |
|---|---|
| [How it works](examples/how-it-works) | The animation above: a 5-page deck built from scratch, with the full prompts that produced it |
| [Fernhill Bikes](skills/prezzy-builder/example) | A board deck for a fictional company, using every layout, transition, and film type once. Agents copy from it |

## License

MIT
