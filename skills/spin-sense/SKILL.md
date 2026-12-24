---
name: spin-sense
description: Intuition trainer on a simulated 3D roulette wheel. The user watches a simulated ball, calls the pocket before the ball leaves the rim, and compares the call with a physics model and with chance; Claude runs the app, reads the session log and coaches. Use when the user wants to train intuition or estimation with Spin Sense, play rounds, see their stats, or get feedback on their calls. Simulation only, never for real wheels, live streams or betting.
---

# Spin Sense

A local browser app (Three.js + Vite) in `app/`. One physics model (`app/src/sim.js`) drives every spin: the ball slows on
the rim, leaves it, slides down, hits the frets and scatters a few pockets. The user calls a pocket while the ball is still on
the rim; earlier calls score more. After the ball settles the app shows the user's call, the model's call (made from the first
2.6 s of the spin) and the result, and logs the round to `results/rounds.jsonl`.

Every number the app and this skill show comes from that simulation. Its parameters are illustrative, not measured on any
real wheel.

## Boundaries (always)

- This is a training game on a simulated wheel. Do not connect it to a camera, a video, a live stream, a casino or any real
  wheel, and do not turn the model into a predictor for one, even "as a test" or "even if it won't work". Predicting real
  spins is cheating at gambling, illegal in many places, and it would sell people a tool that loses their money. Say so
  briefly and offer the simulator.
- Do not present the user's results as a betting edge or as proof of a gift. On a real wheel none of this transfers.
- Report numbers honestly: small samples are noisy, and chance is the baseline (below).

## Start a session

1. Workspace: use `./spin-sense` in the current folder. If it is missing, copy this skill's `app/` folder there
   (`cp -r <skill dir>/app ./spin-sense`). Never overwrite an existing `results/rounds.jsonl`.
2. `cd spin-sense && npm install` (first time only; needs Node 20+).
3. Start the server in the background: `npm run dev` (opens http://127.0.0.1:5199 in the browser; use `npm start` and give the
   user the link if no browser opens). Check it answers before you tell the user it is ready.
4. Explain the rules in two or three lines, in the user's language:
   Space spins, click the pocket on the right-hand wheel where you think the ball will end up, calls close when the ball
   leaves the rim, the earlier you call the more it scores; H toggles hints, 1 2 3 change the level, M mutes.
5. Suggest a baseline first: 10 rounds on Normal with hints off.

## Coach

When the user asks how they are doing, or after each block of about 10 rounds, run `npm run report` (or
`node scripts/report.mjs --last 10`, `--json` for raw numbers) in the workspace and coach from it with
`references/coaching.md`. Keep it short: what the numbers say, one pattern, one drill for the next block.

## Baselines (1,000 simulated spins per level)

| level | chance avg miss | model avg miss | model within 3 pockets |
|---|---|---|---|
| Easy | 9.2 | 3.4 | 61% |
| Normal | 9.2 | 5.0 | 44% |
| Hard | 9.2 | 6.2 | 35% |

Chance: average miss 9.2 pockets, within 3 pockets 19%, exact hit 1 in 37. The model calls at 2.6 s from noisy tracking
and knows only the nominal wheel; a user who calls later sees more of the spin than the model did.

## Files

- `app/src/sim.js` physics, levels and the model; `app/src/wheel.js` 3D wheel; `app/src/main.js` game and panel
- `app/vite.config.js` dev server and the `/api/round` log endpoint; `app/scripts/report.mjs` session report
- `references/coaching.md` how to read the report and which drill to give
