// NOVA DRIFT — keyboard and mouse input. The game reads this object once per
// fixed step; nothing here knows about the world, it only reports intent.
export function makeInput(canvas) {
  const keys = new Set();
  const state = {
    left: false,
    right: false,
    firing: false,
    pointerX: null,
    pointerDown: false,
    // Edge-triggered actions, consumed by the loop once they are read.
    launchPressed: false,
    retryPressed: false,
    pausePressed: false,
    mutePressed: false,
  };

  const KEYMAP = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    Space: 'fire',
    Enter: 'launch',
    KeyR: 'retry',
    KeyP: 'pause',
    KeyM: 'mute',
  };

  function press(action) {
    if (action === 'left') state.left = true;
    else if (action === 'right') state.right = true;
    else if (action === 'fire') state.firing = true;
    else if (action === 'launch') state.launchPressed = true;
    else if (action === 'retry') state.retryPressed = true;
    else if (action === 'pause') state.pausePressed = true;
    else if (action === 'mute') state.mutePressed = true;
  }

  function release(action) {
    if (action === 'left') state.left = false;
    else if (action === 'right') state.right = false;
    else if (action === 'fire') state.firing = false;
  }

  window.addEventListener('keydown', (event) => {
    const action = KEYMAP[event.code];
    if (!action) return;
    event.preventDefault();
    if (event.repeat) {
      if (action === 'left') state.left = true;
      if (action === 'right') state.right = true;
      if (action === 'fire') state.firing = true;
      return;
    }
    keys.add(event.code);
    press(action);
  });

  window.addEventListener('keyup', (event) => {
    const action = KEYMAP[event.code];
    if (!action) return;
    keys.delete(event.code);
    release(action);
  });

  // Mouse steering: the ship chases the pointer's horizontal position.
  // Holding the mouse button fires, same as Space.
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / Math.max(1, rect.width);
    state.pointerX = (event.clientX - rect.left) * scale;
  });
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    state.pointerDown = true;
    state.firing = true;
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / Math.max(1, rect.width);
    state.pointerX = (event.clientX - rect.left) * scale;
  });
  window.addEventListener('pointerup', () => {
    state.pointerDown = false;
    if (!keys.has('Space')) state.firing = false;
  });
  canvas.addEventListener('pointerleave', () => {
    state.pointerX = null;
  });

  // A scripted driver (screenshots, self-test) can push the same intents.
  state.script = {
    setSteer(left, right) {
      state.left = left;
      state.right = right;
    },
    setFire(on) {
      state.firing = on;
    },
    setPointerX(x) {
      state.pointerX = x;
    },
    tapLaunch() {
      state.launchPressed = true;
    },
    clearPointer() {
      state.pointerX = null;
    },
  };

  // Read and clear the edge-triggered actions.
  state.consumeEdges = () => {
    const edges = {
      launch: state.launchPressed,
      retry: state.retryPressed,
      pause: state.pausePressed,
      mute: state.mutePressed,
    };
    state.launchPressed = false;
    state.retryPressed = false;
    state.pausePressed = false;
    state.mutePressed = false;
    return edges;
  };

  return state;
}
