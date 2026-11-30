// Whole-cube rotations and the inverse cube, written for this entry.
//
// A rotation is a 3x3 signed permutation matrix with determinant +1 (24 of
// them). Coordinates: x right, y up, z toward the viewer of F. Facelet
// positions follow Kociemba's order (faces U, R, F, D, L, B, nine facelets
// each, row-major as seen from outside with U up for R, F, L, B, F at the
// bottom of U's picture and F at the top of D's):
//   U: (col-1,  1, row-1)   R: ( 1, 1-row, 1-col)   F: (col-1, 1-row,  1)
//   D: (col-1, -1, 1-row)   L: (-1, 1-row, col-1)   B: (1-col, 1-row, -1)
// A sticker at position p with normal n moves to R*p with normal R*n; its
// colour letter f relabels to the face whose normal is R*(normal of f).
// A move on the rotated cube with face f' is the move on face R^-1(f') of
// the original cube, same power. Pure: reads nothing but its arguments.

import { Cube, FACES } from './cube.mjs';

const FACE_NORMAL = [
  [0, 1, 0], // U
  [1, 0, 0], // R
  [0, 0, 1], // F
  [0, -1, 0], // D
  [-1, 0, 0], // L
  [0, 0, -1], // B
];

function faceletPos(face, row, col) {
  switch (face) {
    case 0: return [col - 1, 1, row - 1]; // U
    case 1: return [1, 1 - row, 1 - col]; // R
    case 2: return [col - 1, 1 - row, 1]; // F
    case 3: return [col - 1, -1, 1 - row]; // D
    case 4: return [-1, 1 - row, col - 1]; // L
    default: return [1 - col, 1 - row, -1]; // B
  }
}

const POS = new Array(54);
const NRM = new Array(54);
const INDEX_OF = new Map();
for (let f = 0; f < 6; f++) {
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const i = 9 * f + 3 * r + c;
      POS[i] = faceletPos(f, r, c);
      NRM[i] = FACE_NORMAL[f];
      INDEX_OF.set(POS[i] + '|' + NRM[i], i);
    }
  }
}

const faceIndexOfNormal = (n) => FACE_NORMAL.findIndex((m) => m[0] === n[0] && m[1] === n[1] && m[2] === n[2]);

const applyMat = (m, v) => [
  m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
  m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
  m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
];

const transpose = (m) => [
  [m[0][0], m[1][0], m[2][0]],
  [m[0][1], m[1][1], m[2][1]],
  [m[0][2], m[1][2], m[2][2]],
];

const det3 = (m) =>
  m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
  m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
  m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);

/** The 24 rotations of the cube, in a fixed order. */
export const ROTATIONS = (() => {
  const out = [];
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const p of perms) {
    for (let s = 0; s < 8; s++) {
      const signs = [s & 1 ? -1 : 1, s & 2 ? -1 : 1, s & 4 ? -1 : 1];
      const m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      for (let i = 0; i < 3; i++) m[i][p[i]] = signs[i];
      if (det3(m) === 1) out.push(m);
    }
  }
  return out;
})();

/** The facelet string of the cube after physically rotating it by matrix m. */
export function rotateFacelets(s, m) {
  const inv = transpose(m);
  const out = new Array(54);
  for (let j = 0; j < 54; j++) {
    const srcPos = applyMat(inv, POS[j]);
    const srcNrm = applyMat(inv, NRM[j]);
    const i = INDEX_OF.get(srcPos + '|' + srcNrm);
    const f = FACES.indexOf(s[i]);
    out[j] = FACES[faceIndexOfNormal(applyMat(m, FACE_NORMAL[f]))];
  }
  return out.join('');
}

/** The cube after physically rotating it by matrix m. */
export function rotateCube(cube, m) {
  return Cube.fromFacelets(rotateFacelets(cube.toFacelets(), m));
}

/** Map moves made on the cube rotated by m back to moves on the original cube. */
export function mapMovesBack(moves, m) {
  const inv = transpose(m);
  return moves.map((mv) => {
    const face = (mv / 3) | 0;
    const origFace = faceIndexOfNormal(applyMat(inv, FACE_NORMAL[face]));
    return origFace * 3 + (mv % 3);
  });
}

/** The inverse cube: cp/ep inverted, corner twist negated at the inverse position. */
export function inverseCube(cube) {
  const c = new Cube();
  for (let i = 0; i < 8; i++) {
    c.cp[cube.cp[i]] = i;
    c.co[cube.cp[i]] = (3 - cube.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    c.ep[cube.ep[i]] = i;
    c.eo[cube.ep[i]] = cube.eo[i];
  }
  return c;
}

/** Invert a move sequence: reverse the order, invert each move's power. */
export function invertMoves(moves) {
  return moves.map((mv) => ((mv / 3) | 0) * 3 + (mv % 3 === 1 ? 1 : 2 - (mv % 3))).reverse();
}
