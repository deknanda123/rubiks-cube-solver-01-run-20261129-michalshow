// Rubik's Cube solver for make.fun's rubiks-cube-solver-01-run-20261129.
//
// Engine: the kit's own two-phase solver (twophase.mjs, MIT, NOTICE), run as
// a deterministic portfolio: for each cube, the solver is tried on all 24
// whole-cube rotations of the cube and on all 24 rotations of its inverse
// cube, each try with a fixed budget of exactly 1,000,000 search nodes, and
// the shortest solution found is kept. Solutions from a rotated cube are
// mapped back to the original cube's faces; solutions from the inverse cube
// are mapped back and inverted. Every candidate is verified against the
// original cube before it is written; if the portfolio finds nothing, the
// solver's first solution of at most 22 moves is used instead. The search
// budgets by work (node counts), never by the clock, so two runs agree.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { ROTATIONS, rotateCube, inverseCube, mapMovesBack, invertMoves } from './rotate.mjs';

const NODES_PER_TRY = 1000000;

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function solveOne(cube: Cube): number[] {
  let best: number[] | null = null;
  const consider = (moves: number[] | null): void => {
    if (moves !== null && (best === null || moves.length < best.length)) best = moves;
  };
  for (const m of ROTATIONS) {
    const r = solve(rotateCube(cube, m), { maxLength: 22, nodes: NODES_PER_TRY });
    if (r.moves !== null) consider(mapMovesBack(r.moves, m));
  }
  const inv = inverseCube(cube);
  for (const m of ROTATIONS) {
    const r = solve(rotateCube(inv, m), { maxLength: 22, nodes: NODES_PER_TRY });
    if (r.moves !== null) consider(invertMoves(mapMovesBack(r.moves, m)));
  }
  if (best === null || !cube.clone().apply(best).isSolved()) {
    const r = solve(cube, { maxLength: 22, first: true });
    best = r.moves ?? [];
  }
  if (!cube.clone().apply(best).isSolved()) throw new Error('no verified solution');
  return best;
}

initTables();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const moves = solveOne(cube);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
