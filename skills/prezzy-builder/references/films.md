# Films

A film is a silent data animation built from `films/<name>/film.yaml`. The build lays everything out once, draws each frame as a pure function of time, and encodes an MP4 at the exact size of its page slot. Its first scene plays as the page arrives, and each further click plays the next scene. Every scene holds on its last frame.

## Before writing YAML

Write the storyboard and get it approved. One line per scene:

> Scene 2: the 148 late orders turn the accent color and the counter stops at 148, so the viewer sees how many orders missed their day.

- **Every scene answers "why am I seeing this?"** Cut any scene that doesn't move the page's takeaway
- **One idea per scene.** The main point gets the most time
- **Mute what a filter removes; don't delete it.** When a step rules items out, fade them to a faint tint and keep them in place, so the survivors read against the whole. The survivors take the accent
- **Dots sit at their data when the data is the point.** When a scene tests or compares items, place each dot by its values and draw each test as a line (`exhibits.md`)
- **Literal visuals.** Dots are orders, bars are weeks. No icons, cartoons, or decoration
- **A full-page film captions every scene.** The `film` layout has no page title, so each scene carries one caption stating its one fact. Put it where a page's title sits, in the `title` role, and keep it still with `fixed: true` while the camera moves. Give each caption an `out` half a second before its scene ends, so the next one never fades in over it. The scene's subject fills the area below it. Under a page title, the title does that job
- **Captions state one fact the audience needs.** "Orders ship two days faster from the new site," not "A new era of speed for our customers." Never list features in a caption
- **Mock content tells the same story.** A mock slide, chat, or screen inside a film carries real claims that connect to the film's point, not filler such as "Sales are up"
- **Rebuild product screens natively.** Never paste a screenshot into a film; recreate it in the theme with a `module` scene
- **Hold key numbers 2 s or more.** A viewer must read every number before it moves
- **Use the full frame.** Size the subject to the frame at every hold. A narrow subject, such as a chat window, sits beside what it produces or the camera moves in on it; it is never a strip in a wide, empty frame
- **Keep every frame clean, including mid-motion.** Nothing overlaps or is cut off, including a box's border: a zoom frames whole objects. Text that scrolls or slides fades out at the edge of its area instead of being sliced. Captions and footnotes keep a clear zone that the camera never moves content into

## film.yaml

```yaml
seed: 7                      # fixes every random choice
fps: 60
background: bg               # theme color name; match the page so the frame's edge disappears
scenes:
  - id: orders
    duration: 3.8            # seconds
    items:
      - { type: text, role: title, text: We shipped 400 orders this week, at: [80, 60], in: 0 }
      - { type: dots, n: 400, total: 400, area: [80, 180, 1000, 420], color: muted, in: 0, dur: 1.5 }
  - id: late
    duration: 4.2
    camera: [{ at: 0.5, to: [800, 400, 1.15], dur: 1.5 }]
    items:
      - { type: dots, start: 252, n: 148, total: 400, area: [80, 180, 1000, 420], color: accent, in: 0.5 }
      - { type: counter, from: 0, to: 148, format: ',', role: number, at: [1200, 260], in: 0.8, dur: 1.2 }
```

Coordinates are pixels inside the film's frame, from its top-left corner. The frame is the size of the film's slot: 1680 x 546 in `title-film`, 1920 x 1080 in `film`. Colors are theme names. Quote any text that contains a comma; the build fails on an unquoted one.

### Timing

- **Scenes play back to back.** Item times count from the start of their scene
- **Holds are automatic.** The film pauses at the end of every scene except the last. `hold: false` lets a scene run into the next without a click. For a film that plays straight through, set it on every scene but the last. On the first page, such a film plays as the file opens and holds on its last frame, with no clicks
- **Items fade.** An item fades in over 0.5 s at `in`, and out at `out`. Without `out`, it stays until the scene ends, then fades as the next scene starts
- **Items at `in: 0` are on screen when the page arrives; use them so a film page never lands empty.** This applies to the first scene, and `in` defaults to 0. An item's own motion (`dur`) still runs from 0
- **`keep: true`** keeps an item on screen, unchanged, until its own `out` or the end of the film
- **`dur`** is the length of an item's own motion: dots filling, a counter running, a line drawing (default 0.5 s)
- **The camera** eases to `[centerX, centerY, scale]` and stays there. A later scene must zoom back out itself

### Item types

