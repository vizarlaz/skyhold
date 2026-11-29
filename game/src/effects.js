// Everything that moves after the lattice has already changed: the blocks the twist takes (they
// rise with a trail of sparks and fade), the burst of grit where a block was, and the ring that
// says a thing happened. Pure state, no drawing: the view reads these lists.
import { FLY_LIFE } from './config.js';

export function createEffects(random) {
  const flyers = [];
  const sparks = [];
  const rings = [];

  /** Send a block up into the sky; it is already gone from the lattice. */
  function fly(x, y, z, id, options = {}) {
    flyers.push({
      x: x + 0.5,
      y: y + 0.5,
      z: z + 0.35,
      id,
      age: -(options.delay ?? 0),
      life: options.life ?? FLY_LIFE,
      driftX: (random() - 0.5) * 1.1,
      driftY: (random() - 0.5) * 1.1,
      sway: random() * Math.PI * 2,
      size: options.size ?? 1,
      trail: [],
    });
  }

  /** A puff of sparks and a ring at a lattice point, in screen space. */
  function burst(sx, sy, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const speed = 25 + random() * 95;
      sparks.push({
        x: sx + (random() - 0.5) * 10,
        y: sy + (random() - 0.5) * 8,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.6 - 30,
        age: 0,
        life: 0.35 + random() * 0.45,
        size: 1 + random() * 2.2,
      });
    }
    rings.push({ x: sx, y: sy, age: 0, life: 0.42 });
  }

  /**
   * Advance everything by dt. `project` turns a lattice point into a screen point, which is where
   * a rising block's sparks are born; `hueShift` tints the sky's sparks for the crystal.
   */
  function update(dt, project) {
    for (let i = flyers.length - 1; i >= 0; i -= 1) {
      const f = flyers[i];
      f.age += dt;
      if (f.age < 0) continue;
      const t = Math.min(1, f.age / f.life);
      // Backwards gravity: the higher it climbs, the faster it goes.
      f.z += (3.6 + t * 19) * dt;
      f.x += f.driftX * dt;
      f.y += f.driftY * dt;
      const p = project(f.x, f.y, f.z);
      f.screen = p;
      f.trail.push({ x: p.sx, y: p.sy, age: 0 });
      if (f.trail.length > 40) f.trail.shift();
      for (let k = 0; k < f.trail.length; k += 1) f.trail[k].age += dt;
      if (t < 0.85) {
        for (let s = 0; s < 2; s += 1) {
          sparks.push({
            x: p.sx + (random() - 0.5) * 20,
            y: p.sy + (random() - 0.5) * 16,
            vx: (random() - 0.5) * 26,
            vy: 18 + random() * 46,
            age: 0,
            life: 0.4 + random() * 0.5,
            size: 1 + random() * 2.4,
          });
        }
      }
      if (f.age >= f.life) flyers.splice(i, 1);
    }

    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const s = sparks[i];
      s.age += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy -= 26 * dt;
      s.vx *= 1 - 1.6 * dt;
      if (s.age >= s.life) sparks.splice(i, 1);
    }

    for (let i = rings.length - 1; i >= 0; i -= 1) {
      rings[i].age += dt;
      if (rings[i].age >= rings[i].life) rings.splice(i, 1);
    }
  }

  function clear() {
    flyers.length = 0;
    sparks.length = 0;
    rings.length = 0;
  }

  return { flyers, sparks, rings, fly, burst, update, clear };
}
