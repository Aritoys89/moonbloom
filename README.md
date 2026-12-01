# moonbloom

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Aritoys89/moonbloom/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Aritoys89/moonbloom/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**MOONBLOOM — The Night Garden.** You are Nara, the night gardener: crops grow ONLY at night, only where the moonbeam falls. By day you plant, water and plan; by night the moonbeam sweeps the garden and everything you planted wakes up glowing.

The twist: growth happens under moonlight, not sunlight. A crop in the dark barely grows; a crop inside the sweeping moonbeam grows fast. Moths drift in to eat your blooms and slugs crawl in from the edges, so the night is a race between the beam, your watering can and the pests.

## The loop

- **DAY (plant + plan):** plant seeds in the 24 beds, dew the soil (moisture carries into the night), buy seeds with coins, study the season calendar.
- **NIGHT (grow + defend):** the moonbeam sweeps left to right. Crops under it grow fast and glow gold. Water a bed for a growth boost. Shoo moths and slugs with the lantern before they eat your sprouts and blooms.
- **DAWN (harvest + tally):** harvest ready crops for coins, watch the calendar advance one day, and plan the next night.
- **SEASONS:** 4 seasons × 7 nights make a year. Each season boosts one crop — Spring Moonpetal, Summer Starberry, Autumn Lunarpumpkin, Winter Emberroot — so the real choice is what to plant now versus what the coming season rewards.
- **WIN:** reach 500 coins before Winter ends to become Master Night Gardener.

## Crops

| Crop | Nights to ripe | Seed | Sell | Special |
|---|---|---|---|---|
| Moonpetal | 1 | 3c | 6c | Fast, Spring bonus |
| Starberry | 2 | 8c | 18c | Summer bonus |
| Lunarpumpkin | 3 | 15c | 45c | Slow and big, Autumn bonus |
| Emberroot | 2 | 6c | 15c | Grows in shade, Winter bonus |

A ready crop left unharvested for two nights wilts — compost it for coins and moisture.

## Controls

Mouse click applies the selected tool · **1** Seeds · **2** Watering can · **3** Harvest basket · **4** Lantern · **Q** cycle seed pouch · **B** buy a seed · **Space** end day / begin night / advance dawn · **M** mute · **R** restart · **Enter** start / restart.

## How it is built

Plain static files under `game/`, no build step, no libraries, no network requests. The source is split by job:

- `game/src/config.js` — palette, crop and season tables, tuning, UI geometry
- `game/src/random.js` — seeded random
- `game/src/world.js` — garden state: beds, moisture, crops, coins, day and season
- `game/src/plants.js` — growth stages, moonlight and shade rules, wilt and compost
- `game/src/pests.js` — moth and slug spawn, movement, eating, shooing
- `game/src/input.js` — mouse and keyboard, tool selection, hover
- `game/src/render.js` — night sky, moon and beam, beds, plants by stage, Nara and her can, particles, HUD
- `game/src/audio.js` — synthesized WebAudio sounds (no audio files)
- `game/src/main.js` — loop, day / night / dawn state machine, scoring, win and ending
- `game/src/shots.js` — deterministic screenshot mode

Open `game/index.html` in a desktop browser to play. Screenshots were staged with the built-in screenshot mode (`?shot=1..4`, deterministic seed): night-garden cover, watering at peak, the moonbeam twist, dawn harvest.
