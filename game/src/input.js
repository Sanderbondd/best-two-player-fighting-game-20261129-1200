// Keyboard input for two players on one keyboard, plus the menu keys.
// Player 1: A/D move, W jump, S block, F punch, G kick.
// Player 2: arrows move/jump/block, K punch, L kick.
// Enter/Space/click confirms, P pauses, R rematches, M mutes.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

const KEYMAP = {
  KeyA: ['p1', 'left'],
  KeyD: ['p1', 'right'],
  KeyW: ['p1', 'jump'],
  KeyS: ['p1', 'block'],
  KeyF: ['p1', 'punch'],
  KeyG: ['p1', 'kick'],
  ArrowLeft: ['p2', 'left'],
  ArrowRight: ['p2', 'right'],
  ArrowUp: ['p2', 'jump'],
  ArrowDown: ['p2', 'block'],
  KeyK: ['p2', 'punch'],
  KeyL: ['p2', 'kick'],
};

function blankInput() {
  return { left: false, right: false, jump: false, block: false, punch: false, kick: false };
}

export function createInput(canvas, audio) {
  const held = { p1: blankInput(), p2: blankInput() };
  const pressed = { p1: blankInput(), p2: blankInput() };
  let actions = 0;

  function onKeyDown(event) {
    if (event.repeat) return;
    const mapped = KEYMAP[event.code];
    if (mapped) {
      const [player, action] = mapped;
      held[player][action] = true;
      pressed[player][action] = true;
      if (action === 'punch' || action === 'kick' || action === 'jump') event.preventDefault();
      if (audio) audio.unlock();
      return;
    }
    if (event.code === 'Enter' || event.code === 'Space') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
      if (audio) audio.unlock();
    } else if (event.code === 'KeyP') {
      actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyR') {
      actions |= ACTION_RESTART;
    } else if (event.code === 'KeyM') {
      if (audio) audio.toggleMute();
    }
  }

  function onKeyUp(event) {
    const mapped = KEYMAP[event.code];
    if (mapped) held[mapped[0]][mapped[1]] = false;
  }

  function onPointer() {
    actions |= ACTION_CONFIRM;
    if (audio) audio.unlock();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointer);

  return {
    /** This frame's held + newly pressed inputs, then the pressed edge is cleared. */
    take() {
      const out = {
        p1: { ...held.p1, punch: pressed.p1.punch, kick: pressed.p1.kick, jump: pressed.p1.jump },
        p2: { ...held.p2, punch: pressed.p2.punch, kick: pressed.p2.kick, jump: pressed.p2.jump },
      };
      pressed.p1 = blankInput();
      pressed.p2 = blankInput();
      return out;
    },
    takeActions() {
      const value = actions;
      actions = 0;
      return value;
    },
  };
}
