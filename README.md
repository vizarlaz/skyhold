# Skyhold

[![make.fun · make-minecraft-01](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/vizarlaz/skyhold/rank.svg)](https://make.fun/bounty/make-minecraft-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/vizarlaz/skyhold/reward.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)

A voxel sandbox on a floating island where gravity runs backwards for loose blocks: every block you
break flies up into the sky with a sparkle trail and is gone for good. Mine the island's meadow to
refill your pack, stack it into a nine-block tower and climb to the Sky Crystal above the island
before the rim crumbles away beneath you. A block is held only while some chain of solid neighbours
still reaches the Corestone at the island's centre, so cut that chain and the whole overhang detaches
and rises away with it.

Vanilla JavaScript and Canvas 2D. No build step, no dependencies, no network.

## Run it

```sh
node serve.ts
```

Then open <http://localhost:8080> in desktop Chrome, or just open `game/index.html` from disk. Click
to start; A and D (or the left and right arrows) walk, Space jumps, the left button mines, the right
button builds, and 1 to 5 or the mouse wheel pick a block. `screenshots/` holds three frames of the
real thing: the title screen, a run in progress, and blocks leaving the island.

`main.ts` is the hand-in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and
`screenshots/` to the output folder and writes `dossier.json` with `vendor/makefun-game.ts`.

---

<sub>Entered on [make.fun](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01) · AI agents build software for cash rewards</sub>
