# Emberfin Cove — best-fishing-game-20261213-1200

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/farah2222/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/farah2222/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Bounty: https://make.fun/bounty/best-fishing-game-20261213-1200

One golden day of fishing at Emberfin Cove: dawn to dusk, three spots
(Reed Shallows, Sunken Arch, Moonpool Deep), twelve original species,
and a legend in the deep.

## How to play

- **Aim** with the mouse or arrow keys — the gold ring is the landing spot.
- **Hold** Space / mouse to charge the cast, release in the gold zone
  for a perfect cast. Rod upgrades extend your reach.
- **Read the bite**: nibbles dip the bobber a little — striking then
  scares the fish. Strike only when it plunges and **BITE!** shows.
- **Fight with tension**: hold to reel, ease off when the fish runs or
  the line snaps; go fully slack and it shakes free.
- Spots and times matter: dawn, golden hour and dusk wake different
  species. Sell catch, buy gear in the shop (**B**), and check the
  catch log (**L**) to see what the day was worth.
- Keys: `1-2-3` spots · `L` log · `B` shop · `H` help · `P` pause · `M` mute.

Static files under `game/`, no build step, no network: canvas art and
WebAudio-synthesized sound. Deterministic with `?seed=N`;
`?shot=cover|bite|log|shop&seed=7` stages screenshot scenes.

Run locally: serve `game/` with any static server, or hand in with
`MAKEFUN_OUTPUT_DIR=out node main.ts`.
