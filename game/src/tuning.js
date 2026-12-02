// NOVA DRIFT — tuning constants. One place for every number the game plays by,
// so balance can be changed without touching the rules or the drawing.
export const ARENA = { width: 960, height: 640 };

export const SHIP = {
  startX: 480,
  y: 566,
  radius: 14,
  accel: 2600,
  maxSpeed: 540,
  friction: 5.2,
  fireInterval: 0.16,
  rapidInterval: 0.085,
  bulletSpeed: 820,
  bulletRadius: 4,
  invulnerableSeconds: 2.5,
  trailLength: 14,
};

export const BULLET = { speed: 820, radius: 4, damage: 1 };

// Enemy kinds. Each has its own colour, size, speed band, hit points and value.
// Later waves unlock the harder kinds.
export const FOES = {
  ember:   { radius: 16, hp: 1, speedMin: 72,  speedMax: 118, score: 50,  color: '#ffb02e', glow: '#ff7a1a', sides: 3 },
  weaver:  { radius: 15, hp: 1, speedMin: 92,  speedMax: 138, score: 80,  color: '#ff4fd8', glow: '#c724b1', sides: 6 },
  splitter:{ radius: 24, hp: 3, speedMin: 54,  speedMax: 84,  score: 150, color: '#7dff5e', glow: '#37b24d', sides: 4 },
  mini:    { radius: 9,  hp: 1, speedMin: 132, speedMax: 178, score: 30,  color: '#ffe66d', glow: '#f2c200', sides: 3 },
  chaser:  { radius: 17, hp: 2, speedMin: 104, speedMax: 148, score: 120, color: '#4fd8ff', glow: '#1a7fff', sides: 5 },
};

// Which kinds may appear on a wave, and how the roster grows.
export const WAVE = {
  baseCount: 7,
  perWave: 3,
  spawnGapStart: 0.85,
  spawnGapMin: 0.30,
  speedGainPerWave: 0.07,
  chaserFromWave: 4,
  splitterFromWave: 2,
  weaverFromWave: 2,
  bannerSeconds: 2.2,
  clearBonusBase: 200,
  clearBonusPerWave: 100,
};

export const COMBO = {
  windowSeconds: 2.2,
  stepBonus: 0.25,
  maxMultiplier: 5,
  grazeScore: 15,
  grazeDistance: 36,
};

export const PICKUP = {
  dropChance: 0.22,
  fallSpeed: 92,
  magnetRadius: 120,
  magnetPull: 420,
  lifetimeSeconds: 9,
  spreadSeconds: 12,
  rapidSeconds: 8,
  shieldSeconds: 20,
  kinds: ['spread', 'rapid', 'shield'],
  colors: { spread: '#ff4fd8', rapid: '#ffe66d', shield: '#4fd8ff' },
};

export const PLAYER = { lives: 3 };

export const SCORE = {
  padWidth: 6,
  hiKey: 'nova-drift-hiscore-v3',
};
