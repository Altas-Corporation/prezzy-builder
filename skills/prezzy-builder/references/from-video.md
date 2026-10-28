# From an existing video

The user has an MP4 and wants it in a deck, stepped by click. First, ask one plain question:

> Is this video final, or will you want to change what's in it?

## Final: step it as it is

1. Copy the video into `media/`
2. Run `prezzy holds media/<name>.mp4`. It prints a `holds: [...]` line and saves `<name>-holds.png` in the current folder, a sheet of each suggested frame
3. Read the sheet and prune. Suggestions are every still moment, often twice as many as the scenes. Keep one hold at the end of each scene. `--min-gap 6` drops holds closer than 6 s
4. Confirm the scenes with the user in plain words: "It will pause after the map fills, after the chart appears, ..."
5. Add the page: `film: { src: media/<name>.mp4, holds: [..] }`, in a `title-film` or `film` layout
6. Build, click through, and adjust holds. Suggestions land just before a still stretch ends, so round them up to the scene's end (2.9 to 3)

The build re-encodes the video so each click stops exactly on its hold. Long videos make large, slow builds: a 2.5-minute 1080p video gives a deck of about 55 MB and takes about 2 minutes. The re-encode is cached, so later builds are fast.

## Not final: rebuild it as a film

This is the usual case. A code-built film can be edited by changing a line of config.

1. Run `prezzy holds media/<name>.mp4 --storyboard 2` for `<name>-storyboard.png`, a frame every 2 seconds
2. Read the sheet and write the storyboard: one line per scene, what the viewer sees, and why
3. Confirm the storyboard with the user, including what to change from the original
4. Write `films/<name>/film.yaml` scene by scene (`films.md`), and compare contact sheets with the original as you go
5. Put it on a page with `film: { src: films/<name> }`
