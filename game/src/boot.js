// NOVA DRIFT — boot and loop. Wires input, sound, world and drawing together,
// runs the fixed 60 Hz simulation, handles the screens, and offers two URL
// modes for verification: ?shot=<scene>&seed=N draws one deterministic frame,
// ?selftest=1 plays the real rules headlessly and reports the result.
import { ARENA } from './tuning.js';
import { createWorld, startGame, stepWorld, STEP } from './world.js';
import { renderWorld } from './render.js';
import { makeInput } from './input.js';
import { makeSoundBank } from './audio.js';
import { seedFromUrl } from './random.js';
import { buildShotScene } from './shots.js';

window.__errors = [];
window.addEventListener('error', (event) => {
  window.__errors.push(String(event.message || event.error || 'error'));
});
window.addEventListener('unhandledrejection', (event) => {
  window.__errors.push('rejection: ' + String(event.reason));
});

const canvas = document.getElementById('game');
canvas.width = ARENA.width;
canvas.height = ARENA.height;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = seedFromUrl();
const world = createWorld(seed);
const input = makeInput(canvas);
const sounds = makeSoundBank();
window.__novaWorld = world;

function drawOnce() {
  renderWorld(ctx, world);
}

// --- deterministic screenshot mode: one frame, no loop ---
const shot = params.get('shot');
if (shot) {
  const scene = buildShotScene(shot, seed);
  Object.assign(world, scene);
  drawOnce();
  document.title = `shot:${shot}:score=${world.score}:wave=${world.wave}`;
} else if (params.get('selftest') === '1') {
  // --- headless self-test: play the real rules, then report ---
  const report = { seed, errors: window.__errors };
  try {
    startGame(world);
    const testInput = { left: false, right: false, firing: true, pointerX: null };
    // Autopilot-lite: chase the lowest foe's x, always firing.
    for (let i = 0; i < 60 * 15; i++) {
      let target = null;
      for (const foe of world.foes) {
        if (!target || foe.y > target.y) target = foe;
      }
      testInput.left = target !== null && target.x < world.ship.x - 8;
      testInput.right = target !== null && target.x > world.ship.x + 8;
      stepWorld(world, testInput, sounds);
      if (world.screen === 'over') break;
    }
    drawOnce();
    // Count painted (non-black) pixels across a coarse grid.
    const data = ctx.getImageData(0, 0, ARENA.width, ARENA.height).data;
    let painted = 0;
    let sampled = 0;
    for (let y = 0; y < ARENA.height; y += 8) {
      for (let x = 0; x < ARENA.width; x += 8) {
        const o = (y * ARENA.width + x) * 4;
        sampled++;
        if (data[o] > 12 || data[o + 1] > 12 || data[o + 2] > 12) painted++;
      }
    }
    report.screen = world.screen;
    report.score = world.score;
    report.kills = world.stats.kills;
    report.shotsFired = world.stats.shots;
    report.wave = world.wave;
    report.lives = world.lives;
    report.bulletsOnScreen = world.bullets.length;
    report.foesOnScreen = world.foes.length;
    report.paintedPixels = painted;
    report.sampledPixels = sampled;
    report.ok = world.stats.kills > 0 && world.score > 0 && painted > 200;
  } catch (e) {
    report.ok = false;
    report.exception = String(e && e.stack ? e.stack : e);
  }
  report.errors = window.__errors;
  const pre = document.getElementById('selftest');
  if (pre) pre.textContent = JSON.stringify(report);
  document.title = 'selftest:' + (report.ok ? 'PASS' : 'FAIL');
} else {
  // --- normal play: fixed-step loop with screen flow ---
  window.addEventListener('keydown', () => sounds.unlock(), { once: false });
  canvas.addEventListener('pointerdown', () => sounds.unlock(), { once: false });

  let last = performance.now();
  let accumulator = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    accumulator += elapsed;

    const edges = input.consumeEdges();
    if (edges.mute) {
      const muted = sounds.toggleMute();
      document.getElementById('mute-state').textContent = muted ? 'MUTED (M)' : 'SOUND ON (M)';
    }
    if (edges.launch && world.screen === 'title') {
      sounds.unlock();
      startGame(world);
    }
    if (edges.retry && (world.screen === 'over' || world.screen === 'playing')) {
      sounds.unlock();
      startGame(world);
    }
    if (edges.pause && (world.screen === 'playing' || world.screen === 'paused')) {
      world.screen = world.screen === 'playing' ? 'paused' : 'playing';
    }

    if (world.screen === 'playing') {
      while (accumulator >= STEP) {
        stepWorld(world, input, sounds);
        accumulator -= STEP;
        if (world.screen !== 'playing') break;
      }
    } else {
      // Title twinkle and game-over blink still advance.
      world.time += elapsed;
      accumulator = 0;
    }
    drawOnce();
  }
  requestAnimationFrame(frame);
}
