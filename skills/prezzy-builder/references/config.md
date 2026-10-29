# Config files

A deck is a folder of YAML files. The build turns them into one HTML file.

```
my-deck/
  deck.yaml          story, page order, deck settings
  theme.yaml         stage, fonts, colors, text roles, grid
  pages/01-cover.yaml
  data/*.csv         chart data
  films/<name>/film.yaml   one folder per film (films.md)
  media/*.mp4        existing videos
  assets/            images, logos, fonts
  dist/deck.html     built output, never edited by hand
```

## deck.yaml

```yaml
title: Q3 warehouse review
goal: Win approval for the second warehouse      # one sentence
audience: >                                       # who they are, what they know, what is new to them
  The board, presented live in 40 minutes. They know the business and last
  year's plan; the demand data and the site options are new to them
narrative: >                                       # one paragraph, the argument end to end
  Demand outgrew the first warehouse in May...
storyline:                                         # page order; one takeaway each
  - page: 01-cover
    takeaway: We need a second warehouse by spring
  - page: 02-demand
    takeaway: Orders doubled while capacity stayed flat
  - page: 03-old-plan
    takeaway: ...
    hidden: true                                   # kept in config, left out of the build
settings:
  transitions: auto        # auto: each page's `transition` applies. none: every page cuts
  pageNumbers: true        # default true; hidden pages are never counted
```

## theme.yaml

Each deck owns its theme. `prezzy new` copies the default; editing the copy restyles every page and film in that deck and no other.

```yaml
stage: { width: 1920, height: 1080 }
fonts:                     # at most 2 families; files keyed by weight, 400i and 700i for italics
  sans: { family: Inter, files: { 400: assets/fonts/Inter-400.woff2, 600: assets/fonts/Inter-600.woff2 } }
colors:                    # pages refer to these names, never to hex values
  bg: '#FFFFFF'
  ink: '#0F1E33'
  muted: '#5F6B7A'
  accent: '#0A5CB8'
  line: '#DCE1E8'
text:                      # the only sizes allowed; each role has one job
  title:    { font: sans, size: 64, weight: 600, lineHeight: 1.15, color: ink,    maxLines: 2 }
  eyebrow:  { font: sans, size: 24, weight: 600, lineHeight: 1.2,  color: accent, maxLines: 1, upper: true }
  heading:  { font: sans, size: 36, weight: 600, lineHeight: 1.2,  color: ink,    maxLines: 2 }
  body:     { font: sans, size: 32, weight: 400, lineHeight: 1.4,  color: ink }
  label:    { font: sans, size: 24, weight: 400, lineHeight: 1.3,  color: muted }
  number:   { font: sans, size: 120, weight: 600, lineHeight: 1,   color: accent, maxLines: 1 }
  footnote: { font: sans, size: 18, weight: 400, lineHeight: 1.3,  color: muted }
grid:                      # 12 x 8 cells of 118 x 90 px on a 1920 x 1080 stage
  columns: 12
  rows: 8
  margin: { x: 120, y: 96 }
  gutter: 24
footer:
  logo: assets/logo.svg    # optional
  pageNumber: { role: footnote }
```

## pages/NN-name.yaml

A page picks a layout and fills its slots. Slot names come from the layout (`layouts.md`).

```yaml
layout: chart-takeaway
eyebrow: Demand
title: Orders doubled while capacity stayed flat
chart: { type: bar, data: data/orders.csv, x: month, y: orders, highlight: May, format: ',' }
takeaway: May was the first month we turned orders away
footnote: Source: order system, Jan to Sep
transition: { zoom: in, at: chart }
```

### Slot values

| Value | Example | Renders as |
|---|---|---|
| Text | `title: Orders doubled` | The slot's text role. `**bold**` is the only inline markup |
| Bullets | `body: [First point, Second point]` | Body text, one bullet per item |
| Chart | `chart: { type: bar \| line \| dots \| stack, data, x, y, highlight, tone, format, title, ref }`, in any slot that takes content, such as `left:` and `right:` in `two-column` | SVG built once with d3 at build time. `tone: loss` draws the highlight in the theme's `loss` color and the rest in `lossTint`, for refusals, shortfalls, and risks. `title` names what is measured and its unit, top left. `ref: { value, label }` draws a dashed line, such as a capacity or a target, on a line chart. `band: { from, to, label }` shades a stretch of a line chart's x axis, such as hours sold out. `table: { column: Row name }` adds rows of supporting values under a bar chart, one per bar |
| Image | `image: { src: assets/site.png, fit: cover \| contain }` | The image, clipped to the slot |
| Film | `film: { src: films/missed-call }` | A film built from config, rendered to MP4 at the slot's exact size |
| Video | `film: { src: media/demo.mp4, holds: [6.75, 13.6] }` | An existing video, stepped by click |

