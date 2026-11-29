// Skyhold's tuning table. Every number that shapes the game lives here: the sky world's size,
// the isometric camera, the block kinds and their colours, the climber's body, and the two
// clocks that drive the run (the tower goal and the island's crumbling).
//
// The world is a lattice of unit cubes. One unit is one block; one second is one second.

/** The fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** The drawing surface, in pixels; the canvas is scaled to fit the window. */
export const VIEW = { width: 1280, height: 720 };

/** The lattice, in blocks. z is up. Skyhold's island sits in the middle with open sky around it. */
export const WORLD = { x: 26, y: 26, z: 22 };

/** The isometric camera: half a block wide, half as tall, and how tall one block stands on screen. */
export const ISO = { hw: 25, hh: 12, hz: 19, ox: 640, oy: 202 };

/** The island: its centre column, its wobbling rim, the height of its meadow and its anchor. */
export const ISLAND = { cx: 13, cy: 13, radius: 8.6, surface: 9, core: 0 };

/** The climber: a small box that walks, jumps and falls through the lattice. */
export const PLAYER = { width: 0.62, height: 1.55, speed: 4.8, jump: 7.4, gravity: 26, reach: 6.4 };

/** How many blocks of tower must stand under the climber before the Sky Crystal answers. */
export const GOAL = 9;
/** The Sky Crystal's centre, measured up from the meadow. */
export const CRYSTAL_RISE = 9.9;

/** Blocks the climber starts with, and how often the rim gives way (seconds, at first). */
export const START_BLOCKS = 8;
export const CRUMBLE_FIRST = 2.8;
export const CRUMBLE_MIN = 1.05;

/** How long a broken block takes to leave the sky, and how fast it climbs. */
export const FLY_LIFE = 1.6;

/** Block ids. Air is nothing; Corestone anchors the island and cannot be broken. */
export const AIR = 0;
export const GRASS = 1;
export const EARTH = 2;
export const STONE = 3;
export const CLOUD = 4;
export const MOSS = 5;
export const CORE = 6;

/**
 * Each kind of block: its name, the three faces' colours (lit top, right and left in shade),
 * whether it holds the climber, and how much it glows.
 */
export const BLOCKS = [
  { name: 'air', solid: false, colors: null, glow: 0 },
  { name: 'Lumen Grass', solid: true, colors: { top: '#93d873', right: '#63ac4f', left: '#46833a' }, glow: 0 },
  { name: 'Root Earth', solid: true, colors: { top: '#b07a4c', right: '#83562f', left: '#5d3b1c' }, glow: 0 },
  { name: 'Sky Stone', solid: true, colors: { top: '#9db3c8', right: '#7690a8', left: '#556c82' }, glow: 0 },
  { name: 'Cloudstone', solid: true, colors: { top: '#f4f8ff', right: '#cfdcef', left: '#a6bad6' }, glow: 0.08 },
  { name: 'Glowmoss', solid: true, colors: { top: '#43dfb4', right: '#1dae8c', left: '#0d7d67' }, glow: 0.5 },
  { name: 'Corestone', solid: true, colors: { top: '#9d8aff', right: '#6f5ae2', left: '#4a37b2' }, glow: 0.6 },
];

/** The blocks the hotbar can place, in key order. */
export const PLACEABLE = [GRASS, EARTH, STONE, CLOUD, MOSS];

/** The twilight sky Skyhold floats in. */
export const SKY = { top: '#0d0f28', mid: '#2a2350', low: '#5c3a78', horizon: '#b96b8d' };

/** The crystal's own colours. */
export const CRYSTAL = { core: '#eafcff', edge: '#7fe9ff', deep: '#3d8ee0' };

export const BEST_KEY = 'skyhold-best';
