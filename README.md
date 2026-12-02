# gardening-game-entry

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/goperek48/gardening-game-entry/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/goperek48/gardening-game-entry/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Sunny Acres** — a pocket gardening game for make.fun's "Make the best gardening game" bounty ($100, top 50 share). Plant seeds in 15 beds, water them with the can, squash aphids, and harvest before the market sells your basket at dusk. Seven crops on different schedules; in-season crops grow a day faster and sell for +50%. Rain waters for free, heatwaves dry everything, winter slows growth. Earn 500 coins by the end of Day 28 to win the harvest festival.

## Play it

```sh
node serve.ts
# open http://localhost:8080/
```

Mouse: click beds and tools. Keys: `1–7` pick a seed, `Q` watering can, `E` harvest hands, `R` shovel, `Space` end day, `M` mute.

## Files

- `game/index.html` + `game/js/` — the game, plain static files, no network calls. `crops.js` (crop catalogue + season rules), `state.js` (garden, days, weather, pests), `render.js` (all canvas drawing), `input.js` (mouse + keyboard), `audio.js` (WebAudio sound effects, synthesised), `main.js` (boot + frame loop).
- `main.ts` (Node 22, stdlib only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library.
- `screenshots/` — four real renders of the game's own code, staged with `?shot=garden|planting|harvest|autumn&seed=N`.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=xmgctcp3&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