A film or video fills its slot. Use the `film` layout when the whole page is the film; its one slot is also named `film`.

### Extra elements

Anything the layout lacks goes in `elements`. Place each one on the grid with `area: [col, row, cols, rows]` (1-based), or with pixels plus a reason. Quote any text that contains a comma; an unquoted one becomes an unknown field and fails `check`.

```yaml
elements:
  - { id: note, text: Peak week, role: label, area: [9, 3, 3, 1] }
  - { id: arrow, shape: line, from: [1210, 400], to: [1300, 400], color: accent, stroke: 4, override: points at the May bar }
```

| Shape | Fields |
|---|---|
| `rect` | `fill`, `stroke`, `radius`, `opacity` |
| `line` | `from`, `to`, `color`, `stroke` |
| `ellipse` | `fill`, `stroke` |
| `text` (default when `text` is set) | `text`, `role`, `align: left \| center \| right`, `valign: top \| middle \| bottom` |
| `image` | `src`, `fit` |
| `path` | `d` (SVG path in stage px), `fill`, `stroke` |

Imported text can carry mixed formatting that one role can't express. It uses `paragraphs` in place of `text`, and always carries `override: imported`:

```yaml
- id: s04-12
  x: 120
  y: 300
  w: 820
  h: 240
  inset: [10, 5, 10, 5]          # left, top, right, bottom, px
  valign: top
  paragraphs:
    - align: left
      bullet: '•'                # optional
      bulletFont: Arial          # optional, with bulletSize in px: the bullet's own font and size
      bulletImage: { src: assets/check.png, size: 24 }    # optional picture bullet, height in px
      indent: 0                  # px, left edge of the text
      firstLine: -24             # px, optional; negative hangs the bullet left of the text
      spaceBefore: 0             # px
      lineHeight: 1.2
      runs: [{ text: Revenue, size: 32, font: Poppins, weight: 600, italic: false, color: '#0F1E33' }]   # optional per run: underline: true, baseline: super | sub
  lines: [[Revenue grew 40% in the, first half]]     # optional: per paragraph, its lines as rendered by PowerPoint; [] is an empty line
  override: imported
```

Imported shapes can also carry:

- `fill` as a CSS gradient string (`linear-gradient(...)`)
- `stroke: { color, width, dash }` on `rect`, `ellipse`, and `path`, and `dash` on `line`: dash and gap lengths in px
- `film: { src, holds }` with `x, y, w, h`: an embedded video at that box
- `crop: [left, top, right, bottom]` on `image`: the fractions of the source cut away, so the remaining region fills the box

Pixel fields are `x, y, w, h` or `from, to`, plus `rotate` (degrees) and `flip: h | v`.

### Overrides

Two rules fail the build unless the element carries `override: <reason>`:

- **Text must use a theme role.** A `size`, `font`, or `weight` off the role needs an override.
- **Elements must sit on the grid.** Pixel positions need an override. Pages imported from a PPTX carry `override: imported` and use `layout: free`. Imported elements are also exempt from the 2-family limit.

### Transitions

`transition` sets how the page arrives on a forward click. Going back always cuts.

| Value | What moves |
|---|---|
| `cut` (default) | Nothing |
| `fade` | The new page cross-fades over the old |
| `{ zoom: in \| out, at: <element id> \| [x, y] }` | A slight scale toward or away from a point, with a cross-fade |
| `{ carry: [<old id>, <new id>] }` | One element on the old page moves and reshapes into one on the new page; everything else cross-fades |

Rules for every transition:

- **One clock, one ease.** Every change starts and ends together on a sine ease.
- **Shared elements stay still.** An element with the same id, box, and style on both pages never moves or blinks.

## films/<name>/film.yaml

See `films.md`.
