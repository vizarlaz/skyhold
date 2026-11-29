// The sky lattice: an island generated from a seed, reading and writing cells, the painting
// order the isometric view draws in, and the twist that rules it.
//
// The twist: gravity is backwards for anything the island no longer holds. A solid cell belongs
// to the island only when a chain of solid neighbours joins it to the Corestone under the
// meadow; the moment that chain is cut, the cell is loose, and loose things fall up into the sky
// and are gone. Digging the root out from under a ledge does not drop the ledge on you: the whole
// ledge lifts off and leaves. The Corestone itself is never loose and never breaks.
import { AIR, BLOCKS, CLOUD, CORE, EARTH, GRASS, ISLAND, MOSS, STONE, WORLD } from './config.js';

const TAU = Math.PI * 2;
const NEIGHBOURS = [
  [1, 0, 0], [-1, 0, 0],
  [0, 1, 0], [0, -1, 0],
  [0, 0, 1], [0, 0, -1],
];

export function createWorld(random) {
  const W = WORLD.x;
  const D = WORLD.y;
  const H = WORLD.z;
  const cells = new Uint8Array(W * D * H);

  const at = (x, y, z) => (z * D + y) * W + x;
  const inside = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < W && y < D && z < H;
  const get = (x, y, z) => (inside(x, y, z) ? cells[at(x, y, z)] : AIR);
  const solid = (x, y, z) => BLOCKS[get(x, y, z)].solid;

  let version = 0;
  let visible = null;
  let footprint = { taken: 0, of: 1 };

  /** The cells in the order the isometric view paints them: back to front, x + y + z. */
  const order = new Int32Array(W * D * H);
  for (let i = 0; i < order.length; i += 1) order[i] = i;
  const depth = (i) => {
    const z = (i / (W * D)) | 0;
    const rest = i - z * W * D;
    const y = (rest / W) | 0;
    return (rest - y * W) + y + z;
  };
  order.sort((a, b) => depth(a) - depth(b));

  const decode = (i) => {
    const z = (i / (W * D)) | 0;
    const rest = i - z * W * D;
    const y = (rest / W) | 0;
    return { x: rest - y * W, y, z };
  };

  function touch() {
    version += 1;
    visible = null;
  }

  // ---- generation ------------------------------------------------------------------------

  const wobble = [random() * TAU, random() * TAU, random() * TAU];

  /** The island's rim at an angle: a circle nudged by three slow waves, so no two islands match. */
  function rimAt(angle) {
    const r = ISLAND.radius;
    return r * (1
      + 0.09 * Math.sin(3 * angle + wobble[0])
      + 0.055 * Math.sin(5 * angle + wobble[1])
      + 0.03 * Math.sin(7 * angle + wobble[2]));
  }

  function topAt(x, y) {
    if (x < 0 || y < 0 || x >= W || y >= D) return -1;
    for (let z = H - 1; z >= 0; z -= 1) if (cells[at(x, y, z)] !== AIR) return z;
    return -1;
  }

  function generate() {
    cells.fill(AIR);
    const cx = ISLAND.cx + 0.5;
    const cy = ISLAND.cy + 0.5;

    for (let y = 0; y < D; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const dist = Math.hypot(dx, dy);
        const edge = rimAt(Math.atan2(dy, dx));
        if (dist > edge) continue;
        const t = dist / edge;
        // The meadow dips in wide benches, then drops a step at the rim, over a rock that thins
        // to a single block at its edge and hangs in jagged lobes underneath.
        const bench = Math.sin(dx * 0.62 + wobble[0]) * Math.cos(dy * 0.58 + wobble[1]);
        let top = ISLAND.surface - (bench > 0.42 ? 1 : 0);
        if (t > 0.84) top -= 1;
        const thick = 1 + Math.round((1 - t) * 8);
        const lobe = Math.round(Math.sin(x * 1.9 + y * 2.7 + wobble[2]) * 0.9);
        const bottom = Math.max(1, Math.min(top, top - thick + 1 + lobe));
        for (let z = bottom; z <= top; z += 1) {
          const d = top - z;
          cells[at(x, y, z)] = d === 0 ? GRASS : d <= 2 ? EARTH : STONE;
        }
      }
    }

    // The anchor: one Corestone at the island's lowest point, with an unbroken shaft of rock up
    // through the middle of the island, so the island always hangs from it.
    const coreTop = topAt(ISLAND.cx, ISLAND.cy);
    for (let z = 0; z <= coreTop; z += 1) {
      if (cells[at(ISLAND.cx, ISLAND.cy, z)] === AIR) cells[at(ISLAND.cx, ISLAND.cy, z)] = STONE;
    }
    cells[at(ISLAND.cx, ISLAND.cy, ISLAND.core)] = CORE;

    // Roots hanging from the underside, a few tipped with Glowmoss, for a silhouette in the sky.
    for (let root = 0; root < 8; root += 1) {
      const rx = ISLAND.cx + Math.round((random() - 0.5) * 11);
      const ry = ISLAND.cy + Math.round((random() - 0.5) * 11);
      let low = -1;
      for (let scan = 0; scan < H; scan += 1) if (get(rx, ry, scan) !== AIR) { low = scan; break; }
      if (low <= 0) continue;
      const length = Math.min(low, 1 + Math.floor(random() * 3));
      for (let i = 1; i <= length; i += 1) {
        cells[at(rx, ry, low - i)] = i === length ? MOSS : STONE;
      }
    }

    // Patches of Glowmoss on the meadow, and a few Cloudstone boulders to climb.
    for (let patch = 0; patch < 5; patch += 1) {
      const px = ISLAND.cx + Math.round((random() - 0.5) * 13);
      const py = ISLAND.cy + Math.round((random() - 0.5) * 13);
      const level = topAt(px, py);
      if (level < 0) continue;
      for (let dy = -2; dy <= 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          if (dx * dx + dy * dy > 4) continue;
          const x = px + dx;
          const y = py + dy;
          if (topAt(x, y) !== level) continue;
          if (get(x, y, level) !== GRASS) continue;
          cells[at(x, y, level)] = MOSS;
        }
      }
    }
    // Bare Root Earth shelves, so the meadow is not one green sheet.
    for (let patch = 0; patch < 6; patch += 1) {
      const px = ISLAND.cx + Math.round((random() - 0.5) * 13);
      const py = ISLAND.cy + Math.round((random() - 0.5) * 13);
      const level = topAt(px, py);
      if (level < 0) continue;
      for (let dy = -2; dy <= 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          if (dx * dx + dy * dy > 4) continue;
          const x = px + dx;
          const y = py + dy;
          if (topAt(x, y) !== level || get(x, y, level) !== GRASS) continue;
          cells[at(x, y, level)] = EARTH;
        }
      }
    }

    // Low mounds of earth and grass, two blocks of relief for the eye and the climb.
    for (let mound = 0; mound < 3; mound += 1) {
      const px = ISLAND.cx + Math.round((random() - 0.5) * 9);
      const py = ISLAND.cy + Math.round((random() - 0.5) * 9);
      const level = topAt(px, py);
      if (level < 0 || level >= H - 3) continue;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx * dx + dy * dy > 2) continue;
          const x = px + dx;
          const y = py + dy;
          if (topAt(x, y) !== level) continue;
          cells[at(x, y, level + 1)] = dx === 0 && dy === 0 ? MOSS : GRASS;
          if (dx === 0 && dy === 0) cells[at(x, y, level + 2)] = GRASS;
        }
      }
    }

    for (let rock = 0; rock < 4; rock += 1) {
      const x = ISLAND.cx + Math.round((random() - 0.5) * 11);
      const y = ISLAND.cy + Math.round((random() - 0.5) * 11);
      const level = topAt(x, y);
      if (level < 0 || level >= H - 2) continue;
      cells[at(x, y, level + 1)] = CLOUD;
    }

    touch();
    footprint = { taken: countColumns(), of: countColumns() };
  }

  function countColumns() {
    let n = 0;
    for (let x = 0; x < W; x += 1) for (let y = 0; y < D; y += 1) if (topAt(x, y) >= 0) n += 1;
    return n;
  }

  // ---- the twist -------------------------------------------------------------------------

  /** Every solid cell joined to the Corestone; the rest are loose and about to leave. */
  function reachable() {
    const seen = new Uint8Array(cells.length);
    const seed = at(ISLAND.cx, ISLAND.cy, ISLAND.core);
    const queue = [seed];
    seen[seed] = 1;
    while (queue.length > 0) {
      const { x, y, z } = decode(queue.pop());
      for (let n = 0; n < NEIGHBOURS.length; n += 1) {
        const nx = x + NEIGHBOURS[n][0];
        const ny = y + NEIGHBOURS[n][1];
        const nz = z + NEIGHBOURS[n][2];
        if (!inside(nx, ny, nz)) continue;
        const j = at(nx, ny, nz);
        if (seen[j] === 1 || cells[j] === AIR) continue;
        seen[j] = 1;
        queue.push(j);
      }
    }
    return seen;
  }

  /** Take every loose cell out of the lattice and hand it back, so the view can watch it rise. */
  function detach() {
    const held = reachable();
    const loose = [];
    for (let i = 0; i < cells.length; i += 1) {
      if (cells[i] === AIR || held[i] === 1) continue;
      const cell = decode(i);
      loose.push({ x: cell.x, y: cell.y, z: cell.z, id: cells[i] });
      cells[i] = AIR;
    }
    if (loose.length > 0) touch();
    return loose;
  }

  // ---- edits -----------------------------------------------------------------------------

  /** Break a cell. Returns the block that was there and everything the cut set loose. */
  function dig(x, y, z) {
    const id = get(x, y, z);
    if (!inside(x, y, z) || id === AIR || id === CORE) return null;
    cells[at(x, y, z)] = AIR;
    touch();
    return { id, loose: detach() };
  }

  /** Set a block in an empty cell; false when the cell is taken or outside the sky. */
  function place(x, y, z, id) {
    if (!inside(x, y, z) || get(x, y, z) !== AIR) return false;
    cells[at(x, y, z)] = id;
    touch();
    return true;
  }

  /**
   * The rim gives way: take the top block of a boundary column, preferring the outermost, and
   * skip the column the climber stands on. Returns the block that left, or null.
   */
  function crumble(avoidX, avoidY) {
    const cx = ISLAND.cx + 0.5;
    const cy = ISLAND.cy + 0.5;
    const candidates = [];
    for (let x = 0; x < W; x += 1) {
      for (let y = 0; y < D; y += 1) {
        const top = topAt(x, y);
        if (top < 0) continue;
        if (Math.abs(x + 0.5 - avoidX) < 1.1 && Math.abs(y + 0.5 - avoidY) < 1.1) continue;
        let edge = false;
        for (let n = 0; n < 4; n += 1) {
          const nx = x + NEIGHBOURS[n][0];
          const ny = y + NEIGHBOURS[n][1];
          if (!inside(nx, ny, top)) { edge = true; break; }
          if (topAt(nx, ny) < top) { edge = true; break; }
        }
        if (!edge) continue;
        candidates.push({ x, y, z: top, far: Math.hypot(x + 0.5 - cx, y + 0.5 - cy) });
      }
    }
    if (candidates.length === 0) return null;
    // Sample a few and take the farthest from the centre, so the meadow shrinks from its rim.
    let best = null;
    for (let i = 0; i < 8; i += 1) {
      const c = candidates[Math.floor(random() * candidates.length)];
      if (best === null || c.far > best.far) best = c;
    }
    const id = get(best.x, best.y, best.z);
    if (id === CORE) return null;
    cells[at(best.x, best.y, best.z)] = AIR;
    touch();
    footprint.taken = countColumns();
    const loose = detach();
    return { x: best.x, y: best.y, z: best.z, id, loose };
  }

  // ---- what the view asks for ------------------------------------------------------------

  /** Solid cells with an open face, in painting order. Cached until the lattice changes. */
  function visibleCells() {
    if (visible !== null) return visible;
    const out = [];
    for (let i = 0; i < order.length; i += 1) {
      const cell = order[i];
      if (cells[cell] === AIR) continue;
      const { x, y, z } = decode(cell);
      if (solid(x, y, z + 1) && solid(x + 1, y, z) && solid(x - 1, y, z)
        && solid(x, y + 1, z) && solid(x, y - 1, z) && solid(x, y, z - 1)) continue;
      out.push(cell);
    }
    visible = out;
    return out;
  }

  function islandShare() {
    return footprint.of > 0 ? footprint.taken / footprint.of : 0;
  }

  generate();

  return {
    get, solid, dig, place, crumble, topAt, visibleCells, decode, generate, islandShare,
    get version() { return version; },
    width: W, height: D, depth: H,
  };
}
