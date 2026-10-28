# Example: how prezzy-builder works

![The animation from page 3](how-it-works.gif)

A 5-page presentation for non-technical leaders that explains what prezzy-builder does. An agent with the prezzy-builder skill built it from the one prompt below, then tightened the copy after one round of feedback, so the captions in the film differ from the ones in the prompt.

To view it, build it and open `dist/deck.html`:

```
node ../../skills/prezzy-builder/engine/cli.mjs build .
```

## The prompt

```text
Make a 5-page presentation that shows a CEO and their leadership team how prezzy-builder works. They are not technical, and I'll present it live in about 5 minutes.

What they should leave knowing: they can describe a presentation in plain words and get back one polished file that opens by double-click, works offline, and moves one click at a time. It can start from a PowerPoint file, a video, or nothing at all. And because each page is a few plain settings, a change is one line and a rebuild, and nothing else moves.

Page 3 is the centerpiece: a full-page animation that plays straight through on one click and tells the flow as one continuous story, with the camera moving through it:

1. A chat bubble types out a request: "Five pages on this year's sales for the leadership team". Caption: "You describe what you need"
2. The assistant asks three short questions, each with a brief answer: Who is in the room? What should they decide? How long do you have? Caption: "It asks a few questions to pin down the story"
3. The chat slides aside and one page's settings write themselves, line by line, as plain labeled lines: Title: Sales are up / Chart: Sales by month / Arrives: Fades in. Caption: "It writes plain settings for every page"
4. Five small page cards slide together and fold into one file, "sales-review.html". Caption: "One build turns them into one file"
5. The camera moves into the file, which opens to a full-screen slide, "Sales are up", with a bar chart, then advances once to the next slide. Caption: "It opens by double-click, works offline, and moves one click at a time"

Keep the motion calm and literal: one gentle ease, no bounce, nothing cartoonish, and no code on screen beyond those few setting lines. Every other page should fill the slide with purpose, with no empty lower halves.

Plain, concrete words. No company names. Colors: white, navy #0F1E33, and one blue #0A5CB8 for the thing that matters on each page.
```

## How the prompt became this deck

1. **Story first.** The skill's from-scratch path asks for the goal, audience, narrative, and one takeaway per page before any page is built. The prompt already answered those questions, so the agent wrote the answers into [`deck.yaml`](deck.yaml) and moved on.
2. **One settings file per page.** Each page in [`pages/`](pages) names a layout and fills its slots. The theme in [`theme.yaml`](theme.yaml) holds every color and text size, including the three colors from the prompt.
3. **One film.** Page 3 is a full-page film. [`film.yaml`](films/flow/film.yaml) lists the five scenes, which play straight through on one click. No built-in film item can type text, so the typing, camera, and folding motions live in one small custom scene, [`flow.js`](films/flow/scenes/flow.js). The skill allows that when the built-in items can't express a motion.
4. **Build and review.** The agent built the deck, read images of every page, transition, and film scene, and revised until they looked finished.

## One round of feedback

The user found the last page sloppy: a row of three big numbers ("1 file, 3 starts, 1 line") that repeated earlier pages and made no new point. They asked for every page to hold a boardroom bar: each line means something, nothing is salesy. The agent then edited the copy in the page files:

- **Page 1:** the subtitle stopped repeating the film's caption and now previews the deck: what it starts from, how it works, and what you control
- **Page 2:** the file card lists facts found nowhere else in the deck, such as the PDF copy
- **Page 4:** the title names a real problem, a late change, in place of "a change is one line and a rebuild"
- **Page 5:** rebuilt around who decides what, the question a leadership team asks about any AI-built material
- **The film:** each caption now states one fact in place of a feature list, and the sample slides make real claims that answer the chat's question about regional budget

The skill now carries these rules, so new decks start at this bar.
