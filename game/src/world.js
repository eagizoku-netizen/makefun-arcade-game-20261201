// The game world: one ship on a ring around a star, shards to collect,
// asteroids that cross the ring, waves, combo scoring and lives. Pure
// logic — no canvas, no DOM — so the same step function drives live play
// and the deterministic screenshot scenes.
import { CANVAS, CENTER, ORBIT_RADIUS, SHIP, SHARD, COMBO, WAVE, GAME } from './config.js';
import { makeRng, range, angleDelta } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** Events a step can report, as a bitmask the caller reads. */
export const EVENT_NONE = 0;
export const EVENT_COLLECT = 1;
export const EVENT_GOLD = 2;
export const EVENT_HIT = 4;
export const EVENT_WAVE = 8;
export const EVENT_OVER = 16;

/** A fresh, empty state. */
export function createWorld(seed) {
  return {
    rng: makeRng(seed),
    screen: SCREEN_TITLE,
    time: 0,
    shipAngle: -Math.PI / 2,
    shipSpeed: 0,
    score: 0,
    best: 0,
    combo: 0,
    comboTimer: 0,
    lives: GAME.lives,
    wave: 1,
    shardsCollected: 0,
    shards: [],
    asteroids: [],
    particles: [],
    stars: makeStarfield(makeRng(seed ^ 0x9e3779b9)),
    orbTimer: 0.6,
    asteroidTimer: 2.0,
    invulnerable: 0,
    shake: 0,
    flash: 0,
    lastHitCause: '',
    waveBanner: 0,
    // Screenshot scenes set this so the "press to start" prompt is always
    // visible in the staged frame instead of mid-blink.
    promptVisible: false,
  };
}

function makeStarfield(rng) {
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: rng() * CANVAS.width,
      y: rng() * CANVAS.height,
      size: 0.6 + rng() * 1.8,
      twinkle: rng() * Math.PI * 2,
      speed: 0.3 + rng() * 1.2,
    });
  }
  return stars;
}

/** Reset a run (score, lives, wave) but keep the starfield and best. */
export function resetRun(world) {
  world.score = 0;
  world.combo = 0;
  world.comboTimer = 0;
  world.lives = GAME.lives;
  world.wave = 1;
  world.shardsCollected = 0;
  world.shards = [];
  world.asteroids = [];
  world.particles = [];
  world.shipAngle = -Math.PI / 2;
  world.shipSpeed = 0;
  world.orbTimer = 0.6;
  world.asteroidTimer = 2.2;
  world.invulnerable = 0;
  world.shake = 0;
  world.flash = 0;
  world.lastHitCause = '';
  world.waveBanner = 0;
  world.screen = SCREEN_PLAY;
}

function spawnShard(world, angle) {
  const gold = world.rng() < SHARD.goldChance;
  world.shards.push({
    angle: angle !== undefined ? angle : world.rng() * Math.PI * 2,
    age: 0,
    ttl: SHARD.ttlSeconds,
    gold,
    spin: range(world.rng, 0, Math.PI * 2),
  });
}

/** Drop one shard, or a small cluster of three near one angle. */
function spawnShardEvent(world) {
  if (world.rng() < 0.3) {
    const base = world.rng() * Math.PI * 2;
    spawnShard(world, base - 0.28);
    spawnShard(world, base);
    spawnShard(world, base + 0.28);
  } else {
    spawnShard(world);
  }
}

function spawnAsteroid(world) {
  const speed = WAVE.asteroidSpeedStart + (world.wave - 1) * WAVE.asteroidSpeedPerWave;
  world.asteroids.push({
    angle: world.rng() * Math.PI * 2,
    distance: ORBIT_RADIUS + 420,
    speed: speed * range(world.rng, 0.85, 1.2),
    radius: range(world.rng, 16, 30),
    rotation: range(world.rng, 0, Math.PI * 2),
    spin: range(world.rng, -1.6, 1.6),
    crossed: false,
  });
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = world.rng() * Math.PI * 2;
    const v = range(world.rng, speed * 0.3, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: range(world.rng, 0.3, 0.7),
      maxLife: 0.7,
      color,
      size: range(world.rng, 2, 5),
    });
  }
}

function shipPosition(world) {
  return {
    x: CENTER.x + Math.cos(world.shipAngle) * ORBIT_RADIUS,
    y: CENTER.y + Math.sin(world.shipAngle) * ORBIT_RADIUS,
  };
}

/**
 * Advance the world by `dt` seconds. `steer` is -1, 0 or 1 from the keys,
 * or a target angle from the pointer/autopilot. Returns an event bitmask.
 */
