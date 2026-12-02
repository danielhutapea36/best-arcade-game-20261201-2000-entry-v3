// NOVA DRIFT — the world: state, rules, movement, collisions, waves, combo,
// graze, pickups and scoring. Pure logic: no canvas, no DOM, no sound files.
// It steps at a fixed 60 Hz so a game played from a seed always plays the same.
import { ARENA, SHIP, FOES, WAVE, COMBO, PICKUP, PLAYER, SCORE } from './tuning.js';
import { makeSeededRandom } from './random.js';

const STEP = 1 / 60;

function readHiScore() {
  try {
    return Number.parseInt(window.localStorage.getItem(SCORE.hiKey), 10) || 0;
  } catch (_e) {
    return 0;
  }
}

function writeHiScore(value) {
  try {
    window.localStorage.setItem(SCORE.hiKey, String(value));
  } catch (_e) {
    // Private mode or no storage: the hi-score simply does not persist.
  }
}

// A fresh world, ready for the title screen.
export function createWorld(seed) {
  const rng = makeSeededRandom(seed);
  const stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({
      x: rng.range(0, ARENA.width),
      y: rng.range(0, ARENA.height),
      size: rng.range(0.6, 2.2),
      layer: rng.pick([0.25, 0.5, 1]),
      twinkle: rng.range(0, Math.PI * 2),
    });
  }
  const nebulas = [];
  const nebColors = ['#1d2b6b', '#4b1d6b', '#0d4b4b', '#6b1d3a'];
  for (let i = 0; i < 6; i++) {
    nebulas.push({
      x: rng.range(0, ARENA.width),
      y: rng.range(0, ARENA.height),
      r: rng.range(120, 260),
      color: nebColors[i % nebColors.length],
    });
  }
  return {
    seed,
    rng,
    screen: 'title',
    time: 0,
    score: 0,
    hiScore: readHiScore(),
    newBest: false,
    wave: 1,
    lives: PLAYER.lives,
    ship: {
      x: SHIP.startX,
      vx: 0,
      invulnerable: 0,
      shield: false,
      shieldTimer: 0,
      spreadTimer: 0,
      rapidTimer: 0,
      fireCooldown: 0,
      trail: [],
    },
    bullets: [],
    foes: [],
    pickups: [],
    particles: [],
    floaters: [],
    combo: { chain: 0, mult: 1, timer: 0 },
    stats: { kills: 0, grazes: 0, shots: 0, wavesCleared: 0 },
    roster: [],
    spawnTimer: 0,
    bannerTimer: 0,
    bannerText: '',
    shakeTime: 0,
    flashTime: 0,
    stars,
    nebulas,
  };
}

// Build the spawn roster for a wave: a shuffled list of foe kinds that grows
// and gets harder as waves rise.
export function buildRoster(world, wave) {
  const rng = world.rng;
  const count = WAVE.baseCount + WAVE.perWave * (wave - 1);
  const kinds = ['ember', 'ember', 'ember'];
  if (wave >= WAVE.weaverFromWave) kinds.push('weaver', 'weaver');
  if (wave >= WAVE.splitterFromWave) kinds.push('splitter');
  if (wave >= WAVE.chaserFromWave) kinds.push('chaser', 'chaser');
  if (wave >= 6) kinds.push('splitter', 'weaver');
  if (wave >= 8) kinds.push('chaser');
  const roster = [];
  for (let i = 0; i < count; i++) roster.push(rng.pick(kinds));
  // Shuffle so the wave never opens the same way twice.
  for (let i = roster.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [roster[i], roster[j]] = [roster[j], roster[i]];
  }
  return roster;
}

export function startWave(world, wave) {
  world.wave = wave;
  world.roster = buildRoster(world, wave);
  world.spawnTimer = 0.4;
  world.bannerTimer = WAVE.bannerSeconds;
  world.bannerText = `WAVE ${wave}`;
}

