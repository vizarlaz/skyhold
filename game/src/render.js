// Drawing. The twilight sky and its far isles, the island as isometric cubes, the climber, the
// Sky Crystal, the sparks and the blocks the twist takes, and the HUD that says what the run is
// for.
import { AIR, BLOCKS, GOAL, ISO, PLACEABLE, SKY, VIEW } from './config.js';
import { MODE_LOST, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { createRandom } from './random.js';
import { cubePoints, project } from './iso.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const TAU = Math.PI * 2;
const SPRITE_SS = 3;

function poly(g, pts) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
}

function roundRect(g, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + radius, y);
  g.arcTo(x + w, y, x + w, y + h, radius);
  g.arcTo(x + w, y + h, x, y + h, radius);
  g.arcTo(x, y + h, x, y, radius);
  g.arcTo(x, y, x + w, y, radius);
  g.closePath();
}

function label(g, text, x, y, size, color, align = 'left', weight = '600', spacing = '0px') {
  g.save();
  g.font = `${weight} ${size}px ${FONT}`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'alphabetic';
  // A soft shadow keeps a line legible where it crosses the island.
  g.shadowColor = 'rgba(4,7,20,0.65)';
  g.shadowBlur = 5;
  if (spacing !== '0px') {
    try {
      g.letterSpacing = spacing;
    } catch {
      // letterSpacing is a newer canvas property; the text still draws without it.
    }
  }
  g.fillText(text, x, y);
  g.restore();
}