export function stepWorld(world, dt, steer, pointerAngle) {
  let events = EVENT_NONE;
  world.time += dt;

  // Starfield twinkle always runs, even on the title screen.
  for (const star of world.stars) star.twinkle += dt * star.speed;

  if (world.screen !== SCREEN_PLAY) {
    if (world.shake > 0) world.shake = Math.max(0, world.shake - dt);
    if (world.flash > 0) world.flash = Math.max(0, world.flash - dt);
    return events;
  }

  // --- steering -----------------------------------------------------------
  if (pointerAngle !== null && pointerAngle !== undefined) {
    const delta = angleDelta(world.shipAngle, pointerAngle);
    const maxTurn = SHIP.turnSpeed * dt;
    world.shipAngle += Math.max(-maxTurn, Math.min(maxTurn, delta));
  } else if (steer !== 0) {
    world.shipAngle += steer * SHIP.turnSpeed * dt;
  }
  world.shipAngle %= Math.PI * 2;

  // --- combo decay --------------------------------------------------------
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }
  if (world.invulnerable > 0) world.invulnerable -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt);
  if (world.waveBanner > 0) world.waveBanner -= dt;

  // --- spawning -----------------------------------------------------------
  const orbInterval = Math.max(
    WAVE.orbIntervalMin,
    WAVE.orbIntervalStart - (world.wave - 1) * 0.12,
  );
  world.orbTimer -= dt;
  if (world.orbTimer <= 0) {
    spawnShardEvent(world);
    world.orbTimer = orbInterval * range(world.rng, 0.8, 1.25);
  }
  const asteroidInterval = Math.max(
    WAVE.asteroidIntervalMin,
    WAVE.asteroidIntervalStart - (world.wave - 1) * 0.22,
  );
  world.asteroidTimer -= dt;
  if (world.asteroidTimer <= 0) {
    spawnAsteroid(world);
    world.asteroidTimer = asteroidInterval * range(world.rng, 0.8, 1.25);
  }

  // --- shards: age, expire, collect ---------------------------------------
  const ship = shipPosition(world);
  for (let i = world.shards.length - 1; i >= 0; i -= 1) {
    const shard = world.shards[i];
    shard.age += dt;
    shard.spin += dt * 2;
    if (shard.age >= shard.ttl) {
      // An uncollected shard breaks the combo — collecting is the skill.
      if (world.combo > 0) world.combo = 0;
      world.shards.splice(i, 1);
      continue;
    }
    if (Math.abs(angleDelta(world.shipAngle, shard.angle)) < SHIP.catchArc) {
      const multiplier = 1 + Math.min(world.combo, 40) * COMBO.step;
      const capped = Math.min(multiplier, COMBO.cap);
      const points = Math.round((shard.gold ? SHARD.goldPoints : SHARD.basePoints) * capped);
      world.score += points;
      world.combo = Math.min(world.combo + 1, 99);
      world.comboTimer = COMBO.windowSeconds;
      world.shardsCollected += 1;
      const x = CENTER.x + Math.cos(shard.angle) * ORBIT_RADIUS;
      const y = CENTER.y + Math.sin(shard.angle) * ORBIT_RADIUS;
      burst(world, x, y, shard.gold ? '#ffd54a' : '#5ee6ff', shard.gold ? 18 : 10, 160);
      world.shards.splice(i, 1);
      events |= shard.gold ? EVENT_GOLD : EVENT_COLLECT;
      if (world.shardsCollected % WAVE.shardsPerWave === 0) {
        world.wave += 1;
        world.waveBanner = 2.0;
        events |= EVENT_WAVE;
      }
    }
  }

  // --- asteroids: fly inward, hit on ring crossing ------------------------
  for (let i = world.asteroids.length - 1; i >= 0; i -= 1) {
    const rock = world.asteroids[i];
    rock.distance -= rock.speed * dt;
    rock.rotation += rock.spin * dt;
    if (!rock.crossed && rock.distance <= ORBIT_RADIUS + rock.radius) {
      rock.crossed = true;
      if (
        world.invulnerable <= 0 &&
        Math.abs(angleDelta(world.shipAngle, rock.angle)) < SHIP.hitArc
      ) {
        world.lives -= 1;
        world.combo = 0;
        world.comboTimer = 0;
        world.invulnerable = GAME.invulnerableSeconds;
        world.shake = GAME.shakeSeconds;
        world.flash = 0.35;
        world.lastHitCause = 'A rock crossed the ring right on your ship.';
        burst(world, ship.x, ship.y, '#ff5a4e', 26, 260);
        events |= EVENT_HIT;
        if (world.lives <= 0) {
          world.screen = SCREEN_OVER;
          if (world.score > world.best) world.best = world.score;
          events |= EVENT_OVER;
          return events;
        }
      }
    }
    if (rock.distance < 40) world.asteroids.splice(i, 1);
  }

  // --- particles ----------------------------------------------------------
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
    if (p.life <= 0) world.particles.splice(i, 1);
  }

  return events;
}

/** Current score multiplier from the combo (1.0x .. COMBO.cap). */
export function comboMultiplier(world) {
  return Math.min(1 + world.combo * COMBO.step, COMBO.cap);
}