export function startGame(world) {
  world.screen = 'playing';
  world.time = 0;
  world.score = 0;
  world.newBest = false;
  world.lives = PLAYER.lives;
  world.ship.x = SHIP.startX;
  world.ship.vx = 0;
  world.ship.invulnerable = 0;
  world.ship.shield = false;
  world.ship.shieldTimer = 0;
  world.ship.spreadTimer = 0;
  world.ship.rapidTimer = 0;
  world.ship.fireCooldown = 0;
  world.ship.trail = [];
  world.bullets = [];
  world.foes = [];
  world.pickups = [];
  world.particles = [];
  world.floaters = [];
  world.combo = { chain: 0, mult: 1, timer: 0 };
  world.stats = { kills: 0, grazes: 0, shots: 0, wavesCleared: 0 };
  world.shakeTime = 0;
  world.flashTime = 0;
  startWave(world, 1);
}

function spawnFoe(world, kind) {
  const def = FOES[kind];
  const speedScale = 1 + WAVE.speedGainPerWave * (world.wave - 1);
  const foe = {
    kind,
    x: world.rng.range(30, ARENA.width - 30),
    baseX: 0,
    y: -30,
    vx: 0,
    vy: world.rng.range(def.speedMin, def.speedMax) * speedScale,
    radius: def.radius,
    hp: def.hp,
    score: def.score,
    grazed: false,
    swayPhase: world.rng.range(0, Math.PI * 2),
    swaySpeed: world.rng.range(1.6, 2.6),
    swayAmp: world.rng.range(46, 84),
    spin: world.rng.range(-1.4, 1.4),
    angle: world.rng.range(0, Math.PI * 2),
  };
  foe.baseX = foe.x;
  world.foes.push(foe);
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = world.rng.range(0, Math.PI * 2);
    const v = world.rng.range(speed * 0.3, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: world.rng.range(0.35, 0.8),
      maxLife: 0.8,
      color,
      size: world.rng.range(2, 5),
    });
  }
}

function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color: color || '#ffffff', life: 0.9, maxLife: 0.9 });
}

function awardKill(world, foe, sounds) {
  const combo = world.combo;
  if (combo.timer > 0) combo.chain += 1;
  else combo.chain = 1;
  combo.mult = Math.min(1 + (combo.chain - 1) * COMBO.stepBonus, COMBO.maxMultiplier);
  combo.timer = COMBO.windowSeconds;
  const gained = Math.round(foe.score * combo.mult);
  world.score += gained;
  world.stats.kills += 1;
  addFloater(world, foe.x, foe.y, `+${gained}`, FOES[foe.kind].color);
  burst(world, foe.x, foe.y, FOES[foe.kind].color, foe.kind === 'splitter' ? 26 : 14, 260);
  if (sounds) sounds.explosion();
  if (foe.kind === 'splitter') {
    for (let i = -1; i <= 1; i++) {
      world.foes.push({
        kind: 'mini',
        x: foe.x + i * 26,
        baseX: foe.x + i * 26,
        y: foe.y + 8,
        vx: i * 60,
        vy: world.rng.range(FOES.mini.speedMin, FOES.mini.speedMax),
        radius: FOES.mini.radius,
        hp: 1,
        score: FOES.mini.score,
        grazed: false,
        swayPhase: 0,
        swaySpeed: 0,
        swayAmp: 0,
        spin: 0,
        angle: 0,
      });
    }
  }
  if (world.rng.next() < PICKUP.dropChance) {
    world.pickups.push({
      kind: world.rng.pick(PICKUP.kinds),
      x: foe.x,
      y: foe.y,
      vx: 0,
      vy: PICKUP.fallSpeed,
      life: PICKUP.lifetimeSeconds,
    });
  }
}

function applyPickup(world, pickup, sounds) {
  const ship = world.ship;
  if (pickup.kind === 'spread') ship.spreadTimer = PICKUP.spreadSeconds;
  else if (pickup.kind === 'rapid') ship.rapidTimer = PICKUP.rapidSeconds;
  else if (pickup.kind === 'shield') {
    ship.shield = true;
    ship.shieldTimer = PICKUP.shieldSeconds;
  }
  addFloater(world, ship.x, SHIP.y - 30, pickup.kind.toUpperCase() + '!', PICKUP.colors[pickup.kind]);
  if (sounds) sounds.pickup();
}

