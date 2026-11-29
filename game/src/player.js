// The climber: a small box that walks and jumps over the lattice, stopped by solid cells on each
// axis in turn, stepping up a single block so a terrace never stops it, and falling into the sky
// when there is nothing under it.
import { PLAYER } from './config.js';

export function createPlayer(world) {
  const body = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, onGround: false };

  function spawn(x, y) {
    body.x = x;
    body.y = y;
    // topAt is the meadow's topmost cell; the surface to stand on is the cell above it.
    body.z = world.topAt(Math.floor(x), Math.floor(y)) + 1.02;
    body.vx = 0;
    body.vy = 0;
    body.vz = 0;
    body.onGround = true;
  }

  /** Does the climber's box at these feet coordinates overlap a solid cell? */
  function hits(x, y, z) {
    const half = PLAYER.width / 2;
    const x0 = Math.floor(x - half + 1e-4);
    const x1 = Math.floor(x + half - 1e-4);
    const y0 = Math.floor(y - half + 1e-4);
    const y1 = Math.floor(y + half - 1e-4);
    const z0 = Math.floor(z + 1e-4);
    const z1 = Math.floor(z + PLAYER.height - 1e-4);
    for (let cz = z0; cz <= z1; cz += 1) {
      for (let cy = y0; cy <= y1; cy += 1) {
        for (let cx = x0; cx <= x1; cx += 1) if (world.solid(cx, cy, cz)) return true;
      }
    }
    return false;
  }

  /**
   * Advance one step. `mx` and `my` are the walk direction on the lattice's axes; `jump` is held.
   * Returns nothing; the caller reads `body`.
   */
  function update(dt, mx, my, jump) {
    const len = Math.hypot(mx, my) || 1;
    body.vx = (mx / len) * PLAYER.speed;
    body.vy = (my / len) * PLAYER.speed;
    if (jump && body.onGround) body.vz = PLAYER.jump;
    body.vz = Math.max(-38, body.vz - PLAYER.gravity * dt);

    let blocked = false;

    const nx = body.x + body.vx * dt;
    if (!hits(nx, body.y, body.z)) body.x = nx;
    else { body.vx = 0; blocked = true; }

    const ny = body.y + body.vy * dt;
    if (!hits(body.x, ny, body.z)) body.y = ny;
    else { body.vy = 0; blocked = true; }

    // One block of step-up: a terrace or a stair never needs a jump, a wall does.
    if (blocked && body.onGround && (mx !== 0 || my !== 0)) {
      const tryX = mx !== 0 ? body.x + Math.sign(body.vx || mx) * 0.02 : body.x;
      const tryY = my !== 0 ? body.y + Math.sign(body.vy || my) * 0.02 : body.y;
      if (!hits(tryX, tryY, body.z + 1.02)) {
        body.x = tryX;
        body.y = tryY;
        body.z += 1.02;
      }
    }

    const nz = body.z + body.vz * dt;
    body.onGround = false;
    if (!hits(body.x, body.y, nz)) {
      body.z = nz;
    } else if (body.vz <= 0) {
      body.z = Math.floor(nz) + 1;
      body.vz = 0;
      body.onGround = true;
    } else {
      body.vz = 0;
    }
  }

  /** Whether a cell's middle lies within the climber's reach of its eye. */
  function reaches(x, y, z) {
    const ex = body.x;
    const ey = body.y;
    const ez = body.z + PLAYER.height * 0.8;
    return Math.hypot(x + 0.5 - ex, y + 0.5 - ey, z + 0.5 - ez) <= PLAYER.reach;
  }

  /** Whether a cell overlaps the climber's box (no placing a block inside yourself). */
  function overlaps(x, y, z) {
    const half = PLAYER.width / 2;
    return x + 1 > body.x - half && x < body.x + half
      && y + 1 > body.y - half && y < body.y + half
      && z + 1 > body.z && z < body.z + PLAYER.height;
  }

  return { body, spawn, update, reaches, overlaps, hits };
}
