# Layouts

Every layout sits on the theme grid: 12 columns by 8 rows. Areas are `[col, row, cols, rows]`, 1-based.

## The header

Most layouts share one header in rows 1 to 2. It holds three elements with fixed ids, so they stay still across pages:

| Id | What it is |
|---|---|
| `bar` | A short vertical accent bar at the left margin, beside the eyebrow |
| `eyebrow` | The section name, `eyebrow` role |
| `title` | The page's takeaway, `title` role, under the eyebrow |

Body content starts at row 3. Row 8 holds the footnote and the page number, which appears only on layouts with a header.

Slot text uses these roles: `title` and `eyebrow` as named, `heading` for box headings, `number` and `label` in `big-number`, and `body` for everything else, including `subtitle` and `takeaway`.

## Layouts and their slots

| Layout | Slots (area) | Use for |
|---|---|---|
| `cover` | `eyebrow`, `title` [1,3,10,2], `subtitle` [1,5,8,1], `rule` (accent line under the title) | First page |
| `section` | `eyebrow`, `title` [1,4,10,2] | Chapter breaks |
| `title-body` | header, `body` [1,3,12,5], `footnote` | One argument in text |
| `two-column` | header, `left` [1,3,6,5], `right` [7,3,6,5], `footnote` | Comparisons |
| `chart-takeaway` | header, `chart` [1,3,8,5], `takeaway` [9,3,4,5], `footnote`. The takeaway sits half a column clear of the chart, centered on it | One chart, one point |
| `big-number` | header, `numbers` (2 to 4 of `{ number, label }`, spread evenly over rows 3 to 6), `footnote` | Headline figures |
| `framework` | header, `boxes` (2 to 4 of `{ heading, body, id }`, equal columns over rows 3 to 7), `footnote` | Pillars, steps, options |
| `image` | header, `image` [1,3,12,5], `footnote` | A screenshot or photo |
| `title-film` | header, `film` [1,3,12,5] (1680 x 546 px), `footnote` | A film or video under a title |
| `film` | `film` (the whole page) | A film that owns the whole page |
| `free` | none: `elements` only | Imported PPTX pages, and pages no layout fits |

For a header over your own drawing, use `title-body` with no `body` and place the drawing in `elements`.

Every layout also accepts `elements` (see `config.md`).