function loseLife(world, foe, sounds) {
  const ship = world.ship;
  if (ship.shield) {
    ship.shield = false;
    ship.shieldTimer = 0;
    ship.invulnerable = 1.2;
    burst(world, ship.x, SHIP.y, '#4fd8ff', 18, 300);
    if (sounds) sounds.shieldPop();
    return;
  }
  world.lives -= 1;
  world.combo = { chain: 0, mult: 1, timer: 0 };
  ship.invulnerable = SHIP.invulnerableSeconds;
  ship.spreadTimer = 0;
  ship.rapidTimer = 0;
  world.shakeTime = 0.4;
  world.flashTime = 0.25;
  burst(world, ship.x, SHIP.y, '#ff5e5e', 30, 340);
  if (foe) {
    const i = world.foes.indexOf(foe);
    if (i >= 0) world.foes.splice(i, 1);
  }
  if (world.lives <= 0) {
    world.screen = 'over';
    if (world.score > world.hiScore) {
      world.hiScore = world.score;
      world.newBest = true;
      writeHiScore(world.score);
    }
    if (sounds) sounds.gameOver();
  } else if (sounds) {
    sounds.hit();
  }
}

function fireBullets(world, sounds) {
  const ship = world.ship;
  const interval = ship.rapidTimer > 0 ? SHIP.rapidInterval : SHIP.fireInterval;
  if (ship.fireCooldown > 0) return;
  ship.fireCooldown = interval;
  world.stats.shots += 1;
  const angles = ship.spreadTimer > 0 ? [-0.16, 0, 0.16] : [0];
  for (const a of angles) {
    world.bullets.push({
      x: ship.x,
      y: SHIP.y - 22,
      vx: Math.sin(a) * SHIP.bulletSpeed,
      vy: -Math.cos(a) * SHIP.bulletSpeed,
      radius: SHIP.bulletRadius,
    });
  }
  if (sounds) sounds.shoot();
}

