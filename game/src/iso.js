// The isometric camera. One lattice point lands on one screen point, and the mouse finds the
// block under it by hitting the three faces of every visible cube, nearest first.
//
// A cube's silhouette is a hexagon: a diamond for its top and two parallelograms for the faces
// turned toward the sky (+x on the right, +y on the left).
import { ISO } from './config.js';

/** Lattice point to screen point. */
export function project(x, y, z) {
  return {
    sx: (x - y) * ISO.hw + ISO.ox,
    sy: (x + y) * ISO.hh - z * ISO.hz + ISO.oy,
  };
}

/**
 * The seven screen points of the cube at (x, y, z): T top, R right, B bottom, L left, and the
 * three below them (BR, BB, BL) where the side faces meet the ground.
 */
export function cubePoints(x, y, z) {
  const { hw, hh, hz, ox, oy } = ISO;
  const sx = (x - y) * hw + ox;
  const sy = (x + y) * hh - (z + 1) * hz + oy;
  return {
    T: [sx, sy],
    R: [sx + hw, sy + hh],
    B: [sx, sy + 2 * hh],
    L: [sx - hw, sy + hh],
    BR: [sx + hw, sy + hh + hz],
    BB: [sx, sy + 2 * hh + hz],
    BL: [sx - hw, sy + hh + hz],
  };
}

/** The cube's six screen points as one closed path, for outlines and hit tests. */
export function cubeOutline(p) {
  return [p.T, p.R, p.BR, p.BB, p.BL, p.L, p.B];
}

/** Is (px, py) inside the convex quad a, b, c, d? */
function inQuad(px, py, a, b, c, d) {
  const pts = [a, b, c, d];
  let sign = 0;
  for (let i = 0; i < 4; i += 1) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % 4];
    const cross = (x2 - x1) * (py - y1) - (y2 - y1) * (px - x1);
    if (cross === 0) continue;
    const s = cross > 0 ? 1 : -1;
    if (sign === 0) sign = s;
    else if (s !== sign) return false;
  }
  return true;
}

/**
 * The cell under a screen point: the nearest visible cube face that holds it, with the face
 * named by the direction a block would be built against ('top', 'right' or 'left').
 */
export function pickCell(world, px, py) {
  const cells = world.visibleCells();
  for (let i = cells.length - 1; i >= 0; i -= 1) {
    const { x, y, z } = world.decode(cells[i]);
    const p = cubePoints(x, y, z);
    if (inQuad(px, py, p.T, p.R, p.B, p.L)) return { x, y, z, face: 'top' };
    if (inQuad(px, py, p.R, p.BR, p.BB, p.B)) return { x, y, z, face: 'right' };
    if (inQuad(px, py, p.L, p.BL, p.BB, p.B)) return { x, y, z, face: 'left' };
  }
  return null;
}

/** The empty cell a block placed against `face` of a cell would fill. */
export function neighbourOf(cell) {
  if (cell.face === 'top') return { x: cell.x, y: cell.y, z: cell.z + 1 };
  if (cell.face === 'right') return { x: cell.x + 1, y: cell.y, z: cell.z };
  return { x: cell.x, y: cell.y + 1, z: cell.z };
}
