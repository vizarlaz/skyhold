// Keyboard and mouse for Skyhold. Held keys walk and jump; the pointer aims at a block face;
// the left button mines and the right builds; 1 to 5 (or the wheel) choose a block.

export const ACTION_CONFIRM = 1;

export function createInput(canvas, view) {
  const held = new Set();
  const mouse = { x: view.width / 2, y: view.height / 2 - 40, left: false, right: false };
  let actions = 0;
  let slot = -1;

  window.addEventListener('keydown', (event) => {
    if ((event.code === 'Space' || event.code === 'Enter') && !event.repeat) actions |= ACTION_CONFIRM;
    if (/^Digit[1-5]$/.test(event.code)) slot = Number(event.code.slice(5)) - 1;
    held.add(event.code);
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => {
    held.clear();
    mouse.left = false;
    mouse.right = false;
  });

  // The canvas shows a fixed 16:9 frame letterboxed into the window, so a pointer position maps
  // through the same scale and offset the browser used to fit it.
  function aimAtPointer(event) {
    const box = canvas.getBoundingClientRect();
    const scale = Math.min(box.width / view.width, box.height / view.height) || 1;
    const offsetX = box.left + (box.width - view.width * scale) / 2;
    const offsetY = box.top + (box.height - view.height * scale) / 2;
    mouse.x = (event.clientX - offsetX) / scale;
    mouse.y = (event.clientY - offsetY) / scale;
  }

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('pointermove', aimAtPointer);
  canvas.addEventListener('pointerdown', (event) => {
    aimAtPointer(event);
    if (event.button === 0) mouse.left = true;
    if (event.button === 2) mouse.right = true;
    // Capture the pointer so the release always comes back, even outside the window.
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // Older browsers without capture still get the window's pointerup.
    }
    actions |= ACTION_CONFIRM;
  });
  window.addEventListener('pointerup', (event) => {
    if (event.button === 0) mouse.left = false;
    if (event.button === 2) mouse.right = false;
  });
  window.addEventListener('pointercancel', () => {
    mouse.left = false;
    mouse.right = false;
  });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    const step = event.deltaY > 0 ? 1 : -1;
    slot = ((slot < 0 ? 3 : slot) + step + 5) % 5;
  }, { passive: false });

  return {
    mouse,
    /** The walk direction on the lattice's two ground axes, from the keys held. */
    walk() {
      const up = held.has('KeyW') || held.has('ArrowUp') ? 1 : 0;
      const down = held.has('KeyS') || held.has('ArrowDown') ? 1 : 0;
      const left = held.has('KeyA') || held.has('ArrowLeft') ? 1 : 0;
      const right = held.has('KeyD') || held.has('ArrowRight') ? 1 : 0;
      // Screen-up is -x -y, screen-right is +x -y, so the four screen directions are diagonals.
      return {
        mx: (down + right) - (up + left),
        my: (down + left) - (up + right),
      };
    },
    jump: () => held.has('Space'),
    takeSlot() {
      const taken = slot;
      slot = -1;
      return taken;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Drop the buttons still held, so the click that starts a run does not also mine with it. */
    releaseButtons() {
      mouse.left = false;
      mouse.right = false;
    },
  };
}
