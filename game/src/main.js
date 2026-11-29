// Boot and the one loop: input is read each frame, the run advances in fixed 1/60 s steps and the
// view paints what is there.
//
// ?seed=N fixes the island. ?shot=title|play|twist stages a screenshot scene, paints it twice and
// sets window.__shotReady.
import { BEST_KEY, STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createGame, MODE_LOST, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { ACTION_CONFIRM, createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const audio = createAudio();
const game = createGame(createRandom(seed), { sound: (name) => audio.play(name) });
const renderer = createRenderer(canvas);
// A handle for the browser's console and for driving a session by hand while tuning.
window.__skyhold = game;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function keepBest(score) {
  try {
    window.localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Storage can be off; the best then lasts this visit only.
  }
}

if (shot) {
  const mouse = stageShot(shot, game);
  const best = readBest();
  let painted = 0;
  const paint = () => {
    renderer.draw(game, mouse, performance.now() / 1000, best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  play();
}

function play() {
  const input = createInput(canvas, VIEW);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  const wake = () => audio.wake();
  window.addEventListener('keydown', wake, { once: true });
  window.addEventListener('pointerdown', wake, { once: true });

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    const run = game.run;

    if ((actions & ACTION_CONFIRM) !== 0 && (run.mode === MODE_TITLE || run.mode === MODE_WON || run.mode === MODE_LOST)) {
      game.reset();
      run.mode = MODE_PLAY;
      // The click that starts the climb must not also break a block on the way in.
      input.releaseButtons();
    }

    while (accumulator >= STEP) {
      const walk = input.walk();
      game.step(STEP, {
        mx: walk.mx,
        my: walk.my,
        jump: input.jump(),
        dig: run.mode === MODE_PLAY && input.mouse.left,
        place: run.mode === MODE_PLAY && input.mouse.right,
        slot: input.takeSlot(),
        mouse: input.mouse,
      });
      accumulator -= STEP;
    }

    if (run.mode === MODE_WON && run.score > best) {
      best = run.score;
      keepBest(best);
    }
    renderer.draw(game, input.mouse, now / 1000, best);
  }

  requestAnimationFrame(frame);
}
