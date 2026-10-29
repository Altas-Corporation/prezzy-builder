# Example: Fernhill Bikes

An 8-page board deck for a fictional bike rental company, asking the board to approve a second depot. It is one-shot: a fresh agent with the prezzy-builder skill built it from the prompt below and the files in [`inputs/`](inputs), without seeing any earlier version or this folder. One file was edited by hand afterward, listed at the end. It uses all four transition types, six of the eleven layouts, and one animation, so it is also the reference to copy from. Every name and number in it is made up.

To view it, build it and open `dist/deck.html`:

```
node ../../skills/prezzy-builder/engine/cli.mjs build .
```

## The prompt

The user attached five files: monthly rentals and refusals, weekly rentals around the move of idle bikes, a Saturday count of bikes in the yard, lease quotes for three sites, and a page of notes. All five are in [`inputs/`](inputs), with the prompt.

```text
Build a deck of about 7 pages asking our board to approve a second depot for Fernhill Bikes. We rent bikes from one main depot, which supplies our six stations around town. The board has five members and knows the business well, but hasn't seen these numbers. I'll present it live in 30 minutes at the October meeting.

What I want them to approve: a three-year lease at Riverside and 180 new bikes, so the new depot opens by March 2027, before the spring rise.

Why:
- Rentals tripled from January to July, then flattened at about 3,500 a month, which is all the main depot can hand out
- In August we turned away 1,900 rentals, at the counter and online
- We've already got what we can out of the main depot. In April we moved the bikes that sat idle at quiet stations to the busiest ones, and rentals there rose about a third. Nothing like that is left: the yard holds 400 bikes, and on a summer Saturday every one is out by 9:10
- Of the three sites we looked at, Riverside has the cheapest lease per rental and the most of our rides starting nearby
- At full use, Riverside pays back the 180 bikes in about 14 months

The numbers are in the attached files.

Make the move of the idle bikes an animation: the fleet, the bikes that sat idle, then weekly rentals before and after the move.

This will also be the reference deck my team copies from, so use a range of layouts and every kind of page transition, each where it fits.

Plain words, no slogans, US English. Colors: white, navy #0F1E33, and one blue #0A5CB8 for the thing that matters on each page.
```

## How the prompt became this deck

| File | What it holds |
|---|---|
| [`deck.yaml`](deck.yaml) | The goal, audience, narrative, and one takeaway per page, plus the answers the agent chose on the user's behalf |
| [`theme.yaml`](theme.yaml) | The prompt's three colors, the loss red for refused rentals, fonts, text sizes, and the grid |
| [`pages/`](pages) | One settings file per page |
| [`films/idle-move/film.yaml`](films/idle-move/film.yaml) | The animation on page 4: the fleet, the idle bikes, and weekly rentals before and after the move |
| [`data/`](data) | The chart data the agent derived from the inputs |

The agent built this deck with an earlier version of the skill. Two later engine fixes change how it renders, not its files:

- The decision page's timeline sits centered on the page
- Only the refused rentals' bar is red, not the facts listed under it

One edit was made by hand after the build, at the user's request:

- The film's weekly rentals sit on one evenly spaced eight-week axis, with the move marked by a line between week 4 and week 5, in place of two separate charts (`films/idle-move/film.yaml`)
