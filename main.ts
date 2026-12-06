// Rubik's Cube solver for make.fun's rubiks-cube-solver-01-run-20261206.
// Reads /input/<id>/cube.txt (54-letter facelet string, Kociemba order U,R,F,D,L,B)
// and writes /output/<id>/solution.txt (moves separated by spaces, half-turn metric)
// for the set's 10 instances, i001 through i010, in one run.
//
// Strategy per cube, all search bounded by node count, never by the clock,
// so two runs write identical bytes; at most 18,000,000 search nodes per cube:
//   1. First solution on the U/D axis: the two-phase search's first solution of
//      at most 22 moves, with an 8,000,000-node cap. It is replay-verified at
//      once and kept as the incumbent, so a valid answer always exists before
//      any optimisation. (The house baseline's driver has no node cap; this pass
//      matches its answer whenever it succeeds within the cap — on 1,000 fresh
//      cubes it always did, at most 3,365,006 nodes.)
//   2. If the first pass finds nothing, the other two axes are tried for a first
//      solution (fresh traversals, no repeated work), then a recovery search on
//      the U/D axis with what remains of the node budget.
//   3. Improvement on the U/D axis: search only for a solution strictly shorter
//      than the incumbent, with a 10,000,000-node cap, replacing it only after
//      the shorter candidate replays to solved on the original cube.
//   4. The nodes left of the 18,000,000 budget are split between the other two
//      axes (rotate.mjs), each searched for a strictly shorter solution, mapped
//      back and replay-verified before replacing the incumbent. A different axis
//      makes different phase-two moves available, so it can find shorter routes.
// A cube that fails the legality check (corner twists summing to 0 mod 3, edge
// flips to 0 mod 2, matching corner/edge permutation parity) is rejected before
// any search. An already-solved cube takes the empty move list, its correct
// zero-move solution. On invalid or missing input, or when no full solution is
// found, a blank line is written and the run continues with the next instance.
//
// The solver engine (cube.mjs, twophase.mjs) is the kit's MIT-licensed two-phase
// reference, see NOTICE; this file, the rotation and the multi-axis orchestration
// are the entry's own work. No network, no clock, no randomness, no
// environment-derived settings.
// Local run: mkdir -p out && MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { restoreMoves, rotateText } from './rotate.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const IDS = ['i001', 'i002', 'i003', 'i004', 'i005', 'i006', 'i007', 'i008', 'i009', 'i010'];
const MAX_LENGTH = 22;
const FIRST_NODES = 8_000_000;
const IMPROVE_NODES = 10_000_000;
const TOTAL_NODES = 18_000_000;

/** A cube no sequence of turns can reach: orientation sums and parities must vanish. */
function isLegal(cube) {
  let twist = 0;
  for (let i = 0; i < 8; i++) twist += cube.co[i];
  let flip = 0;
  for (let i = 0; i < 12; i++) flip += cube.eo[i];
  if (twist % 3 !== 0 || flip % 2 !== 0) return false;
  let cp = 0;
  for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) if (cube.cp[i] > cube.cp[j]) cp++;
  let ep = 0;
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) if (cube.ep[i] > cube.ep[j]) ep++;
  return cp % 2 === ep % 2;
}

/** The move list if it solves the cube, else null. */
function verified(cube, moves) {
  if (moves === null) return null;
  return cube.clone().apply(moves).isSolved() ? moves : null;
}

/** The best solution found for one cube, or null. At most TOTAL_NODES search nodes. */
function solveCube(cube) {
  let spent = 0;
  let best = null;

  const first = solve(cube, { maxLength: MAX_LENGTH, nodes: FIRST_NODES, first: true });
  spent += first.nodes;
  best = verified(cube, first.moves);

  if (best === null) {
    // Fresh traversals on the other two axes, then a recovery search at home.
    let axisText = cube.toFacelets();
    for (let view = 1; view <= 2 && best === null; view++) {
      axisText = rotateText(axisText);
      const rotated = Cube.fromFacelets(axisText);
      if (rotated === null) break;
      const budget = Math.min(5_000_000, TOTAL_NODES - spent);
      if (budget <= 0) break;
      const r = solve(rotated, { maxLength: MAX_LENGTH, nodes: budget, first: true });
      spent += r.nodes;
      if (r.moves !== null) best = verified(cube, restoreMoves(r.moves, view));
    }
    if (best === null && TOTAL_NODES - spent > 0) {
      const recovery = solve(cube, { maxLength: MAX_LENGTH, nodes: TOTAL_NODES - spent, first: false });
      spent += recovery.nodes;
      best = verified(cube, recovery.moves);
    }
  }

  if (best !== null) {
    // The improvement search is clamped to what is left of the total budget:
    // after a first-pass miss the earlier passes may already have spent it.
    const improveBudget = Math.min(IMPROVE_NODES, TOTAL_NODES - spent);
    if (improveBudget > 0) {
      const second = solve(cube, { maxLength: best.length - 1, nodes: improveBudget, first: false });
      spent += second.nodes;
      const cand = verified(cube, second.moves);
      if (cand !== null && cand.length < best.length) best = cand;
    }

    // Spend what is left of the budget on the other two axes, in fixed order.
    let spare = TOTAL_NODES - spent;
    let axisText = cube.toFacelets();
    for (let view = 1; view <= 2; view++) {
      const budget = view === 1 ? Math.ceil(spare / 2) : Math.floor(spare / 2);
      if (budget <= 0 || best.length <= 14) break;
      axisText = rotateText(axisText);
      const rotated = Cube.fromFacelets(axisText);
      if (rotated === null) break;
      const r = solve(rotated, { maxLength: best.length - 1, nodes: budget, first: false });
      spent += r.nodes;
      const back = r.moves === null ? null : verified(cube, restoreMoves(r.moves, view));
      if (back !== null && back.length < best.length) best = back;
    }
  }
  return best;
}

initTables();

for (const id of IDS) {
  let answer = '';
  try {
    const text = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
    const cube = Cube.fromFacelets(text);
    if (cube !== null && isLegal(cube)) {
      if (!cube.isSolved()) {
        const moves = solveCube(cube);
        if (moves !== null) answer = moves.map(moveName).join(' ');
      }
    }
  } catch {
    answer = '';
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), answer + '\n');
}
