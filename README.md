# Skyline Courier — a mail-plane flight game

[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/lblanda/makefun-best-flight-game-20261126-0057/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/lblanda/makefun-best-flight-game-20261126-0057/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)

Fly the mail through the valley in **Skyline Courier**, a 2D flight game built for the [make.fun](https://make.fun/bounty/best-flight-game-20261126-0057) bounty **best-flight-game-20261126-0057** ("Make the best flight game").

## The game

You are the valley's mail pilot. Take off from Homefield strip, thread your little red mail plane through every glowing ring, pick up parcels and fuel drums on the way, and set her down gently on the Northfield runway — without kissing a hillside, a storm cloud or a bird.

Three sorties, each a little meaner than the last:

1. **Dawn Run** — first light, calm air, 5 rings.
2. **Storm Courier** — a front rolling in, gusts and storm clouds, 7 rings.
3. **Night Mail** — under the stars with the runway lights on, 8 rings.

Flying rewards throttle and pitch discipline: speed buys lift, a stall drops the nose, fuel burns with the throttle, and damage only goes one way. A soft landing pays a bonus; a hard one pays in bent metal.

## How to play

- **↑ / ↓ or W / S** — pitch up / down
- **← / → or A / D** — throttle down / up
- **Mouse** — steers by height; hold the button for more throttle; wheel trims throttle
- **Touch** — drag to steer; THR + / THR − pads at the bottom right
- **Space** — start / continue · **P** — pause

The HUD shows altitude (ft), speed (kt), heading with a compass strip, fuel, damage, score and rings — plus an artificial horizon and throttle gauge.

## Run it

No build step, no network: plain static files under `game/`.

```sh
node serve.ts
# open http://localhost:8080
```

Screenshots live in `screenshots/`; `shots.json` records how each was staged (`?shot=cover|flight|storm|delivered&seed=7`). The hand-in program is `main.ts` (Node 22, standard library only):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Everything here — code, art, names — is original, written for this bounty. No libraries, no copied assets, no sound files.

Referral code: `3zwarjv0`
