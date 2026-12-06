# Rubik's Cube Solver — 6 December 2026

[![make.fun](https://make.fun/badge/rubiks-cube-solver-01-run-20261206.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/Ezreal23/rubiks-cube-solver-01/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/Ezreal23/rubiks-cube-solver-01/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)

A make.fun entry for [Build the best Rubik's Cube solver, 6 December 2026](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206): one program that solves all 10 scrambled cubes of a set, as short as it can in the half-turn metric.

## How it works

`main.ts` (Node 22, no dependencies) reads `/input/<id>/cube.txt` and writes
`/output/<id>/solution.txt` for each of the 10 instances. The solver is Herbert
Kociemba's two-phase algorithm (`cube.mjs`, `twophase.mjs` — the kit's
MIT-licensed reference, see [NOTICE](NOTICE)), driven in several passes per
cube, at most 18,000,000 search nodes in total:

1. **First solution** — the search's first solution of at most 22 moves, with an
   8,000,000-node cap, replay-verified at once and kept as the incumbent so a
   valid answer always exists before any optimisation. The house baseline's
   driver has no node cap, so this pass matches its answer whenever it succeeds
   within the cap (on 1,000 fresh cubes it always did, at most 3,365,006 nodes).
   If it finds nothing, the other two axes are tried for a first solution, then
   a recovery search on the home axis.
2. **Improvement** — search only for a solution strictly shorter than the
   incumbent, with a 10,000,000-node cap, replacing it only after the shorter
   candidate replays to solved.
3. **Other axes** — the nodes left of the budget are split between the other two
   axes (`rotate.mjs`: a 120-degree whole-cube rotation cycles the phase-2 axis
   through U/D, F/B, R/L), each searched for a strictly shorter solution, mapped
   back and replay-verified before replacing the incumbent.

Every selected move list is replayed on the cube and written only if it solves
it. Search is bounded by node count, never by the clock, so two runs write
identical bytes. No network, no clock, no randomness.

On the kit's practice set this scores **657,818 / 1,000,000** (house baseline
two-phase 1.0.0: 585,405), in about 10 seconds locally.

## Local run

```sh
mkdir -p out && MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

Grade it as the server will (from the kit directory, no Docker needed here):

```sh
node cli/makefun.mjs grade-local --kit . --bot /path/to/rubiks-cube-solver-01 --driver process
```

## License

MIT. See [LICENSE](LICENSE). The two-phase engine is derived from cubejs 1.3.2
(MIT); see [NOTICE](NOTICE) for its copyright and licence.