| Type | Fields |
|---|---|
| `text` | `text`, `role`, `at`, `align`, `color`, `width` (wraps inside it) |
| `counter` | `from`, `to`, `format` (d3 format, such as `','` or `'.0%'`), `role`, `at`, `align`, `color` |
| `dots` | `n`, `total`, `start`, `area`, `color`, `r`. Dots fill a grid sized for `total`; a second item with `start` recolors a run |
| `bar` | `values` (`null` leaves a slot empty, so two items can share one evenly spaced axis), `labels`, `area`, `color`, `highlight` (indexes or labels), `highlightColor`, `max`, `format` (adds value labels) |
| `line-chart` | `values`, `labels`, `area`, `color`, `stroke`, `min`, `max` |
| `rect` | `area`, `fill`, `stroke` (border color), `strokeWidth` (default 2), `radius`, `opacity`. With `stroke` and no `fill`, it draws a border only |
| `path` | `d` (SVG path data in film pixels), `fill`, `stroke`, `strokeWidth`, `opacity`. For angled blocks, roads, pins, and arrows |
| `line` | `from`, `to`, `color`, `stroke`. Draws itself over `dur` |
| `image` | `src` (relative to the film folder), `area`, `fit` |
| `map` | `geo` (`us-states`, `us-counties`, `world`, or a `.geojson` or TopoJSON file relative to the film folder), `area`, `projection` (d3 name; default `albersUsa` for `us-*`, `equalEarth` otherwise), `fill` (default `line`), `stroke` (border color, default `bg`), `strokeWidth` (default 0.75), `highlight` (`{ region name or id: color }`), `only` (names or ids to draw; the map zooms to them), `fit` (a geo whose whole extent sets the projection, such as `us-states`), `r` (dot radius, default 6). Lines in a custom file draw as strokes in their fill color; points draw as dots ringed in `stroke`. Borders, lines, and dots keep their size on screen as the camera zooms. Fades in over `dur` |

Every item also takes `id`, `in`, `out`, `dur`, `keep`, and `fixed: true`, which draws it outside the camera, for captions and footnotes.

A custom map shape file needs no extra install: point `geo` at it.

**Zooming between map levels.** Give every map layer the same `area` and the same `fit`, such as `fit: us-states`; they then share one projection, so states, counties, and a custom file of roads and sites line up exactly, and the camera moves between levels as one continuous zoom. Fade out the layers the next view doesn't need before the camera moves, so the zoom frames whole shapes and nothing slides under a caption. A label on the map is `fixed` text placed at the view it belongs to, shown only while the camera is still. A camera move with `at: 0` and `dur: 0` sets the opening frame.

## Bespoke scenes

When the item types can't express a scene, such as a replica of a product screen, point the scene at a module:

```yaml
  - { id: dashboard, duration: 6, module: scenes/dashboard.js }
```

The module exports `draw(ctx, t, api)`, and optionally `setup(api)`, which runs once before frame 0. `t` is seconds from the scene's start. `api` holds `width`, `height`, `duration`, `scene` (the scene id), `sceneIndex` (0-based), `filmTime` (seconds from the film's start for this frame), `scenes` (every scene's `{ id, start, end }` in film seconds), `data`, `seg`, `hold`, `ease`, `rng` (seeded), `colors`, `roles`, and `text(ctx, str, role, x, y, { align, color })`, which draws on whatever canvas context it is given, including an offscreen one.

A module fades in and out with its scene, except the first scene's, which is on screen from frame 0. Consecutive scenes on the same module file are one continuous drawing: no fade between them, so each click lands at full brightness. To draw a caption outside the camera from a module, wrap it in `ctx.save()`, `ctx.setTransform(1, 0, 0, 1, 0, 0)`, and `ctx.restore()`. Use `api.scene` or `api.filmTime` to tell those scenes apart, and read `api` inside `draw`, since `setup` runs once per scene.

A module cannot read files while it draws. List the data it needs at the top of `film.yaml`, such as `data: [../../data/orders.csv]` (paths from the film folder), and read it from `api.data` by file name: a CSV arrives as rows of strings, JSON parsed, anything else as text. Never paste data into the module.

`draw` must give the same frame for the same `t`. It must not read the clock (`Date.now`, `performance.now`), schedule (`requestAnimationFrame`, `setTimeout`), or use CSS or library animations. Compute layout in `setup`, and use `api.rng`, never `Math.random`.

## Review

- `prezzy film films/<name> --sheet` saves `.cache/films/<name>-sheet.png`, the middle and end of each scene. Read it after every change
- `--sheet` draws at the `title-film` size, 1680 x 546. For a full-page film, pass `--width 1920 --height 1080`
- `--sheet 1.2,4,8` picks the times; `--preview` writes a page with a scrub bar and scene buttons
- `prezzy build` renders the MP4 and caches it, so an unchanged film never renders twice
