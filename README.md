[![make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/helloESA/moonlight-cup-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/helloESA/moonlight-cup-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

# Moonlight Cup Soccer

A complete 7-a-side soccer game under the floodlights: the **Lunar Rovers** (teal, you) against the **Solar Comets** (amber, AI) in a full 90-minute Moonlight Cup match — compressed into about two and a half minutes of real time. A fully marked pitch with two goals, a big scoreboard and a running match clock, kick-offs after every goal, and a full-time screen with the cup verdict and a Play Again button.

Built for the make.fun bounty [Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600). Everything is drawn and synthesized from scratch — canvas art, WebAudio whistle/kick/cheer sounds, no images, no libraries, no network requests.

## How to play

- **Move** the highlighted Rover with WASD or the arrow keys. You always control the Rover nearest the ball; the carrier is yours when you have it.
- **Sprint** with SHIFT — it drains the stamina bar, and tired legs shoot wide and run slow.
- **Pass** with J or SPACE: the ball is weighted into the stride of the best-placed team-mate, favouring forward runs into open space.
- **Shoot** with K: tap for a low drive, hold to charge — a charged shot *rises*, over the keeper's reach and, if you are greedy, over the bar. Or click the pitch to strike the ball toward your click.
- **Press / tackle** with L near the Comet carrier to lunge in and win the ball.
- The Comets press in pairs, dribble at your goal, pass under pressure and shoot in range; both goalkeepers track the ball, rush loose balls in their box and launch clearances to the wing.
- Score a goal and the crowd erupts: confetti, a GOAL banner and a roar, then the conceding side kicks off again. At 90:00 the whistle blows three times — full-time.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Or serve `game/` with any static file server and open `game/index.html`.

## Hand-in

`node main.ts` (with `MAKEFUN_OUTPUT_DIR` set locally) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` via the vendored `vendor/makefun-game.ts`, byte-identical across runs.

## Source layout

- `game/js/pitch.js` — pitch geometry, grass, markings, goals
- `game/js/ball.js` — ball physics, height, posts, goal-line detection
- `game/js/players.js` — both teams, movement, stamina, tackling
- `game/js/passing.js` — pass selection and weighted through-balls
- `game/js/shooting.js` — charged rising shots and click-shots
- `game/js/opponents.js` — Comet AI and both goalkeepers
- `game/js/match.js` — clock, scoreboard, kick-offs, full-time
- `game/js/crowd.js` — spectators, confetti, GOAL banner
- `game/js/sound.js` — WebAudio whistle, thumps, clangs, cheers
- `game/js/main.js` — boot, input, game loop, screenshot scenes
