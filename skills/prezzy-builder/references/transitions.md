# Transitions

Pick a transition for each page, and keep them simple. Most pages should cut. Motion earns its place only when it shows a real relationship between two pages.

## Which one to use

| Use | When | Example |
|---|---|---|
| `cut` | Nothing on the two pages connects. The default | Two pages in the same section with the same header |
| `carry` | One element on the old page can become one on the new page | A cover's accent line becomes the header bar of page 2 |
| `zoom` | The new page is a detail of the old one, or the reverse | A framework page zooms in on the box the next page explains |
| `fade` | The background or overall look changes and nothing carries | Moving into a section with a different background |

If the user asks for no transitions, set `settings.transitions: none` in `deck.yaml`, or `transition: cut` on single pages.

## Rules for motion

- **One clock and one ease.** Every change in a transition starts and ends together on a gentle sine ease. Staged steps read as fast, slow, then fast again
- **Shared elements stay still.** A header bar, logo, or frame that sits in the same place on both pages never moves or blinks
- **One element carries at most.** Two moving elements compete for the eye
- **Small zooms.** The engine scales about 6%. A zoom suggests depth; it does not fly the camera
- **Titles never fade up or rise.** They are on the page when it lands
- **No builds inside a page.** Each click moves one page. Film pages are the only exception: the first scene plays on arrival, and each further click plays the next

## Ids for `carry` and `zoom`

`carry: [oldId, newId]` and `zoom: { at: id }` take element ids. Layout elements have fixed ids (`bar`, `eyebrow`, `title`, `rule`; see `layouts.md`). Give any other element an `id` to target it.
