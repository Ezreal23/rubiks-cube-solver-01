// Rubik's Cube solver for make.fun's rubiks-cube-solver-01-run-20261206.
// Reads /input/<id>/cube.txt (54-letter facelet string, Kociemba order U,R,F,D,L,B)
// and writes /output/<id>/solution.txt (moves separated by spaces, half-turn metric)
// for the set's 10 instances in one run.
//
// Strategy (two passes per cube, both bounded by node count, never by the clock,
// so two runs write identical bytes):
//   1. First solution: the two-phase search's first solution of at most 22 moves,
//      with an 8,000,000-node cap. This is the house baseline's answer, kept as the
//      incumbent so a valid answer always exists before any optimisation.
//   2. Improvement: search only for a solution strictly shorter than the incumbent,
//      with a 10,000,000-node cap, and replace the incumbent only when a complete
//      shorter solution is found. If the first pass found nothing, the same budget
//      is spent once as a recovery search of at most 22 moves.
// Every selected move list is replayed on the cube and written only if it solves it;
// on invalid or missing input, or when no full solution is found, a blank line is
// written and the run continues with the next instance. An already-solved cube
// takes the empty move list, which is its correct zero-move solution.
//
// The solver engine (cube.mjs, twophase.mjs) is the kit's MIT-licensed two-phase
// reference, see NOTICE; this file, the two-pass orchestration, is the entry's own
// work. No network, no clock, no randomness, no environment-derived settings.
// Local run: mkdir -p out && MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const MAX_LENGTH = 22;
const FIRST_NODES = 8_000_000;
const IMPROVE_NODES = 10_000_000;

initTables();

let ids = [];
try {
  ids = readdirSync(I).sort();
} catch {
  ids = [];
}

for (const id of ids) {
  let answer = '';
  try {
    const text = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
    const cube = Cube.fromFacelets(text);
    if (cube !== null && !cube.isSolved()) {
      let moves = null;
      const first = solve(cube, { maxLength: MAX_LENGTH, nodes: FIRST_NODES, first: true });
      if (first.moves !== null) {
        moves = first.moves;
        const better = solve(cube, { maxLength: moves.length - 1, nodes: IMPROVE_NODES, first: false });
        if (better.moves !== null) moves = better.moves;
      } else {
        const recovery = solve(cube, { maxLength: MAX_LENGTH, nodes: IMPROVE_NODES, first: false });
        if (recovery.moves !== null) moves = recovery.moves;
      }
      if (moves !== null && cube.clone().apply(moves).isSolved()) {
        answer = moves.map(moveName).join(' ');
      }
    }
  } catch {
    answer = '';
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), answer + '\n');
}
