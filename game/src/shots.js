// The scenes behind the screenshots: ?shot=title|play|twist. Each one builds a real state with the
// real rules (blocks placed, blocks cut loose, the twist already in flight) and leaves the pointer
// resting on a block, so the frame is the game and not a mock-up.
import { CLOUD, EARTH, ISLAND, MOSS, STEP, VIEW } from './config.js';
import { MODE_LOST, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { project } from './iso.js';

/** Let the rising blocks and their sparks move on for a while. */
function settle(game, seconds) {
  for (let t = 0; t < seconds; t += STEP) game.effects.update(STEP, project);
}

/** Point the pointer at the middle of a cell's top face. */
function aimAt(mouse, world, x, y) {
  const p = project(x + 0.5, y + 0.5, world.topAt(x, y) + 1);
  mouse.x = p.sx;
  mouse.y = p.sy;
}

/** Build a column `h` blocks tall on whatever stands at (x, y); returns the top cell's height. */
function column(game, x, y, h, id = CLOUD) {
  const foot = game.world.topAt(x, y);
  for (let i = 1; i <= h; i += 1) game.build(x, y, foot + i, id);
  return foot + h;
}

/** Cut the top block out of a column, the way a click would. */
function cut(game, x, y) {
  const z = game.world.topAt(x, y);
  if (z < 0) return false;
  game.run.target = { x, y, z, face: 'top' };
  return game.dig();
}

/**
 * Stage `name` on `game` and return where the pointer should rest. A name this module does not
 * know is the title screen.
 */
export function stageShot(name, game) {
  game.reset();
  const mouse = { x: VIEW.width / 2, y: VIEW.height / 2 };
  if (name !== 'play' && name !== 'twist' && name !== 'win' && name !== 'fall') {
    game.run.mode = MODE_TITLE;
    return mouse;
  }

  const cx = ISLAND.cx;
  const cy = ISLAND.cy;
  game.run.mode = MODE_PLAY;
  game.run.blocks[CLOUD] = 16;

  if (name === 'win') {
    const topCell = column(game, cx, cy, 9);
    game.player.body.x = cx + 0.5;
    game.player.body.y = cy + 0.5;
    game.player.body.z = topCell + 1;
    game.run.time = 96;
    game.run.dug = 27;
    game.run.crumbles = 19;
    game.run.mode = MODE_WON;
    game.run.message = 'The crystal answers';
    game.recount();
    aimAt(mouse, game.world, cx + 3, cy + 1);
    return mouse;
  }

  if (name === 'fall') {
    game.player.body.x = cx + 2.5;
    game.player.body.y = cy + 1.5;
    game.player.body.z = 2;
    game.run.time = 71;
    game.run.dug = 11;
    game.run.crumbles = 9;
    game.run.mode = MODE_LOST;
    game.run.message = 'You stepped off the edge of the island.';
    game.recount();
    aimAt(mouse, game.world, cx + 3, cy + 1);
    return mouse;
  }

  if (name === 'play') {
    // A five-block column beside the crystal, with a step and a stub beside it, and the climber up.
    const topCell = column(game, cx + 1, cy + 1, 5);
    column(game, cx + 1, cy + 2, 2);
    column(game, cx - 1, cy + 1, 1);
    column(game, cx + 2, cy, 1);
    game.run.blocks[CLOUD] = 7;
    game.run.slot = 3;

    game.player.body.x = cx + 1.5;
    game.player.body.y = cy + 1.5;
    game.player.body.z = topCell + 1;

    // Two blocks dug out of the meadow: the holes, and the sparks still rising from them.
    cut(game, cx + 3, cy + 2);
    cut(game, cx + 3, cy + 3);
    game.run.target = null;
    game.effects.fly(cx + 2, cy - 2, ISLAND.surface, MOSS);

    settle(game, 0.62);
    game.run.time = 64;
    game.run.dug = 14;
    game.run.crumbles = 11;
    game.run.pickup = { name: 'Lumen Grass', age: 0.35 };
    game.recount();
    game.run.score = 210;
    aimAt(mouse, game.world, cx + 3, cy + 1);
    return mouse;
  }

  // The twist, at the top of a climb: the climber breaks the block beside the tower and it leaves
  // the island upward, out over the rim and into the sky.
  const spotX = cx + 4;
  const spotY = cy + 2;
  const ownTop = column(game, spotX, spotY, 6);
  const cutX = cx + 6;
  const cutY = cy + 1;
  const cutTop = column(game, cutX, cutY, 5);
  game.run.blocks[CLOUD] = 4;

  game.player.body.x = spotX + 0.5;
  game.player.body.y = spotY + 0.5;
  game.player.body.z = ownTop + 1;

  // The block beside the climb is cut, and it leaves the island upward.
  game.run.target = { x: cutX, y: cutY, z: cutTop, face: 'top' };
  game.dig();
  cut(game, cx + 2, cy + 5);
  game.run.target = null;
  game.effects.fly(cx + 3, cy + 6, ISLAND.surface, EARTH);

  settle(game, 0.95);
  game.run.time = 88;
  game.run.dug = 21;
  game.run.crumbles = 17;
  game.recount();
  game.run.score = 265;
  aimAt(mouse, game.world, cx + 6, cy + 3);
  return mouse;
}
