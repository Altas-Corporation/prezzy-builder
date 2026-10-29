# Review

Judge the rendered output, never the YAML. Most defects that matter (overlapping text, a wrap, a muddy transition) only show in the images.

## Commands

| Command | Writes | Look for |
|---|---|---|
| `prezzy check <deck>` | Errors only, in seconds | Fix every line it prints. It does not check text fit |
| `prezzy build <deck>` | `dist/deck.html` | Build errors name the file and field, such as `pages/02-orders.yaml: title: 3 lines, title allows 2` |
| `prezzy shots <deck>` | `dist/shots/`: one PNG per page (`NN.png`), `pages.png`, `transitions.png` | Read `pages.png` and `transitions.png` after every build. `pages.png` is an overview only: to compare with a reference, read each `NN.png` at full size beside its reference page. Film pages show their first hold |
| `prezzy film films/<name> --sheet` | `.cache/films/<name>-sheet.png`, each scene | Read it after every film change |
| `prezzy build <deck> --pdf` | `dist/deck.pdf` | A copy to send after the meeting |

## Checklist for `pages.png`

- **Alignment.** Edges that should line up do, across columns and across pages
- **Hierarchy.** The title reads first, then headings, then body. Nothing competes with the title
- **One idea.** The page proves its title and nothing else
- **No collisions.** Nothing overlaps, touches, or is cut off. Every pair of elements has at least a gutter between them
- **Empty space.** Space shows grouping: tight inside a group, wider between groups. A supporting element sits clear of what it supports and centered on it. No corner is left empty by accident. If a layout leaves a band empty because the content is short, the layout is wrong for that content: pick another layout, or merge the page into its neighbor
- **Copy.** Plain words, no abbreviations, numbers with sources, US spelling
- **Parallel lines.** Every list on the page measures the same thing in the same grammar
- **The two-second test.** Scan the page for two seconds. If its point, the meaning of each number, or how the numbers relate isn't clear, redesign it with `exhibits.md`; don't add words
- **The cut test.** Ask "so what?" of every line, and check that it proves the page's title. Cut any line with no answer, any fact an earlier page already made, and any line that sounds like a slogan or a sales pitch. Apply the same test to every caption and every line of sample content in a film

## Checklist for `transitions.png`

Each row shows one page arriving, in four frames.

- **No double text.** Old and new text never sit on top of each other
- **Still elements.** The header bar and anything shared stay put in every frame
- **One move.** Only one element travels. Everything else fades

## Then the user clicks through

Send the user `dist/deck.html` early and after each round, labeled with what changed. Their click-through is the test that counts. Keep the automated checks to the build itself.
