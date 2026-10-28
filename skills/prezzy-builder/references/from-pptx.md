# From a PowerPoint file

Import the deck so it matches the original, confirm the match with the user, then offer to tidy pages onto the grid.

## 1. Import

```
prezzy import-pptx <file.pptx> <deck> [--pdf <PowerPoint's PDF export>]
```

It writes `deck.yaml`, `theme.yaml`, `pages/`, `assets/`, and `media/`, then prints a summary. Read the summary to the user in plain words:

- **Fonts.** A PPTX holds font names, not font files. Theme fonts installed on this machine are embedded automatically (regular, bold, italics); ask the user to confirm the font license allows embedding. A font the summary says is not embedded shows as a fallback font until its files are added to `theme.yaml`
- **What came in as a picture or was dropped.** Tables come in as cell shapes and text. Charts and SmartArt come in as their fallback picture; with none, as a picture cropped from the LibreOffice render (skipped without LibreOffice). Shadows and glows are dropped
- **Hidden slides.** They stay in `deck.yaml` with `hidden: true` and never appear in the build
- **Dropped hidden or off-canvas shapes.** PowerPoint does not show these either, so no visible content is lost

Each slide becomes a `layout: free` page. Every element carries `override: imported` and an id like `s04-12` (slide 4, shape 12). Shapes from the slide layout and master get ids like `s04-l12` and `s04-m12`.

## 2. Match the original

Line breaks are pinned from a PDF of the deck, so text wraps where PowerPoint wraps it. With `--pdf`, pinning and chart pictures come from PowerPoint's own export, which matches exactly; ask the user for it. Without it, they come from a LibreOffice render, which can wrap a line differently. Pinning needs poppler (`pdftotext`), plus LibreOffice when there is no `--pdf`. `--no-pin` skips it.

1. `prezzy build <deck>`, then `prezzy shots <deck>`
2. Render the original to PNGs at the shots' 1920 px width (`pdftoppm -png -scale-to-x 1920 -scale-to-y -1 <file.pdf> ref`; `pdftoppm` comes with poppler) and compare each `NN.png` against its reference page at full size. Use the PDF PowerPoint exported when the user has it; `soffice --headless --convert-to pdf` is the fallback
3. Fix differences in the page YAML. Look for:
    - **Fonts.** A font missing on this machine makes LibreOffice substitute one, so pinned breaks drift. Install the real font and import again, or pass `--pdf`
    - **Text a slide edits by hand.** Fix the text in the page YAML, then delete that element's `lines` so the build measures it again
4. Show the user the build and ask whether it matches. They know the original best

Transitions start as `none`. Add them per page afterward (`transitions.md`).

## 3. Offer to tidy

Imported pages work as they are but are slow to edit, because every element has fixed pixels. Offer to move pages onto the theme's layouts, one page at a time:

1. Pick the layout that fits the page (`layouts.md`) and move the text into its slots
2. Map the deck's text sizes onto the theme's roles. The importer guesses roles from the most common sizes; tune them in `theme.yaml`
3. Show the before and after, and let the user keep either

Tidy only the pages the user agrees to. A page left imported is fine.