// One fixed step of the simulation. Input is the object makeInput returns.
export function stepWorld(world, input, sounds) {
  const dt = STEP;
  const ship = world.ship;
  world.time += dt;

  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (world.shakeTime > 0) world.shakeTime -= dt;
  if (world.flashTime > 0) world.flashTime -= dt;
  if (ship.invulnerable > 0) ship.invulnerable -= dt;
  if (ship.shieldTimer > 0) {
    ship.shieldTimer -= dt;
    if (ship.shieldTimer <= 0) ship.shield = false;
  }
  if (ship.spreadTimer > 0) ship.spreadTimer -= dt;
  if (ship.rapidTimer > 0) ship.rapidTimer -= dt;
  if (ship.fireCooldown > 0) ship.fireCooldown -= dt;
  if (world.combo.timer > 0) {
    world.combo.timer -= dt;
    if (world.combo.timer <= 0) {
      world.combo.chain = 0;
      world.combo.mult = 1;
    }
  }

  // --- steering: acceleration with friction; pointer chases the cursor ---
  const steeringKeys = input.left || input.right;
  if (input.left) ship.vx -= SHIP.accel * dt;
  if (input.right) ship.vx += SHIP.accel * dt;
  if (!steeringKeys && input.pointerX !== null && input.pointerX !== undefined) {
    const dx = input.pointerX - ship.x;
    ship.vx += Math.max(-1, Math.min(1, dx / 60)) * SHIP.accel * dt;
  }
  ship.vx -= ship.vx * SHIP.friction * dt;
  ship.vx = Math.max(-SHIP.maxSpeed, Math.min(SHIP.maxSpeed, ship.vx));
  ship.x += ship.vx * dt;
  if (ship.x < 22) { ship.x = 22; ship.vx = 0; }
  if (ship.x > ARENA.width - 22) { ship.x = ARENA.width - 22; ship.vx = 0; }
  ship.trail.push({ x: ship.x, y: SHIP.y });
  if (ship.trail.length > SHIP.trailLength) ship.trail.shift();

  // --- firing ---
  if (input.firing) fireBullets(world, sounds);

  // --- spawning ---
  if (world.roster.length > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      spawnFoe(world, world.roster.shift());
      const gap = Math.max(
        WAVE.spawnGapMin,
        WAVE.spawnGapStart - 0.05 * (world.wave - 1),
      );
      world.spawnTimer = gap * world.rng.range(0.7, 1.3);
    }
  }

  // --- bullets ---
  for (let i = world.bullets.length - 1; i >= 0; i--) {
    const b = world.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y < -20 || b.x < -20 || b.x > ARENA.width + 20) world.bullets.splice(i, 1);
  }

  // --- foes: fall, weave, chase ---
  for (let i = world.foes.length - 1; i >= 0; i--) {
    const f = world.foes[i];
    f.angle += f.spin * dt;
    if (f.kind === 'weaver') {
      f.swayPhase += f.swaySpeed * dt;
      f.x = f.baseX + Math.sin(f.swayPhase) * f.swayAmp;
    } else if (f.kind === 'chaser') {
      const dx = ship.x - f.x;
      f.vx += Math.max(-1, Math.min(1, dx / 80)) * 320 * dt;
      f.vx = Math.max(-190, Math.min(190, f.vx));
      f.x += f.vx * dt;
    } else if (f.kind === 'mini') {
      f.x += f.vx * dt;
    }
    f.y += f.vy * dt;
    if (f.y > ARENA.height + 40) world.foes.splice(i, 1);
  }

  // --- bullet hits ---
  for (let i = world.bullets.length - 1; i >= 0; i--) {
    const b = world.bullets[i];
    let spent = false;
    for (let j = world.foes.length - 1; j >= 0; j--) {
      const f = world.foes[j];
      const dx = b.x - f.x;
      const dy = b.y - f.y;
      const rr = b.radius + f.radius;
      if (dx * dx + dy * dy < rr * rr) {
        spent = true;
        f.hp -= 1;
        burst(world, b.x, b.y, '#ffffff', 3, 120);
        if (f.hp <= 0) {
          world.foes.splice(j, 1);
          awardKill(world, f, sounds);
        }
        break;
      }
    }
    if (spent) world.bullets.splice(i, 1);
  }

  // --- pickups: fall, magnet, collect, expire ---
  for (let i = world.pickups.length - 1; i >= 0; i--) {
    const p = world.pickups[i];
    p.life -= dt;
    if (p.life <= 0) {
      world.pickups.splice(i, 1);
      continue;
    }
    const dx = ship.x - p.x;
    const dy = SHIP.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < PICKUP.magnetRadius && d > 1) {
      p.vx += (dx / d) * PICKUP.magnetPull * dt;
      p.vy += (dy / d) * PICKUP.magnetPull * dt;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (d < SHIP.radius + 18) {
      applyPickup(world, p, sounds);
      world.pickups.splice(i, 1);
    } else if (p.y > ARENA.height + 20) {
      world.pickups.splice(i, 1);
    }
  }

  // --- graze and collision with the ship ---
  if (ship.invulnerable <= 0) {
    for (let j = world.foes.length - 1; j >= 0; j--) {
      const f = world.foes[j];
      const dx = f.x - ship.x;
      const dy = f.y - SHIP.y;
      const d = Math.hypot(dx, dy);
      const touch = f.radius + SHIP.radius;
      if (d < touch) {
        loseLife(world, f, sounds);
        if (world.screen !== 'playing') return;
        break;
      }
      if (!f.grazed && d < touch + COMBO.grazeDistance) {
        f.grazed = true;
        world.score += COMBO.grazeScore;
        world.stats.grazes += 1;
        addFloater(world, f.x, f.y - 18, `GRAZE +${COMBO.grazeScore}`, '#9be8ff');
        if (sounds) sounds.graze();
      }
    }
  }

  // --- particles and floating text ---
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.floaters.length - 1; i >= 0; i--) {
    const f = world.floaters[i];
    f.life -= dt;
    f.y -= 34 * dt;
    if (f.life <= 0) world.floaters.splice(i, 1);
  }

  // --- wave clear ---
  if (world.roster.length === 0 && world.foes.length === 0 && world.screen === 'playing') {
    const bonus = WAVE.clearBonusBase + WAVE.clearBonusPerWave * world.wave;
    world.score += bonus;
    world.stats.wavesCleared += 1;
    addFloater(world, ARENA.width / 2, ARENA.height / 2 - 40, `WAVE BONUS +${bonus}`, '#ffe66d');
    if (sounds) sounds.waveClear();
    startWave(world, world.wave + 1);
  }
}

export { STEP };
