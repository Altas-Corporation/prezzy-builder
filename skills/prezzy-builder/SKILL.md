---
name: prezzy-builder
description: Build a polished presentation as one offline HTML file from YAML configs, with optional click-stepped data films. Use when someone wants an HTML deck or slides, a deck rebuilt from a PowerPoint file, an existing video stepped scene by scene in a deck, or an animated data film for a presentation.
---

# prezzy-builder

Builds a presentation from human-readable YAML into one HTML file that opens by double-click, offline. Each click moves one page; on a film page, each click plays one scene. The same configs always build the same file.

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

A deck is a hierarchy. The goal sits at the top, each page's takeaway supports the goal, and each page's content proves its takeaway. Keep every line at its level and tied to the one above it. Be direct and confident, never salesy.

**Story**

- Every page title is the page's takeaway, a full claim
- Read in order, the titles tell the whole argument, and each one moves it toward the goal
- A page's content proves its title and nothing else. Detail never outranks the point it supports
- Every page earns its place. Cut a page the argument doesn't need
- Each fact appears once in the deck. Cut or rebuild a page that restates an earlier one
- End on what the audience decides, controls, or does next, never a recap
- Every number has a source, and the numbers reconcile across pages

**Copy**

- Every word states something concrete and true. Cut taglines, slogans, wordplay, and clever framing
- Titles carry the number or name that proves them: "Sales up 38% since January," not "Sales are up"
- One fact per line, in one plain clause. A line listing three features is three lines, or two cuts
- A big number is a measured result the audience cares about, never a count of features such as "1 file, 3 starts"
- Name things in the audience's terms, not the tool's: "a late change," not "a rebuild"; "the sales review," not "sales-review.html"
- No superlatives and no promises the deck can't prove
- Sample content, such as a mock screen or an example slide inside a film, meets the same bar and fits the story
- No abbreviations the audience must decode
- Once the user approves a line, never reword it without asking

**Look**

- Text uses the theme's roles only. Each role has one job: titles summarize, headings label a group, body explains, labels name, footnotes cite
- Everything sits on the grid. Free positions are for imports and for requests no layout can meet
- Charts show one point: highlight the value the title is about and mute the rest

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
| `references/config.md` | Writing any YAML: deck, theme, page, film |
| `references/layouts.md` | Choosing a page layout |
| `references/transitions.md` | Choosing how pages arrive |
| `references/films.md` | Writing a film |
| `references/review.md` | Checking a build |
