# Example: how prezzy-builder works

![The animation from page 3](how-it-works.gif)

A 5-page presentation for non-technical leaders that explains what prezzy-builder does. A fresh agent with the prezzy-builder skill built it from the one prompt below, without seeing any earlier version, then took the edits listed at the end.

To view it, build it and open `dist/deck.html`:

```
node ../../skills/prezzy-builder/engine/cli.mjs build .
```

## The prompt

```text
Make a 5-page presentation that shows a CEO and their leadership team how prezzy-builder works. They are not technical, and I'll present it live in about 5 minutes.

What they should leave knowing: they can describe a presentation in plain words and get back one polished file that opens by double-click, works offline, and moves one click at a time. It can start from a PowerPoint file, a video, or nothing at all. Because each page is a few plain settings, a late change touches only the page it is on. And they stay in control of the story and the numbers.

Page 3 is the centerpiece: a full-page animation that plays straight through on one click and tells the flow as one continuous story, with the camera moving through it:

1. A request types itself into a chat: "Five pages on this year's sales for the leadership team"
2. The assistant asks three short questions, each with a brief answer: who is in the room, what they should decide, and how long they have
3. The chat slides aside and one page's settings write themselves, line by line, as a few plain labeled lines
4. Five small page cards slide together and fold into one file
5. The camera moves into the file, which opens to a full-screen slide with a bar chart, then advances once to the next slide

Keep the motion calm and literal: one gentle ease, no bounce, nothing cartoonish, and no code on screen beyond those few setting lines. Every other page should fill the slide with purpose.

No company names. Colors: white, navy #0F1E33, and one blue #0A5CB8 for the thing that matters on each page.
```

## How the prompt became this deck

1. **Story first.** Following the skill's storyline method, the agent wrote the goal, narrative, and one takeaway per page into [`deck.yaml`](deck.yaml) before building anything. Read in order, the page titles make the whole argument.
2. **One settings file per page.** Each page in [`pages/`](pages) names a layout and fills its slots. The theme in [`theme.yaml`](theme.yaml) holds every color and text size, including the three colors from the prompt.
3. **One film.** Page 3 is a full-page film. [`film.yaml`](films/how-it-works/film.yaml) lists the five steps, which play straight through on one click. Each step carries a title that states one fact. No built-in film item can type text or move a continuous camera, so those motions live in one small custom scene, [`flow.js`](films/how-it-works/scenes/flow.js). The sample sales review inside the film makes real claims that answer the chat's question, and its figures reconcile.
4. **Build and review.** The agent built the deck, read images of every page, transition, and film step, and revised until they looked finished.

## Edits after the first build

The deck above is not a one-shot result. After the blind build:

- **The agent** added a cover graphic, the one-sentence request joined to the file it becomes, after the user found the cover half-empty
- **Review edits** moved the film's footnote clear of the chat, made scrolled chat bubbles fade instead of being cut off, redrew the second sample slide as four regional lines, and centered the sample takeaways on their charts
