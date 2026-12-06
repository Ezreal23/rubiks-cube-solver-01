# Rubik's Cube Solver — 6 December 2026

[![make.fun](https://make.fun/badge/rubiks-cube-solver-01-run-20261206.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/Ezreal23/rubiks-cube-solver-01/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/Ezreal23/rubiks-cube-solver-01/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)

A make.fun entry for [Build the best Rubik's Cube solver, 6 December 2026](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206): one program that solves all 10 scrambled cubes of a set, as short as it can in the half-turn metric.

## How it works

`main.ts` (Node 22, no dependencies) reads `/input/<id>/cube.txt` and writes
`/output/<id>/solution.txt` for each of the 10 instances. The solver is Herbert
Kociemba's two-phase algorithm (`cube.mjs`, `twophase.mjs` — the kit's
MIT-licensed reference, see [NOTICE](NOTICE)), driven in two passes per cube:

1. **First solution** — the search's first solution of at most 22 moves, with an
   8,000,000-node cap. This is the house baseline's answer, kept as the incumbent
   so a valid answer always exists before any optimisation.
2. **Improvement** — search only for a solution strictly shorter than the
   incumbent, with a 10,000,000-node cap, replacing it only when a complete
   shorter solution is found. If the first pass found nothing, the same budget is
   spent once as a recovery search of at most 22 moves.

Every selected move list is replayed on the cube and written only if it solves
it. Search is bounded by node count, never by the clock, so two runs write
identical bytes. No network, no clock, no randomness.

On the kit's practice set this scores **649,939 / 1,000,000** (house baseline
two-phase 1.0.0: 585,405), in about 6 seconds locally.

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
