// ORBIT HARVEST — tuning constants. One place holds every number that
// shapes difficulty, so a wave's feel can be retuned without touching logic.
export const CANVAS = { width: 1280, height: 720 };
export const CENTER = { x: 640, y: 360 };
export const ORBIT_RADIUS = 250;

// The ship sweeps the ring at this angular speed (radians per second).
export const SHIP = {
  turnSpeed: 3.4,
  catchArc: 0.22, // radians of leeway when collecting a shard
  hitArc: 0.26, // radians of leeway when an asteroid crosses the ring
  radius: 20,
};

// A shard lives this long on the ring before it fades uncollected.
export const SHARD = { ttlSeconds: 6.0, basePoints: 10, goldPoints: 50, goldChance: 0.08 };
// Catching shards back-to-back builds a combo; it decays after this many
// seconds without a catch, and the multiplier caps here.
export const COMBO = { windowSeconds: 3.0, step: 0.1, cap: 5.0 };

// Waves advance every N shards collected. Each wave tightens spawn timers
// and speeds the asteroids up.
export const WAVE = {
  shardsPerWave: 20,
  orbIntervalStart: 1.0,
  orbIntervalMin: 0.45,
  asteroidIntervalStart: 2.6,
  asteroidIntervalMin: 0.9,
  asteroidSpeedStart: 150,
  asteroidSpeedPerWave: 22,
};

export const GAME = {
  lives: 3,
  invulnerableSeconds: 1.6,
  shakeSeconds: 0.35,
};
