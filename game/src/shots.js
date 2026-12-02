// NOVA DRIFT — deterministic screenshot scenes. Each scene builds a fresh
// world from a seed and drives it forward with a scripted autopilot that uses
// the real rules (the same step function the game loop uses), then hands the
// world back so the page draws exactly one frame. ?shot=title|play|wave|over
// with ?seed=N reproduces the same picture every time.
import { createWorld, startGame, stepWorld } from './world.js';

const silentSounds = {
  shoot() {},
  explosion() {},
  hit() {},
  pickup() {},
  graze() {},
  waveClear() {},
  gameOver() {},
  shieldPop() {},
};

function autopilotInput() {
  return { left: false, right: false, firing: false, pointerX: null };
}

// Steer toward the lowest foe (closest to the ship) and keep firing.
// If a foe is nearly on top of the ship, sidestep away from it instead.
function driveAutopilot(world, input, idle) {
  input.left = false;
  input.right = false;
  input.firing = !idle;
  input.pointerX = null;
  if (idle) return;
  const shipX = world.ship.x;
  let threat = null;
  let target = null;
  for (const foe of world.foes) {
    if (foe.y > 420 && Math.abs(foe.x - shipX) < 56) {
      if (!threat || foe.y > threat.y) threat = foe;
    }
    if (!target || foe.y > target.y) target = foe;
  }
  if (threat) {
    if (threat.x >= shipX) input.left = true;
    else input.right = true;
    return;
  }
  if (target) {
    if (target.x < shipX - 8) input.left = true;
    else if (target.x > shipX + 8) input.right = true;
  }
}

function runSteps(world, input, steps, idleAfter) {
  for (let i = 0; i < steps; i++) {
    const idle = idleAfter !== null && i >= idleAfter;
    driveAutopilot(world, input, idle);
    stepWorld(world, input, silentSounds);
    if (world.screen === 'over') break;
  }
}

export function buildShotScene(kind, seed) {
  const world = createWorld(seed);
  const input = autopilotInput();

  if (kind === 'title') {
    // Let the title twinkle settle for a moment, then draw it as-is.
    world.time = 1.4;
    return world;
  }

  startGame(world);

  if (kind === 'play') {
    // Twelve seconds of real play: kills, bullets, combo, maybe a pickup.
    runSteps(world, input, 60 * 12, null);
    return world;
  }

  if (kind === 'wave') {
    // Play until the second wave's banner is freshly up.
    for (let i = 0; i < 60 * 120; i++) {
      driveAutopilot(world, input, false);
      stepWorld(world, input, silentSounds);
      if (world.wave >= 2 && world.bannerTimer > 1.4) break;
      if (world.screen === 'over') break;
    }
    return world;
  }

  if (kind === 'over') {
    // Play well for a while to earn a score, then stop dodging and let the
    // embers take the ship down, three lives, for a real game-over screen.
    runSteps(world, input, 60 * 22, 60 * 22);
    let guard = 0;
    while (world.screen !== 'over' && guard < 60 * 90) {
      driveAutopilot(world, input, true);
      stepWorld(world, input, silentSounds);
      guard++;
    }
    return world;
  }

  return world;
}

export { silentSounds };
