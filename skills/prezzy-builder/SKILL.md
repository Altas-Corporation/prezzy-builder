---
name: prezzy-builder
description: Build a polished presentation as one offline HTML file from YAML configs, with optional click-stepped data films. Use when someone wants an HTML deck or slides, a deck rebuilt from a PowerPoint file, an existing video stepped scene by scene in a deck, or an animated data film for a presentation.
---

# prezzy-builder

Builds a presentation from human-readable YAML into one HTML file that opens by double-click, offline. Each click moves one page. A film page plays its first scene as it arrives, and each further click plays the next scene. On a film page, moving the mouse also shows video controls above the page bar: play runs to the next scene stop, and the track seeks anywhere. The same configs always build the same file.

## Setup, once per machine

`<skill>` below is the folder holding this SKILL.md, and `prezzy` means `node <skill>/engine/cli.mjs`.

Install anything missing yourself; the user should not have to.

1. Check `node -v` is 20 or later
2. `npm ci --prefix <skill>/engine`
3. `npx --prefix <skill>/engine playwright install chromium`
4. Check `ffmpeg -version`. Films and videos need it
5. PPTX imports also need LibreOffice (`soffice`) and poppler (`pdftotext`) to match PowerPoint's line breaks

## Pick the path

Ask which applies if the request doesn't say. Then read that path's reference.

| The user has | Path | Read |
|---|---|---|
| A PowerPoint file | Import it, match it exactly, then tidy | `references/from-pptx.md` |
| A video for the deck | Step it by click, or rebuild it as a film | `references/from-video.md` |
| A topic, notes, or data | Goal, narrative, storyline, then pages | `references/net-new.md` |

Start a new deck folder with `prezzy new <folder>`, then fill `deck.yaml`; `check` fails until the storyline lists at least one page. The paths combine: an imported deck can gain new pages and films.

## Rules that apply to every deck

**Story** (`references/storyline.md` teaches each rule; read it before writing any title)

- Know the audience, everyone the deck must work for: what they already know, what is new to them, and what they must decide. Never repeat what they know without a purpose, such as framing an unfamiliar topic. Write in their terms, never in the argument's labels ("the question for the board")
- Lead with the answer: one governing thought in `goal`, stated early, then proved
- Open with situation, complication, and question, then answer it
- Each title is the page's conclusion in one sentence, with the number that proves it. Read alone, in order, the titles make the whole argument
- Points at one level are the same kind of thing, with no overlaps and no gaps
- Everything on a page proves its title, and a reader gets the point in a two-second scan (`references/exhibits.md`). Ask "so what?" of every line, and cut what has no answer
- Choose how much each page holds from how the deck is used: a backdrop to a talk, a decision presented live, or a report sent to read (`references/exhibits.md`)
- Say each thing once, and close on the decision or next steps, never a recap
- Every number has a source, and the numbers reconcile across pages

**Copy**

- Every word states something concrete and true. Cut taglines, slogans, wordplay, and clever framing. Be direct, never salesy
- One fact per line, in one plain clause. A line listing three features is three lines, or two cuts
- A big number is a measured result the audience cares about, never a count of features such as "1 file, 3 starts". Numbers side by side count the same thing in the same unit
- Name things in the audience's terms, not the tool's: "a late change," not "a rebuild"; "the sales review," not "sales-review.html"
- No superlatives and no promises the deck can't prove
- Sample content, such as a mock screen or an example slide inside a film, meets the same bar and fits the story
- No abbreviations the audience must decode
- Once the user approves a line, never reword it without asking

**Look**

- Nothing overlaps, touches, or is cut off, on any page or in any film frame. Keep at least one grid gutter between any two elements
- Space shows grouping. Related things sit close; separate groups get clearly more space between them than inside them
- A supporting element sits clear of what it supports and lines up with it: a takeaway beside a chart is centered on the chart, a label sits under its bar
- Balance the page. Content fills the body area; empty space is deliberate, such as margins or the room around a key number, never a blank quadrant beside a crowded one
- Text uses the theme's roles only. Each role has one job: titles summarize, headings label a group, body explains, labels name, footnotes cite
- Everything sits on the grid. Free positions are for imports and for requests no layout can meet
- Charts show one point: highlight the value the title is about and mute the rest
- Color carries meaning. The accent marks the point; `loss` and `lossTint` mark a shortfall, loss, or risk, such as refused orders. Never use either for decoration. Colors the user names set the theme's brand colors; keep the loss colors for shortfalls unless the user rules them out by name, and say where you used them

**Motion**

- Each click moves one page, with no builds inside a page
- Transitions are simple and few (`references/transitions.md`)

## Build and review

1. `prezzy check <deck>` validates the configs in seconds. Fix every error it names
2. `prezzy build <deck>` writes `dist/deck.html`. Add `--pdf` for a PDF copy
3. `prezzy shots <deck>` saves images of every page and every transition. Read them before telling the user it's done (`references/review.md`)

Show the user a build early and often. Their click-through is the real test.

## References

| Read | When |
|---|---|
| `references/storyline.md` | Writing the goal, the storyline, or any title |
| `references/exhibits.md` | Designing any page with a chart, a number, or a comparison |
| `references/config.md` | Writing any YAML: deck, theme, page, film |
| `references/layouts.md` | Choosing a page layout |
| `references/transitions.md` | Choosing how pages arrive |
| `references/films.md` | Writing a film |
| `references/review.md` | Checking a build |
