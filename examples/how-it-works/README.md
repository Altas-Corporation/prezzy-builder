# Example: how prezzy-builder works

![The five-step animation from page 3](how-it-works.gif)

A 5-page presentation for non-technical leaders, explaining what prezzy-builder does. Claude built it with the prezzy-builder skill from the two prompts below, in two passes.

To view it, build it and open `dist/deck.html`:

```
node ../../skills/prezzy-builder/engine/cli.mjs build .
```

## How the prompts became this deck

1. **Story first.** Following the skill's from-scratch path, Claude wrote the goal, audience, narrative, and one takeaway per page into [`deck.yaml`](deck.yaml) before building any page. The prompt already answered every story question, so Claude recorded the answers and moved on without asking.
2. **One settings file per page.** Each page in [`pages/`](pages) names a layout and fills its slots. The theme in [`theme.yaml`](theme.yaml) holds every color and text size.
3. **One film.** Page 3 is a full-page film. [`film.yaml`](films/story/film.yaml) lists five scenes that play as one continuous run on a single click. The typing, chat, and folding motions use a small custom scene, [`story.js`](films/story/scenes/story.js), which the skill allows when the built-in film items can't express a motion.
4. **Build and review.** Claude built the deck, read images of every page, transition, and film scene, and revised until they looked finished.
5. **A second pass.** The first pass explained the flow with five cards filling one by one. It read like a diagram, so the second prompt asked for one continuous film and fuller pages.

Three edits followed the second pass:

- The film's scenes were set to `hold: false`, so it plays straight through with no pauses
- The colors moved to a white, navy, and blue palette, by changing five values in `theme.yaml`
- Claude quoted the text containing commas in `pages/04-change.yaml` once the build began catching them

## Prompt 1: first pass

This is the full prompt. The paths point at a test folder.

```text
You are a user's coding agent, using an agent skill for the first time, to make a presentation from scratch. Work only in /tmp/pz-t3. The skill is at /tmp/pz-t3/repo/skills/prezzy-builder (a throwaway copy; never edit it, report bugs instead). Build the deck in /tmp/pz-t3/deck. Follow its SKILL.md exactly, including setup and the net-new path.

The user's request (they gave you the story up front, so per the docs you may write each stage into deck.yaml and move on rather than asking; where the docs say to get approval, record what you would have asked):

"Make a short presentation, about 5 pages, with one highly intuitive animation, that shows executives and non-technical professionals how prezzy-builder works. Audience: a portfolio-company CEO and their leadership team, presented live, 5 minutes. Goal: they understand they can describe a presentation in plain language and get a polished, clickable, offline presentation file, from an existing PowerPoint, an existing video, or from scratch. The key ideas, in plain words: you describe what you want; the assistant asks a few questions to pin down the story; it writes simple, human-readable settings for each page; a build step turns those settings into one presentation file that opens by double-click, with smooth click-by-click animation; the same settings always give exactly the same result, so changes are quick and safe. The animation is the centerpiece: it should make the flow (request, questions, page settings, build, finished presentation) obvious at a glance with literal, calm visuals, no jargon, no code on screen beyond maybe a few readable setting lines. No company names. Keep every line of copy plain and concrete."

Hold yourself to the skill's quality rules. Review with its commands and read the images until it looks finished and professional.

Report (under 450 words): (1) the storyline (page takeaways) and the film storyboard you built; (2) what the film building blocks could and could not express, and whether you needed a module; (3) every doc gap, unclear instruction, or engine bug; (4) your honest view of the visual quality, with the paths to dist/deck.html and dist/shots.
```

## Prompt 2: second pass

This is the full prompt, including the verdict on the first pass.

```text
Second pass on a 5-page explainer deck built with the prezzy-builder skill. Work only in /tmp/pz-t5. The skill is /tmp/pz-t5/repo/skills/prezzy-builder (read SKILL.md, then references/films.md, config.md, layouts.md; never edit the skill; report engine bugs). The deck is /tmp/pz-t5/deck (first pass; its film is films/flow, five cards filling one per click). Audience: a portfolio-company CEO and leadership team, non-technical, presented live.

Verdict on pass 1: clean but it reads like a diagram filling in, not an animation. Narrow columns made the request bubble wrap to 6 lines, text sizes differed card to card, "the build" was an abstract orange bar, the last card was cramped.

Pass 2: replace page 3 with a full-page film (`layout: film`, 1920 x 1080 frame, so the film carries its own title; keep the deck's theme, fonts, and colors) that tells ONE continuous story, camera-led, five scenes, one click each:
1. Request: a single wide chat bubble types itself, one line: "Five pages on this year's sales for the leadership team". Caption: "You describe what you need".
2. Questions: the assistant's three short questions appear below as a chat (Who is in the room? What should they decide? How long do you have?), each with a brief answer. Caption: "It asks a few questions to pin down the story".
3. Settings: the chat slides aside; one page's settings card writes itself line by line as plain labeled lines (Title: Sales are up / Chart: Sales by month / Arrives: Fades in). Caption: "It writes plain settings for every page".
4. Build: five small page cards (one per page, page 2 showing the settings just written) slide together and fold into a single file icon labeled "sales-review.html". Caption: "One build turns them into one file".
5. Presentation: the camera moves into the file; it opens to a full-frame slide titled "Sales are up" with a bar chart, then the slide advances once to page 3 to show click-by-click. Caption: "It opens by double-click, works offline, and moves one click at a time".
Every item persists sensibly across scenes (use `keep`, long `out`, or a module). Literal, calm, Apple-keynote restraint: one gentle ease, no bounce, generous whitespace, one accent color for the thing that matters in each scene, captions in one consistent role and position. Typing and folding motions likely need a `module` scene (draw(ctx, t, api)); that's the documented escape hatch, use it where the item types can't express the motion. render must stay pure in t.

Then: make the other 4 pages tighter: fix empty lower halves (choose layouts/content that fill the page with purpose), keep copy plain and concrete. Update deck.yaml storyline to match. Build, `prezzy shots`, `prezzy film films/<name> --sheet --width 1920 --height 1080`, read every image, iterate until it looks finished and professional. Keep the frame at each hold readable on its own.

Report under 300 words: the storyboard as built, what needed a module, engine/doc bugs found, path to dist/deck.html, and your honest quality verdict.
```
