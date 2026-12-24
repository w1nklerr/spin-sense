# Coaching from the report

## What each number means
- **miss**: pockets between the call and the result around the wheel (0 to 18). Chance is 9.2. Below 9 means the user is
  reading the spin, not guessing.
- **model**: the physics model's miss on the same spins. It called at 2.6 s; the user may call earlier or later.
- **within 3**: share of calls within 3 pockets. Chance 19%.
- **lead**: seconds between the call and the moment the ball left the rim. More lead means less information and more score.
- **direction** (mean signed miss): positive means the user calls too far along the ball's path (they over-estimate how far it
  travels), negative means short of it. A lean above about 1.5 pockets over 20 or more calls is worth a drill.
- **first half / second half**: is the user improving within the block?
- **earliest / latest calls**: how much accuracy costs in lead time.

Under 20 calls, treat differences of 2 pockets or less as noise and say so.

## Drills (give one at a time)
1. **Baseline**: 10 rounds Normal, hints off. Do this first and again after every few drills, to measure transfer.
2. **Fixed moment**: call at the same moment every round (for example when the ball has clearly slowed to about half its
   start speed). Consistent timing makes the error readable.
3. **Correct the lean**: if the direction is clearly positive, aim N pockets earlier along the path than the gut call (N is
   about the mean signed miss); if negative, further. Re-measure after 10 rounds.
4. **Hint scaffold**: 10 rounds with hints (ball speed, the model's live drop point on the track), then 10 without. The
   question is whether the sense of the drop point stays once the marker is gone.
5. **Easy to learn the bounce**: on Easy the ball scatters little, so misses show how well the user reads the slowdown.
   On Hard, misses of 4 to 6 are normal even for the model.
6. **Earlier calls**: once the miss is stable, call half a second earlier per block and watch how much the miss grows.

## How to report
- Lead with the user's miss against chance and the model, in their language, in two or three short lines.
- Name one pattern and give one drill for the next block.
- Never claim a gift or an edge; this is a simulated wheel with illustrative physics and nothing transfers to real roulette.
