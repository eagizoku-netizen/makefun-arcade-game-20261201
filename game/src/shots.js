// Deterministic screenshot scenes for ?shot=. Each scene starts a fresh
// world from the seed, then plays it forward with an autopilot that steers
// like a human player: it picks a shard to chase and re-picks from time
// to time, so shards stay on the ring long enough to be seen, and it only
// dodges a rock when the rock is nearly on the ring. The same seed always
// stages the same frame, so the screenshots are the game's real renders.
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, EVENT_OVER, resetRun, stepWorld } from './world.js';
import { angleDelta } from './random.js';

const STEP = 1 / 60;
const TITLE_SECONDS = 6;
const PLAY_SECONDS = 24;
const SURGE_SECONDS = 58;
const OVER_LIMIT_SECONDS = 180;

/** How often the casual pilot re-picks which shard to chase, in seconds. */
const REPICK_SECONDS = 0.75;
/** Seconds ahead the pilot checks for a rock crossing the ring. */
const DANGER_WINDOW = 0.45;

/**
 * One pilot. `dodge` turns rock-dodging on or off; with it off the pilot
 * is reckless and will be caught. `target` is the shard it is chasing.
 */
function makePilot(world, dodge) {
  return {
    target: null,
    retargetIn: 0,
    steer() {
      this.retargetIn -= STEP;
      if (this.target === null || !world.shards.includes(this.target) || this.retargetIn <= 0) {
        const live = world.shards;
        if (live.length === 0) {
          this.target = null;
        } else {
          // Chase a random live shard, not always the nearest: a human
          // player crosses the ring and leaves shards behind.
          this.target = live[Math.floor(world.rng() * live.length)];
          this.retargetIn = REPICK_SECONDS;
        }
      }
      if (dodge) {
        for (const rock of world.asteroids) {
          const timeToRing = (rock.distance - 250) / rock.speed;
          if (timeToRing > 0 && timeToRing < DANGER_WINDOW) {
            const d = angleDelta(world.shipAngle, rock.angle);
            if (Math.abs(d) < 0.5) return d > 0 ? -1 : 1;
          }
        }
      }
      if (this.target === null) return 0;
      const delta = angleDelta(world.shipAngle, this.target.angle);
      if (delta > 0.05) return 1;
      if (delta < -0.05) return -1;
      return 0;
    },
  };
}

function playForward(world, seconds, dodge) {
  const pilot = makePilot(world, dodge);
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = stepWorld(world, STEP, pilot.steer(), null);
    if (events & EVENT_OVER) break;
  }
}

/**
 * Stage the named scene on `world` and return the screen to draw.
 * Names: title, play, surge, over. Anything else stages the title.
 */
export function stageShot(name, world) {
  resetRun(world);
  if (name === 'title') {
    world.screen = SCREEN_TITLE;
    world.promptVisible = true;
    // Let the title starfield twinkle and the orbit marker drift a while.
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) stepWorld(world, STEP, 0, null);
    return SCREEN_TITLE;
  }
  if (name === 'play') {
    playForward(world, PLAY_SECONDS, true);
    return world.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY;
  }
  if (name === 'surge') {
    playForward(world, SURGE_SECONDS, true);
    return world.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY;
  }
  if (name === 'over') {
    // A late-game run: wave 6, where rocks come thick and fast, played by
    // a reckless pilot that never dodges, so the run ends in a game over.
    world.wave = 6;
    world.shardsCollected = 100;
    world.promptVisible = true;
    playForward(world, OVER_LIMIT_SECONDS, false);
    return SCREEN_OVER;
  }
  world.screen = SCREEN_TITLE;
  world.promptVisible = true;
  return SCREEN_TITLE;
}