function clock(seconds) {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** One block's cube, baked once per kind and shading variant so a frame is a few hundred blits. */
function paintSprite(id, variant) {
  const { hw, hh, hz } = ISO;
  const w = 2 * hw;
  const h = 2 * hh + hz;
  const canvas = document.createElement('canvas');
  canvas.width = w * SPRITE_SS;
  canvas.height = h * SPRITE_SS;
  const c = canvas.getContext('2d');
  c.setTransform(SPRITE_SS, 0, 0, SPRITE_SS, 0, 0);
  const colors = BLOCKS[id].colors;
  const rand = createRandom(id * 7919 + variant * 104729 + 13);

  const faces = {
    top: [[hw, 0], [2 * hw, hh], [hw, 2 * hh], [0, hh]],
    right: [[2 * hw, hh], [2 * hw, hh + hz], [hw, 2 * hh + hz], [hw, 2 * hh]],
    left: [[0, hh], [hw, 2 * hh], [hw, 2 * hh + hz], [0, hh + hz]],
  };

  for (const kind of ['top', 'right', 'left']) {
    poly(c, faces[kind]);
    c.fillStyle = colors[kind];
    c.fill();
    // A hairline of the same colour outside the face hides the seam between two blocks.
    c.strokeStyle = colors[kind];
    c.lineWidth = 0.9;
    c.stroke();

    c.save();
    poly(c, faces[kind]);
    c.clip();
    const marks = kind === 'top' ? 9 : 7;
    for (let i = 0; i < marks; i += 1) {
      if (kind === 'top') {
        const u = rand();
        const v = rand();
        const x = hw + (u - v) * hw;
        const y = (u + v) * hh;
        const s = 0.8 + rand() * 1.7;
        c.fillStyle = rand() > 0.45 ? 'rgba(255,255,255,0.20)' : 'rgba(0,0,0,0.16)';
        c.fillRect(x, y, s, s * 0.7);
      } else {
        const x = (kind === 'right' ? hw : 0) + rand() * hw;
        const y = hh + rand() * (hz + 2);
        c.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.14)';
        c.fillRect(x, y, 0.9 + rand() * 1.2, 1.4 + rand() * 3.2);
      }
    }
    // A soft vertical vignette on the sides so cubes read as blocks with depth.
    if (kind !== 'top') {
      const grad = c.createLinearGradient(0, hh, 0, 2 * hh + hz);
      grad.addColorStop(0, 'rgba(255,255,255,0.07)');
      grad.addColorStop(1, 'rgba(0,0,0,0.16)');
      c.fillStyle = grad;
      c.fillRect(0, hh, w, hh + hz);
    }
    c.restore();
  }

  // A whole-cube tint by variant, so a field of one block kind is not one flat colour.
  if (variant !== 0) {
    poly(c, [[hw, 0], [2 * hw, hh], [2 * hw, hh + hz], [hw, 2 * hh + hz], [0, hh + hz], [0, hh]]);
    c.fillStyle = variant === 1 ? 'rgba(255,255,255,0.05)' : 'rgba(3,10,26,0.07)';
    c.fill();
  }

  // Edges: the silhouette, then the Y where the three faces meet.
  c.strokeStyle = 'rgba(7,9,24,0.34)';
  c.lineWidth = 0.9;
  poly(c, [[hw, 0], [2 * hw, hh], [2 * hw, hh + hz], [hw, 2 * hh + hz], [0, hh + hz], [0, hh]]);
  c.stroke();
  c.beginPath();
  c.moveTo(0, hh);
  c.lineTo(hw, 2 * hh);
  c.lineTo(2 * hw, hh);
  c.moveTo(hw, 2 * hh);
  c.lineTo(hw, 2 * hh + hz);
  c.stroke();

  return canvas;
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'medium';

  const sprites = new Map();
  const spriteFor = (id, variant) => {
    const key = id * 4 + variant;
    let s = sprites.get(key);
    if (s === undefined) {
      s = paintSprite(id, variant);
      sprites.set(key, s);
    }
    return s;
  };

  const skyRandom = createRandom(424242);
  const stars = [];
  for (let i = 0; i < 190; i += 1) {
    stars.push({
      x: skyRandom() * VIEW.width,
      y: skyRandom() * VIEW.height * 0.72,
      r: 0.35 + skyRandom() * 1.4,
      phase: skyRandom() * TAU,
      speed: 0.5 + skyRandom() * 1.6,
    });
  }
  const farIsles = [
    { x: 168, y: 96, s: 0.55, drift: 0.006, phase: 1.2 },
    { x: 1112, y: 168, s: 0.4, drift: -0.005, phase: 3.4 },
    { x: 980, y: 74, s: 0.26, drift: 0.008, phase: 5.1 },
  ];
  const clouds = [
    { x: 0.18, y: 0.24, w: 300, h: 34, a: 0.05, speed: 4 },
    { x: 0.72, y: 0.16, w: 380, h: 40, a: 0.045, speed: -3 },
    { x: 0.45, y: 0.62, w: 460, h: 30, a: 0.035, speed: 2.4 },
    { x: 0.86, y: 0.78, w: 340, h: 26, a: 0.03, speed: -1.8 },
  ];

  // ---- sky -------------------------------------------------------------------------------

  function drawSky(time) {
    const grad = g.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, SKY.top);
    grad.addColorStop(0.46, SKY.mid);
    grad.addColorStop(0.82, SKY.low);
    grad.addColorStop(1, SKY.horizon);
    g.fillStyle = grad;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    // Two slow nebulae behind the island.
    const nebulae = [
      { x: 420, y: 240, r: 420, c: 'rgba(120,80,200,0.20)' },
      { x: 900, y: 520, r: 460, c: 'rgba(220,110,160,0.13)' },
    ];
    for (const n of nebulae) {
      const blob = g.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      blob.addColorStop(0, n.c);
      blob.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = blob;
      g.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
    }

    for (const s of stars) {
      const twinkle = 0.45 + 0.55 * Math.sin(time * s.speed + s.phase);
      g.globalAlpha = Math.max(0.06, twinkle) * 0.9;
      g.fillStyle = '#dff1ff';
      g.beginPath();
      g.arc(s.x, s.y, s.r, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;

    for (const c of clouds) {
      const x = ((c.x * VIEW.width + time * c.speed) % (VIEW.width + c.w)) - c.w / 2;
      const blob = g.createRadialGradient(x, c.y * VIEW.height, 0, x, c.y * VIEW.height, c.w / 2);
      blob.addColorStop(0, `rgba(200,214,255,${c.a})`);
      blob.addColorStop(1, 'rgba(200,214,255,0)');
      g.fillStyle = blob;
      g.fillRect(x - c.w / 2, c.y * VIEW.height - c.h, c.w, c.h * 2);
    }

    for (const isle of farIsles) {
      const bob = Math.sin(time * 0.4 + isle.phase) * 4;
      const x = isle.x + Math.sin(time * isle.drift + isle.phase) * 10;
      const y = isle.y + bob;
      const s = isle.s;
      g.save();
      g.globalAlpha = 0.5;
      g.fillStyle = '#241f45';
      g.beginPath();
      g.moveTo(x, y - 16 * s);
      g.lineTo(x + 54 * s, y);
      g.lineTo(x, y + 46 * s);
      g.lineTo(x - 54 * s, y);
      g.closePath();
      g.fill();
      g.fillStyle = '#3b3364';
      g.beginPath();
      g.moveTo(x, y - 16 * s);
      g.lineTo(x + 54 * s, y);
      g.lineTo(x, y + 4 * s);
      g.lineTo(x - 54 * s, y);
      g.closePath();
      g.fill();
      g.restore();
    }

    // Vignette.
    const vig = g.createRadialGradient(VIEW.width / 2, VIEW.height / 2, 220, VIEW.width / 2, VIEW.height / 2, 760);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(4,5,18,0.55)');
    g.fillStyle = vig;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  /** The crystal's light falling into the meadow, drawn behind the island. */
  function drawBeam(game, time) {
    const c = game.crystal;
    const p = project(c.x, c.y, c.z);
    const charge = Math.min(1, game.run.tower / GOAL);
    const alpha = 0.3 + charge * 0.34 + Math.sin(time * 2.4) * 0.04;

    // A pool of light where the beam meets the meadow, so the goal is marked on the ground.
    const foot = project(c.x, c.y, 0);
    const pool = g.createRadialGradient(foot.sx, foot.sy, 0, foot.sx, foot.sy, 120);
    pool.addColorStop(0, `rgba(150,235,255,${0.3 + charge * 0.24})`);
    pool.addColorStop(1, 'rgba(120,200,255,0)');
    g.fillStyle = pool;
    g.beginPath();
    g.ellipse(foot.sx, foot.sy, 120, 62, 0, 0, TAU);
    g.fill();

    const wide = g.createLinearGradient(p.sx - 40, p.sy, p.sx + 40, p.sy + 380);
    wide.addColorStop(0, `rgba(140,235,255,${alpha * 0.45})`);
    wide.addColorStop(0.6, `rgba(120,200,255,${alpha * 0.2})`);
    wide.addColorStop(1, 'rgba(120,200,255,0)');
    g.fillStyle = wide;
    poly(g, [[p.sx - 30, p.sy], [p.sx + 30, p.sy], [p.sx + 62, p.sy + 380], [p.sx - 62, p.sy + 380]]);
    g.fill();

    const core = g.createLinearGradient(p.sx - 12, p.sy, p.sx + 12, p.sy + 320);
    core.addColorStop(0, `rgba(235,253,255,${0.4 + charge * 0.3})`);
    core.addColorStop(0.55, `rgba(185,240,255,${0.12 + charge * 0.16})`);
    core.addColorStop(1, 'rgba(180,240,255,0)');
    g.fillStyle = core;
    g.fillRect(p.sx - 11, p.sy, 22, 320);
  }

  // ---- the island -------------------------------------------------------------------------

  function drawCube(x, y, z, id) {
    const p = cubePoints(x, y, z);
    const variant = (x * 17 + y * 31 + z * 7) % 3;
    g.drawImage(spriteFor(id, variant), Math.round(p.L[0]), Math.round(p.T[1]), 2 * ISO.hw, 2 * ISO.hh + ISO.hz);
  }

  function drawPlayer(game, time) {
    const b = game.player.body;
    const p = project(b.x, b.y, b.z);

    const groundZ = game.world.topAt(Math.floor(b.x), Math.floor(b.y));
    if (groundZ >= 0) {
      const gp = project(b.x, b.y, groundZ + 1);
      const drop = Math.max(0, b.z - (groundZ + 1));
      const shrink = Math.max(0.35, 1 - drop * 0.1);
      g.save();
      g.globalAlpha = 0.3 * shrink;
      g.fillStyle = '#050614';
      g.beginPath();
      g.ellipse(gp.sx, gp.sy + 1, 13 * shrink, 6 * shrink, 0, 0, TAU);
      g.fill();
      g.restore();
    }

    const bob = b.onGround ? Math.sin(time * 9) * 0.8 : Math.sin(time * 4) * 1.2;
    g.save();
    g.translate(Math.round(p.sx), Math.round(p.sy + bob));
    g.scale(1.15, 1.15);
    // A soft dark rim keeps the climber readable against bright Cloudstone.
    g.shadowColor = 'rgba(4,6,20,0.55)';
    g.shadowBlur = 5;

    // Legs.
    g.fillStyle = '#1b2740';
    g.fillRect(-6, -11, 5, 11);
    g.fillRect(1, -11, 5, 11);
    g.fillStyle = '#0f1728';
    g.fillRect(-7, -3, 6, 3);
    g.fillRect(1, -3, 6, 3);

    // Cloak.
    g.fillStyle = '#f0a35c';
    g.beginPath();
    g.moveTo(-7, -11);
    g.lineTo(7, -11);
    g.lineTo(9, -12.5);
    g.lineTo(-9, -12.5);
    g.closePath();
    g.fill();
    g.fillStyle = '#d98544';
    g.beginPath();
    g.moveTo(-7, -12);
    g.lineTo(7, -12);
    g.lineTo(5, -25);
    g.lineTo(-5, -25);
    g.closePath();
    g.fill();
    g.fillStyle = '#f7c07d';
    g.fillRect(-5, -25, 10, 2.4);

    // Scarf, lifting a little off the back when airborne.
    g.strokeStyle = '#7fe3d0';
    g.lineWidth = 2.4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-4, -23);
    const flap = Math.sin(time * 6) * 2.5 + (b.onGround ? 0 : 3);
    g.quadraticCurveTo(-11, -22 + flap, -14, -18 + flap);
    g.stroke();

    // Head and goggles.
    g.fillStyle = '#ffe4bd';
    g.beginPath();
    g.arc(0, -31, 5.6, 0, TAU);
    g.fill();
    g.fillStyle = '#1c2b45';
    g.fillRect(-5.6, -32.6, 11.2, 3.4);
    g.fillStyle = 'rgba(140,235,255,0.85)';
    g.fillRect(-4.6, -32.2, 2.6, 2.2);
    g.fillRect(1.6, -32.2, 2.6, 2.2);

    // The little lantern.
    const glow = 0.55 + Math.sin(time * 3) * 0.15;
    const halo = g.createRadialGradient(9, -17, 0, 9, -17, 14);
    halo.addColorStop(0, `rgba(255,214,140,${glow})`);
    halo.addColorStop(1, 'rgba(255,214,140,0)');
    g.fillStyle = halo;
    g.beginPath();
    g.arc(9, -17, 14, 0, TAU);
    g.fill();
    g.fillStyle = '#ffd88f';
    g.fillRect(7, -19, 4, 4.4);

    g.restore();
  }

  function drawWorld(game, time) {
    const world = game.world;
    const cells = world.visibleCells();
    const b = game.player.body;
    const playerKey = b.x + b.y + b.z;
    let drewPlayer = false;
    for (let i = 0; i < cells.length; i += 1) {
      const { x, y, z } = world.decode(cells[i]);
      const key = x + y + z;
      if (!drewPlayer && playerKey < key) {
        drawPlayer(game, time);
        drewPlayer = true;
      }
      drawCube(x, y, z, world.get(x, y, z));
    }
    if (!drewPlayer) drawPlayer(game, time);
  }

  // ---- the crystal, the sparks, the blocks the twist takes ---------------------------------

  function drawCrystal(game, time) {
    const c = game.crystal;
    const p = project(c.x, c.y, c.z);
    const charge = Math.min(1, game.run.tower / GOAL);
    const pulse = 1 + Math.sin(time * 2.2) * 0.06;
    const glowR = 66 + charge * 54 + Math.sin(time * 3.1) * 6;

    const glow = g.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, glowR);
    glow.addColorStop(0, `rgba(235,253,255,${0.85 + charge * 0.1})`);
    glow.addColorStop(0.24, 'rgba(150,240,255,0.5)');
    glow.addColorStop(0.62, 'rgba(90,180,255,0.16)');
    glow.addColorStop(1, 'rgba(70,140,255,0)');
    g.fillStyle = glow;
    g.beginPath();
    g.arc(p.sx, p.sy, glowR, 0, TAU);
    g.fill();

    // Three shards circling the gem.
    for (let i = 0; i < 3; i += 1) {
      const a = time * 1.3 + (i * TAU) / 3;
      const ox = Math.cos(a) * (26 + Math.sin(time * 2 + i) * 4);
      const oy = Math.sin(a) * 9 - 4 + Math.cos(time * 1.6 + i) * 3;
      g.fillStyle = 'rgba(215,250,255,0.9)';
      g.beginPath();
      g.moveTo(p.sx + ox, p.sy + oy - 4);
      g.lineTo(p.sx + ox + 3, p.sy + oy);
      g.lineTo(p.sx + ox, p.sy + oy + 4);
      g.lineTo(p.sx + ox - 3, p.sy + oy);
      g.closePath();
      g.fill();
    }

    // The gem: a diamond with four facets.
    const s = 23 * pulse;
    const top = [p.sx, p.sy - s * 1.35];
    const right = [p.sx + s * 0.82, p.sy];
    const bottom = [p.sx, p.sy + s * 1.35];
    const left = [p.sx - s * 0.82, p.sy];
    const facets = [
      { pts: [top, right, [p.sx, p.sy]], fill: '#bff6ff' },
      { pts: [top, left, [p.sx, p.sy]], fill: '#8fe6ff' },
      { pts: [right, bottom, [p.sx, p.sy]], fill: '#5db8f0' },
      { pts: [left, bottom, [p.sx, p.sy]], fill: '#3f8ad8' },
    ];
    for (const f of facets) {
      poly(g, f.pts);
      g.fillStyle = f.fill;
      g.fill();
    }
    poly(g, [top, right, bottom, left]);
    g.strokeStyle = 'rgba(240,254,255,0.9)';
    g.lineWidth = 1.1;
    g.stroke();
  }

  function drawSpriteAt(id, sx, sy, size, alpha) {
    if (alpha <= 0.01) return;
    const w = 2 * ISO.hw * size;
    const h = (2 * ISO.hh + ISO.hz) * size;
    g.globalAlpha = Math.min(1, alpha);
    g.drawImage(spriteFor(id, 0), sx - w / 2, sy - h / 2, w, h);
    g.globalAlpha = 1;
  }

  /** A block in the air, with a soft dark rim so it reads against bright rock. */
  function drawFlyingBlock(id, sx, sy, size, alpha) {
    if (alpha <= 0.01) return;
    g.save();
    g.shadowColor = 'rgba(6,12,30,0.55)';
    g.shadowBlur = 7;
    drawSpriteAt(id, sx, sy, size, alpha);
    g.restore();
  }

  function drawEffects(game, time) {
    const fx = game.effects;

    for (const f of fx.flyers) {
      if (!f.screen) continue;
      const t = Math.min(1, Math.max(0, f.age / f.life));
      // The trail: one tapering streak of cold light, then gold sparks along it.
      const tr = f.trail;
      g.lineCap = 'round';
      for (let i = 1; i < tr.length; i += 1) {
        const along = i / tr.length;
        const fresh = Math.max(0, 1 - tr[i].age / 0.62);
        g.strokeStyle = `rgba(196,244,255,${0.9 * along * fresh * (1 - t * 0.5)})`;
        g.lineWidth = 1 + along * 10;
        g.beginPath();
        g.moveTo(tr[i - 1].x, tr[i - 1].y);
        g.lineTo(tr[i].x, tr[i].y);
        g.stroke();
      }
      for (let i = 0; i < tr.length; i += 1) {
        const tp = tr[i];
        const along = i / tr.length;
        const glow = Math.max(0, 1 - tp.age / 0.7) * (0.3 + along * 0.7) * (1 - t * 0.5);
        g.globalAlpha = glow;
        g.fillStyle = along > 0.75 ? '#ffffff' : '#c8f8ff';
        g.beginPath();
        g.arc(tp.x, tp.y, 1.6 + along * 4.5, 0, TAU);
        g.fill();
        if (i % 4 === 0) {
          g.globalAlpha = glow * 0.55;
          g.fillStyle = '#ffd89b';
          g.beginPath();
          g.arc(tp.x + (i % 5) - 2, tp.y + ((i % 3) - 1) * 4, 1.2 + along * 2.4, 0, TAU);
          g.fill();
        }
      }
      g.globalAlpha = 1;

      const fade = Math.max(0, 1 - t * t);
      const sx = f.screen.sx;
      const sy = f.screen.sy;
      const halo = g.createRadialGradient(sx, sy, 0, sx, sy, 46);
      halo.addColorStop(0, `rgba(210,250,255,${0.5 * fade})`);
      halo.addColorStop(0.4, `rgba(140,225,255,${0.22 * fade})`);
      halo.addColorStop(1, 'rgba(140,225,255,0)');
      g.fillStyle = halo;
      g.beginPath();
      g.arc(sx, sy, 46, 0, TAU);
      g.fill();

      const wobble = 1 + Math.sin(time * 7 + f.sway) * 0.08;
      drawFlyingBlock(f.id, sx, sy, 1.02 * wobble, fade);
      g.globalAlpha = fade * 0.9;
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(sx, sy - 2, 2.4, 0, TAU);
      g.fill();
      g.globalAlpha = 1;
    }

    for (const s of fx.sparks) {
      const life = 1 - s.age / s.life;
      g.globalAlpha = Math.max(0, life) * 0.9;
      g.fillStyle = life > 0.5 ? '#eafdff' : '#ffd89b';
      g.beginPath();
      g.arc(s.x, s.y, s.size * Math.max(0.2, life), 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;

    for (const r of fx.rings) {
      const k = r.age / r.life;
      g.globalAlpha = Math.max(0, 1 - k) * 0.6;
      g.strokeStyle = '#dff7ff';
      g.lineWidth = 1.6;
      g.beginPath();
      g.ellipse(r.x, r.y, 8 + k * 42, 4 + k * 19, 0, 0, TAU);
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  // ---- HUD -------------------------------------------------------------------------------

  function panel(x, y, w, h, radius = 12) {
    g.save();
    g.fillStyle = 'rgba(9,12,30,0.58)';
    g.strokeStyle = 'rgba(170,215,255,0.16)';
    g.lineWidth = 1;
    roundRect(g, x + 0.5, y + 0.5, w - 1, h - 1, radius);
    g.fill();
    g.stroke();
    g.restore();
  }

  function bar(x, y, w, h, pct, color) {
    g.save();
    g.fillStyle = 'rgba(255,255,255,0.10)';
    roundRect(g, x, y, w, h, h / 2);
    g.fill();
    const filled = Math.max(0, Math.min(1, pct)) * w;
    if (filled > 0.5) {
      const grad = g.createLinearGradient(x, y, x + w, y);
      grad.addColorStop(0, color);
      grad.addColorStop(1, '#eaffff');
      g.fillStyle = grad;
      roundRect(g, x, y, Math.max(h, filled), h, h / 2);
      g.fill();
    }
    g.restore();
  }

  function drawTarget(game, mouse) {
    const { target, ghost, slot } = game.run;
    if (target !== null) {
      const p = cubePoints(target.x, target.y, target.z);
      poly(g, [p.T, p.R, p.BR, p.BB, p.BL, p.L]);
      g.strokeStyle = 'rgba(255,255,255,0.85)';
      g.lineWidth = 1.7;
      g.stroke();
      poly(g, [p.T, p.R, p.B, p.L]);
      g.fillStyle = 'rgba(255,255,255,0.10)';
      g.fill();
    }
    if (ghost !== null) {
      const id = PLACEABLE[slot];
      const p = cubePoints(ghost.x, ghost.y, ghost.z);
      drawSpriteAt(id, (p.L[0] + p.R[0]) / 2, (p.T[1] + p.BB[1]) / 2, 1, 0.45);
      poly(g, [p.T, p.R, p.BR, p.BB, p.BL, p.L]);
      g.strokeStyle = 'rgba(150,240,255,0.8)';
      g.lineWidth = 1.2;
      g.stroke();
    }
    // The crosshair itself, drawn dark then light so it reads on any block.
    const reticle = (color, width, radius) => {
      g.save();
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath();
      g.arc(mouse.x, mouse.y, radius, 0, TAU);
      g.stroke();
      g.beginPath();
      g.moveTo(mouse.x - 15, mouse.y);
      g.lineTo(mouse.x - 6, mouse.y);
      g.moveTo(mouse.x + 6, mouse.y);
      g.lineTo(mouse.x + 15, mouse.y);
      g.moveTo(mouse.x, mouse.y - 15);
      g.lineTo(mouse.x, mouse.y - 6);
      g.moveTo(mouse.x, mouse.y + 6);
      g.lineTo(mouse.x, mouse.y + 15);
      g.stroke();
      g.restore();
    };
    reticle('rgba(4,8,22,0.6)', 4, 7);
    reticle('rgba(255,255,255,0.95)', 1.7, 7);
  }

  function drawHud(game, mouse, time) {
    const run = game.run;
    const slotId = PLACEABLE[run.slot];

    // Goal and tower.
    panel(22, 20, 336, 108);
    label(g, 'SKYHOLD', 40, 52, 25, '#f2fbff', 'left', '800', '1.5px');
    label(g, 'Goal: raise a tower to the Sky Crystal', 40, 74, 12.5, '#a9c6e8', 'left', '500');
    bar(40, 86, 296, 9, run.tower / GOAL, '#6fe3ff');
    label(g, `TOWER ${run.tower} / ${GOAL}`, 40, 114, 13, '#dff4ff', 'left', '700', '0.6px');

    // Score and blocks.
    panel(1038, 20, 220, 108);
    label(g, 'SCORE', 1058, 46, 11, '#9db8d8', 'left', '700', '1.5px');
    label(g, String(run.score), 1058, 84, 36, '#ffffff', 'left', '800');
    label(g, `Blocks  ${Object.values(run.blocks).reduce((a, b) => a + b, 0)}`, 1058, 110, 13, '#a9c6e8', 'left', '500');

    // The island, still here?
    panel(22, 634, 250, 64);
    label(g, 'ISLAND', 40, 660, 11, '#9db8d8', 'left', '700', '1.5px');
    label(g, `${Math.round(run.island * 100)}%`, 254, 660, 12, '#dff4ff', 'right', '700');
    bar(40, 670, 214, 8, run.island, '#8bf3c8');

    // The hotbar.
    const slotW = 54;
    const gap = 8;
    const total = PLACEABLE.length * slotW + (PLACEABLE.length - 1) * gap;
    const hx = VIEW.width / 2 - total / 2;
    const hy = 634;
    panel(hx - 10, hy, total + 20, 64);
    for (let i = 0; i < PLACEABLE.length; i += 1) {
      const id = PLACEABLE[i];
      const x = hx + i * (slotW + gap);
      const active = i === run.slot;
      if (active) {
        g.save();
        roundRect(g, x - 2, hy + 8, slotW + 4, 48, 9);
        g.fillStyle = 'rgba(120,225,255,0.16)';
        g.fill();
        g.strokeStyle = 'rgba(160,240,255,0.85)';
        g.lineWidth = 1.5;
        g.stroke();
        g.restore();
      }
      drawSpriteAt(id, x + slotW / 2, hy + 34, 0.66, 1);
      label(g, String(run.blocks[id] ?? 0), x + slotW - 6, hy + 52, 12, '#eaf6ff', 'right', '700');
      label(g, String(i + 1), x + 5, hy + 19, 10, active ? '#9fefff' : '#7f94b4', 'left', '700');
    }
    label(g, BLOCKS[slotId].name, VIEW.width / 2, 712, 12, '#cfe6ff', 'center', '600', '0.8px');

    // Controls.
    panel(1038, 634, 220, 64);
    label(g, 'Left click  mine', 1058, 656, 12, '#cfe6ff', 'left', '500');
    label(g, 'Right click  build', 1058, 674, 12, '#cfe6ff', 'left', '500');
    label(g, 'WASD move · Space jump', 1058, 692, 11, '#8fa8c8', 'left', '500');

    drawTarget(game, mouse);

    if (run.pickup.age < 1.4) {
      const a = 1 - run.pickup.age / 1.4;
      g.globalAlpha = a;
      label(g, `+1 ${run.pickup.name}`, 640, 596 - run.pickup.age * 16, 17, '#eaffff', 'center', '800');
      g.globalAlpha = 1;
    }
  }

  // ---- screens ---------------------------------------------------------------------------

  function drawTitle(game, time, best) {
    g.save();
    g.fillStyle = 'rgba(6,8,24,0.3)';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    const shade = g.createRadialGradient(VIEW.width / 2, 286, 40, VIEW.width / 2, 286, 640);
    shade.addColorStop(0, 'rgba(4,6,20,0.52)');
    shade.addColorStop(0.58, 'rgba(4,6,20,0.34)');
    shade.addColorStop(1, 'rgba(4,6,20,0)');
    g.fillStyle = shade;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    g.restore();

    g.save();
    g.textAlign = 'center';
    g.shadowColor = 'rgba(120,225,255,0.75)';
    g.shadowBlur = 30;
    g.fillStyle = '#f4fcff';
    g.font = `800 96px ${FONT}`;
    try {
      g.letterSpacing = '6px';
    } catch {
      // optional
    }
    g.fillText('SKYHOLD', VIEW.width / 2, 236);
    g.restore();

    label(g, 'a floating island in the fading sky', VIEW.width / 2, 280, 19, '#cfe3ff', 'center', '500');
    label(g, 'What you break falls up, and is gone.', VIEW.width / 2, 322, 16, '#ffc9a3', 'center', '600');
    label(g, `Goal: raise a tower of ${GOAL} blocks until it touches the Sky Crystal.`, VIEW.width / 2, 352, 16, '#dbeaff', 'center', '500');
    label(g, 'The rim crumbles while you climb. Fall, and the sky keeps you.', VIEW.width / 2, 376, 14, '#9db8d8', 'center', '500');

    g.save();
    g.globalAlpha = 0.88 + Math.sin(time * 3.2) * 0.12;
    label(g, 'CLICK  ·  OR PRESS SPACE  ·  TO CLIMB', VIEW.width / 2, 452, 17, '#ffffff', 'center', '800', '2px');
    g.restore();

    label(g, 'WASD or arrows walk   ·   Space jump   ·   left click mine   ·   right click build   ·   1-5 choose a block',
      VIEW.width / 2, 500, 12.5, '#93aecd', 'center', '500');
    if (best > 0) label(g, `Best score ${best}`, VIEW.width / 2, 528, 13, '#ffe3a8', 'center', '700');
  }

  function drawEnd(game, time) {
    const won = game.run.mode === MODE_WON;
    g.save();
    g.fillStyle = 'rgba(5,7,20,0.55)';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    g.restore();

    const w = 620;
    const h = 268;
    const x = VIEW.width / 2 - w / 2;
    const y = 196;
    panel(x, y, w, h, 18);

    label(g, won ? 'THE CRYSTAL ANSWERS' : 'THE SKY TOOK YOU', VIEW.width / 2, y + 62, 34, won ? '#eaffff' : '#ffc7a3', 'center', '800', '2px');
    label(g, won ? 'The tower holds and the sky lets you through.' : game.run.message, VIEW.width / 2, y + 96, 15, '#cfe3ff', 'center', '500');

    label(g, `${game.run.tower} blocks  ·  ${clock(game.run.time)}  ·  score ${game.run.score}`, VIEW.width / 2, y + 144, 21, '#ffffff', 'center', '700');
    label(g, `${game.run.dug} blocks broken  ·  ${game.run.crumbles} crumbled away`, VIEW.width / 2, y + 172, 13, '#9db8d8', 'center', '500');

    g.save();
    g.globalAlpha = 0.88 + Math.sin(time * 3.4) * 0.12;
    label(g, 'PRESS SPACE  ·  OR CLICK  ·  TO CLIMB AGAIN', VIEW.width / 2, y + 224, 15, '#ffffff', 'center', '800', '1.6px');
    g.restore();
  }

  /** Paint one frame. `mouse` is in view pixels; `time` is seconds since boot. */
  function draw(game, mouse, time, best) {
    drawSky(time);
    drawBeam(game, time);
    drawWorld(game, time);
    drawCrystal(game, time);
    drawEffects(game, time);
    if (game.run.mode === MODE_PLAY) drawHud(game, mouse, time);
    else if (game.run.mode === MODE_TITLE) drawTitle(game, time, best);
    else if (game.run.mode === MODE_WON || game.run.mode === MODE_LOST) drawEnd(game, time);
  }

  return { draw };
}
