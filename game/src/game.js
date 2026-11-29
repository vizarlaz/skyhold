// The rules of a run: the island, the climber, the blocks carried, the tower that climbs toward
// the Sky Crystal, the rim that gives way underfoot, and the two ways a run can end.
import {
  AIR, BLOCKS, CLOUD, CRUMBLE_FIRST, CRUMBLE_MIN, CRYSTAL_RISE, GOAL, ISLAND, PLACEABLE,
  PLAYER, START_BLOCKS,
} from './config.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { createEffects } from './effects.js';
import { neighbourOf, pickCell, project } from './iso.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

const DIG_COOLDOWN = 0.13;

export function createGame(random, hooks = {}) {
  const world = createWorld(random);
  const player = createPlayer(world);
  const effects = createEffects(random);
  const placed = [];

  /** The crystal floats over the island's middle, GOAL blocks above the meadow. */
  const crystal = { x: ISLAND.cx + 0.5, y: ISLAND.cy + 0.5, z: ISLAND.surface + CRYSTAL_RISE };

  const run = {
    mode: MODE_TITLE,
    time: 0,
    tower: 0,
    score: 0,
    dug: 0,
    built: 0,
    crumbles: 0,
    slot: 3,
    blocks: { [CLOUD]: START_BLOCKS },
    cooldown: 0,
    crumbleIn: CRUMBLE_FIRST,
    island: 1,
    target: null,
    ghost: null,
    pickup: { name: '', age: 99 },
    message: '',
    best: 0,
  };

  const sound = (name) => hooks.sound?.(name);

  function reset() {
    world.generate();
    effects.clear();
    placed.length = 0;
    player.spawn(ISLAND.cx + 0.5, ISLAND.cy + 0.5);
    Object.assign(run, {
      mode: MODE_TITLE,
      time: 0,
      tower: 0,
      score: 0,
      dug: 0,
      built: 0,
      crumbles: 0,
      slot: 3,
      blocks: { [CLOUD]: START_BLOCKS },
      cooldown: 0,
      crumbleIn: CRUMBLE_FIRST,
      island: world.islandShare(),
      target: null,
      ghost: null,
      pickup: { name: '', age: 99 },
      message: '',
    });
  }

  /** How tall the climber's tower stands, and what it is worth. */
  function recount() {
    for (let i = placed.length - 1; i >= 0; i -= 1) {
      const p = placed[i];
      if (world.get(p.x, p.y, p.z) === AIR) placed.splice(i, 1);
    }
    let top = 0;
    for (let i = 0; i < placed.length; i += 1) {
      // The meadow's own blocks are cells 0..surface; a block standing in cell `surface + 1`
      // is the first of the tower.
      top = Math.max(top, placed[i].z - ISLAND.surface);
    }
    run.tower = top;
    run.score = run.dug * 5 + run.tower * 20 + (run.mode === MODE_WON ? 150 : 0);
    run.island = world.islandShare();
  }

  /** Break the cell under the cursor. The block leaves the lattice for good. */
  function dig() {
    const cell = run.target;
    if (cell === null) return false;
    if (!player.reaches(cell.x, cell.y, cell.z)) return false;
    const result = world.dig(cell.x, cell.y, cell.z);
    if (result === null) return false;
    run.dug += 1;
    run.blocks[result.id] = (run.blocks[result.id] ?? 0) + 1;
    run.pickup = { name: BLOCKS[result.id].name, age: 0 };
    const p = project(cell.x + 0.5, cell.y + 0.5, cell.z + 0.5);
    effects.fly(cell.x, cell.y, cell.z, result.id);
    effects.burst(p.sx, p.sy, 12);
    for (let i = 0; i < result.loose.length; i += 1) {
      const l = result.loose[i];
      effects.fly(l.x, l.y, l.z, l.id, { delay: 0.08 + i * 0.035 });
    }
    sound(result.loose.length > 0 ? 'detach' : 'break');
    recount();
    return true;
  }

  /** Build against the face under the cursor, from the blocks the hotbar holds. */
  function place() {
    if (run.ghost === null) return false;
    const id = PLACEABLE[run.slot];
    if ((run.blocks[id] ?? 0) <= 0) {
      sound('deny');
      return false;
    }
    const { x, y, z } = run.ghost;
    if (!player.reaches(x, y, z) || player.overlaps(x, y, z)) return false;
    if (!world.place(x, y, z, id)) return false;
    run.blocks[id] -= 1;
    run.built += 1;
    placed.push({ x, y, z });
    const p = project(x + 0.5, y + 0.5, z + 0.5);
    effects.burst(p.sx, p.sy, 6);
    sound('place');
    recount();
    return true;
  }

  /** The rim lets go of one block. */
  function crumble() {
    const result = world.crumble(player.body.x, player.body.y);
    if (result === null) return;
    run.crumbles += 1;
    const p = project(result.x + 0.5, result.y + 0.5, result.z + 0.5);
    effects.fly(result.x, result.y, result.z, result.id);
    effects.burst(p.sx, p.sy, 10);
    for (let i = 0; i < result.loose.length; i += 1) {
      const l = result.loose[i];
      effects.fly(l.x, l.y, l.z, l.id, { delay: 0.1 + i * 0.04 });
    }
    sound('crumble');
    recount();
  }

  /** Set a block without the reach check, for staging a scene: shots and tests use it. */
  function build(x, y, z, id = CLOUD) {
    if (!world.place(x, y, z, id)) return false;
    placed.push({ x, y, z });
    recount();
    return true;
  }

  function head() {
    return { x: player.body.x, y: player.body.y, z: player.body.z + PLAYER.height };
  }

  /** The tower is high enough and the climber is at the crystal: the run is won. */
  function checkWin() {
    if (run.tower < GOAL) return;
    const h = head();
    if (Math.hypot(crystal.x - h.x, crystal.y - h.y, crystal.z - h.z) > 3.2) return;
    run.mode = MODE_WON;
    run.message = 'The crystal answers';
    const p = project(crystal.x, crystal.y, crystal.z);
    effects.burst(p.sx, p.sy, 46);
    for (let i = 0; i < 10; i += 1) {
      effects.fly(crystal.x - 0.5 + i * 0.12, crystal.y - 0.5, crystal.z - 1, CLOUD, { delay: i * 0.05 });
    }
    recount();
    sound('win');
  }

  /** One step of play. `input` is the frame's controls. */
  function step(dt, input) {
    if (run.mode !== MODE_PLAY) {
      effects.update(dt, project);
      return;
    }
    run.time += dt;
    run.cooldown = Math.max(0, run.cooldown - dt);
    run.pickup.age += dt;

    player.update(dt, input.mx, input.my, input.jump);
    effects.update(dt, project);

    run.crumbleIn -= dt;
    if (run.crumbleIn <= 0) {
      run.crumbleIn = Math.max(CRUMBLE_MIN, CRUMBLE_FIRST - run.time * 0.02);
      crumble();
    }

    const target = pickCell(world, input.mouse.x, input.mouse.y);
    run.target = target;
    run.ghost = target === null ? null : neighbourOf(target);

    if (input.slot >= 0) run.slot = input.slot;
    if (run.cooldown <= 0) {
      if (input.dig) {
        if (dig()) run.cooldown = DIG_COOLDOWN;
      } else if (input.place) {
        if (place()) run.cooldown = DIG_COOLDOWN;
      }
    }

    if (player.body.z < -3) {
      run.mode = MODE_LOST;
      run.message = 'The sky took you';
      sound('lose');
      return;
    }
    checkWin();
  }

  reset();
  return { world, player, run, crystal, effects, reset, step, dig, place, crumble, build, recount };
}
