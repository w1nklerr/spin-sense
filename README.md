<p align="center"><img src="assets/banner.png" alt="Spin Sense: train your intuition on a simulated roulette wheel" width="100%"></p>

<p align="center">
<img alt="Claude Code skill" src="https://img.shields.io/badge/Claude%20Code-skill-FF3EA5?style=flat-square">
<img alt="3D simulation" src="https://img.shields.io/badge/3D-simulation-0B0B0D?style=flat-square">
<img alt="runs locally" src="https://img.shields.io/badge/runs-locally-0B0B0D?style=flat-square">
<img alt="MIT" src="https://img.shields.io/badge/license-MIT-0B0B0D?style=flat-square">
</p>

# Can you feel where the ball lands?

Spin Sense is a Claude Code skill and a small 3D game. A simulated ball runs around a roulette wheel, and you call the pocket
before it leaves the rim. When it settles you see your call, a physics model's call and the result, and Claude reads your
session and tells you what your intuition is doing: how far off you are against chance, which way you lean, and what to drill next.

<p align="center"><img src="assets/demo.gif" alt="A round: the call 10 black locked 4 s before the drop, the ball lands on 8, two pockets off" width="100%"></p>

## Install

Paste this to Claude Code:

```
Install the spin-sense skill from https://github.com/w1nklerr/spin-sense into ~/.claude/skills, then start a session with it.
```

Or by hand:

```bash
git clone --depth 1 https://github.com/w1nklerr/spin-sense.git
```

```bash
mkdir -p ~/.claude/skills && cp -r spin-sense/skills/spin-sense ~/.claude/skills/
```

Then ask Claude: **"Use spin-sense, let's train my intuition"**. Claude sets up the app (Node 20+), opens it at
http://127.0.0.1:5199 and explains the rules.

## Play

| key | action |
|---|---|
| Space | spin |
| Click a pocket on the right-hand wheel | your call (closes when the ball leaves the rim) |
| H | hints: ball speed and the model's live estimate of where the ball leaves the rim |
| 1, 2, 3 | Easy, Normal, Hard |
| M | sound on and off |

The earlier you call, the more a good call scores. Every round is saved to `results/rounds.jsonl` on your machine.

## Coaching

Ask Claude "how am I doing?" after a block of rounds. It runs `npm run report` and answers from the numbers:

```
Spin Sense report: 20 rounds, 20 with a call (0 skipped)
Chance: average miss 9.2 pockets, within 3 pockets 19%, exact 1 in 37

all calls              n= 20  miss  6.1  model  5.2  within 3:  35%  exact 1  lead 2.4 s
first half             n= 10  miss  7.0  model  5.4  within 3:  30%  exact 0  lead 2.6 s
second half            n= 10  miss  5.2  model  5.0  within 3:  40%  exact 1  lead 2.2 s
...
Direction: mean signed miss 2.3 pockets (you call too far along the ball's path)
```
*(an example of the format, not a real result)*

Then it gives one drill for the next block: fixed-moment calls, correcting a lean, hints on then off, earlier calls.

## How it works

One physics model drives the 3D wheel, the panel and the scores (`skills/spin-sense/app/src/sim.js`):

- on the rim the ball slows by rolling friction and air drag, `dw/dt = -(a + b·w²)`
- it leaves the rim at a critical speed, slides down the apron, hits the frets and scatters a few pockets
- the model watches the first 2.6 s of noisy ball and rotor angles, fits the slowdown and calls a pocket

| level | chance avg miss | model avg miss | model within 3 pockets |
|---|---|---|---|
| Easy | 9.2 | 3.4 | 61% |
| Normal | 9.2 | 5.0 | 44% |
| Hard | 9.2 | 6.2 | 35% |

*(1,000 simulated spins per level)*

## Not a betting tool

The wheel, the physics and every number here are a simulation with illustrative parameters, not measurements of any real
wheel. Nothing you learn here transfers to real roulette, and the skill will not connect to cameras, videos, live streams
or casinos. Devices that predict real spins are illegal in many places, and on a real wheel the house edge stays.

## License

MIT, see [LICENSE](LICENSE).
