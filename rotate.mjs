// Whole-cube rotations, so the two-phase search can run on each of its three
// axes in turn: which pair of faces is the phase-2 axis (U/D) decides which
// moves are available in phase two, so the same cube can have a shorter
// solution from another view.
//
// A facelet is located by its face's outward normal plus its row and column
// offsets (down and right as the face is seen from outside, U up; F at the
// bottom of U's picture and at the top of D's). The rotation is the cyclic
// permutation (x, y, z) -> (y, z, x), a 120-degree turn about the (1,1,1)
// diagonal: it cycles the faces U -> R -> F -> U and D -> L -> B -> D, so one,
// two, or three applications present the three phase-2 axes (U/D), (F/B),
// (R/L) in turn. A sticker moves to the rotated position and its colour is
// relabelled by the same face cycle, which keeps the centres standard, so the
// rotated string still parses with Cube.fromFacelets. A move maps back through
// the inverse cycle with its power unchanged: a rotation preserves clockwise
// as seen from outside the face.
import { FACES } from './cube.mjs';

const NORMALS = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
const DOWN = [[0, 0, 1], [0, -1, 0], [0, -1, 0], [0, 0, -1], [0, -1, 0], [0, -1, 0]];
const RIGHT = [[1, 0, 0], [0, 0, -1], [1, 0, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0]];

const rot = ([x, y, z]) => [y, z, x];
const keyOf = (normal, pos) => normal.join(',') + ':' + pos.join(',');

// The 54 facelet sites: [normal, position] for each index of the facelet string.
const SITES = Array.from({ length: 54 }, (_, index) => {
  const face = (index / 9) | 0;
  const row = (((index % 9) / 3) | 0) - 1;
  const col = (index % 3) - 1;
  return [
    NORMALS[face],
    NORMALS[face].map((v, c) => v + row * DOWN[face][c] + col * RIGHT[face][c]),
  ];
});
const LOOKUP = new Map(SITES.map(([normal, pos], index) => [keyOf(normal, pos), index]));

// positions[i]: where the sticker at facelet i moves to under one rotation.
const POSITIONS = SITES.map(([normal, pos]) => LOOKUP.get(keyOf(rot(normal), rot(pos))));
// faces[i]: where face i moves to under one rotation.
const FACES_TO = NORMALS.map((normal) => NORMALS.findIndex((n) => n.join(',') === rot(normal).join(',')));

/** The facelet string of the cube rotated once. Applying it three times returns the input. */
export function rotateText(text) {
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[POSITIONS[i]] = FACES[FACES_TO[FACES.indexOf(text[i])]];
  return out.join('');
}

/** One move number mapped through one rotation (same power, face relabelled). */
export const rotateMove = (move) => FACES_TO[(move / 3) | 0] * 3 + (move % 3);

/**
 * Moves found on the cube after `view` rotations, mapped back to the original
 * cube: the inverse cycle, applied view times.
 */
export function restoreMoves(moves, view) {
  return moves.map((move) => {
    let m = move;
    for (let k = 0; k < (3 - view) % 3; k++) m = rotateMove(m);
    return m;
  });
}
