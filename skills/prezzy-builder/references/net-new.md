# Net new: from goal to pages

Build the story before anything else, following `storyline.md`. A change to the story after pages exist reworks every page behind it, so settle each stage in order and record it in `deck.yaml`.

## How to run each stage

- Ask with the question tool, up to 4 questions at a time, and put a recommended answer first in each question
- Write the agreed answer into `deck.yaml`, show it back in one short message, and get approval before the next stage
- Skip a stage when the user's request already answers it. Write it down, show it back, and move on

## Stage 1: Goal and audience

**Always settle the audience**, even when the request seems to answer it. The audience is everyone the deck must work for, not only who sits in the room: the people who will read it afterward, forward it, or act on it. Pin down:

- **Who they are:** their roles and what they are responsible for
- **What they already know:** the business, the history, the terms they use every day
- **What is new to them:** the facts, methods, and terms the deck must explain
- **What they must decide or do afterward:** this becomes `goal`, one sentence that every page serves

Then ask only what the request and its materials leave open. Read them first and work out what you still need; never run a fixed list. Questions that are often open, depending on the request:

- Presented live or sent to read, and how long? This sets how much each page holds (`exhibits.md`)
- Where each number comes from, when the materials don't say
- What must not appear, such as confidential names, figures, or logos, when the deck may travel

Write the audience into `deck.yaml` as a short paragraph in `audience`: who they are, what they know, and what is new to them. Every later stage, and every agent that works on the deck, reads it and writes for it.

## Stage 2: Narrative

Open every arc with situation, complication, and question, then the answer. Propose 2 or 3 arcs in one paragraph each, with a recommendation, for example:

- **Problem, cause, fix, ask:** for a decision
- **Where we were, what changed, where we are going:** for an update
- **Claim, three proofs, ask:** for a pitch

Write the chosen paragraph to `narrative`. It states the whole argument end to end.

## Stage 3: Storyline

List the pages in `storyline`, each with one `takeaway`:

- **Each takeaway is a full claim.** "Orders doubled while capacity stayed flat," not "Demand"
- **Read the takeaways in order.** They should tell the narrative with nothing else on screen
- **One idea per page.** Split a page that needs two takeaways
- **Mark film pages.** Say which pages need motion and why motion beats a static chart there

Read the takeaways alone as one paragraph. If they don't make the argument, answer first, fix the storyline before any page. Nothing gets built until the user approves it.

## Stage 4: Page detail

Write one `pages/NN-name.yaml` per storyline entry:

1. Pick the layout that fits the takeaway (`layouts.md`)
2. Use the takeaway as the `title`
3. Fill the slots with content that proves the title, and only that
4. Give every number its source in a `footnote`
5. Pick the transition (`transitions.md`)

For a film page, write its storyboard first: one line per scene stating what the viewer sees and why. Get approval, then write `film.yaml` (`films.md`).

Build after every few pages and show the user the result. Their click-through is the real review.
