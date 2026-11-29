// Keyboard, mouse and touch input for two players on one keyboard, plus the
// on-screen buttons a phone shows. Keys are read as a held set; actions (jab,
// kick, special, confirm) are edge-triggered, so holding a key never repeats
// an attack. The touch buttons feed the same held set through pointer events.
export const ACTION_CONFIRM = 1 << 0;
export const ACTION_PAUSE = 1 << 1;

// Player 1: A/D move, W jump, S block, F jab, G kick, H special.
const P1_KEYS = {
  left: ['KeyA'],
  right: ['KeyD'],
  jump: ['KeyW'],
  block: ['KeyS'],
  jab: ['KeyF'],
  kick: ['KeyG'],
  special: ['KeyH'],
};
// Player 2: arrows move/jump/block, comma jab, period kick, slash special.
const P2_KEYS = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  jump: ['ArrowUp'],
  block: ['ArrowDown'],
  jab: ['Comma'],
  kick: ['Period'],
  special: ['Slash'],
};

function emptyPad() {
  return { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
}

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const pads = [emptyPad(), emptyPad()];
  const touchHeld = [emptyPad(), emptyPad()];
  let confirmQueued = false;
  let pauseQueued = false;
  let mouse = { x: 0, y: 0, clicked: false };

  function codeOf(event) {
    return event.code;
  }

  function applyKey(code, down) {
    if (down) {
      if (!held.has(code)) pressed.add(code);
      held.add(code);
    } else {
      held.delete(code);
    }
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
    if (event.repeat) return;
    applyKey(codeOf(event), true);
    if (event.code === 'Enter' || event.code === 'Space') confirmQueued = true;
    if (event.code === 'KeyP' || event.code === 'Escape') pauseQueued = true;
  });
  window.addEventListener('keyup', (event) => applyKey(codeOf(event), false));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 960;
    mouse.y = ((event.clientY - rect.top) / rect.height) * 540;
    mouse.clicked = true;
  });

  function refreshPad(index, keys) {
    const pad = pads[index];
    const touch = touchHeld[index];
    for (const name of Object.keys(keys)) {
      pad[name] = touch[name] || keys[name].some((code) => held.has(code));
    }
  }

  function refresh() {
    refreshPad(0, P1_KEYS);
    refreshPad(1, P2_KEYS);
  }

  return {
    pads,
    /** Edge-triggered actions since the last call: held directions plus jab/kick/special/jump edges per player. */
    takeActions() {
      refresh();
      const out = pads.map((pad) => ({
        left: pad.left,
        right: pad.right,
        jump: pad.jump,
        block: pad.block,
        jab: false,
        kick: false,
        special: false,
      }));
      const keySets = [P1_KEYS, P2_KEYS];
      for (let i = 0; i < 2; i += 1) {
        for (const name of ['jab', 'kick', 'special', 'jump']) {
          if (keySets[i][name].some((code) => pressed.has(code))) out[i][name] = true;
        }
        // Touch buttons are held, not edge-triggered: treat a fresh touch press as an action.
        for (const name of ['jab', 'kick', 'special', 'jump']) {
          if (touchHeld[i][`${name}Edge`]) out[i][name] = true;
        }
      }
      pressed.clear();
      for (let i = 0; i < 2; i += 1) {
        for (const name of ['jab', 'kick', 'special', 'jump']) touchHeld[i][`${name}Edge`] = false;
      }
      const actions = { players: out, confirm: confirmQueued, pause: pauseQueued, mouse: { x: mouse.x, y: mouse.y, clicked: mouse.clicked } };
      confirmQueued = false;
      pauseQueued = false;
      mouse.clicked = false;
      return actions;
    },
    /** Called by the on-screen touch buttons: set a held control, with an edge on press. */
    setTouch(player, name, down) {
      touchHeld[player][name] = down;
      if (down && (name === 'jab' || name === 'kick' || name === 'special' || name === 'jump')) {
        touchHeld[player][`${name}Edge`] = true;
      }
      refresh();
    },
    isTouchDevice() {
      return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    },
  };
}
