// ORBIT HARVEST — entry point. Wires the canvas, the input, the sound
// and the world together, runs the frame loop, and stages deterministic
// screenshot scenes when the URL carries ?shot=.
import { CANVAS } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER,
  EVENT_COLLECT, EVENT_GOLD, EVENT_HIT, EVENT_WAVE, EVENT_OVER,
  createWorld, resetRun, stepWorld,
} from './world.js';
import { drawFrame } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number.parseInt(params.get('seed') ?? '', 10) || 20261201;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const audio = createAudio();
const input = createInput(canvas);
const world = createWorld(seed);
// Best score survives restarts in this browser only.
try {
  world.best = Number.parseInt(window.localStorage.getItem('orbit-harvest-best') ?? '0', 10) || 0;
} catch {
  world.best = 0;
}

function resize() {
  const scale = Math.min(window.innerWidth / CANVAS.width, window.innerHeight / CANVAS.height);
  canvas.width = CANVAS.width;
  canvas.height = CANVAS.height;
  canvas.style.width = `${Math.floor(CANVAS.width * scale)}px`;
  canvas.style.height = `${Math.floor(CANVAS.height * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

function announce(text) {
  status.textContent = text;
}

function handleEvents(events) {
  if (events & EVENT_COLLECT) audio.collect(world.combo);
  if (events & EVENT_GOLD) audio.gold();
  if (events & EVENT_HIT) audio.hit();
  if (events & EVENT_WAVE) audio.wave();
  if (events & EVENT_OVER) {
    audio.over();
    try {
      window.localStorage.setItem('orbit-harvest-best', String(world.best));
    } catch {
      // Best score is a nicety; a blocked store must not break the game.
    }
    announce(`Game over. Final score ${world.score}. Wave ${world.wave}.`);
  }
}

function step(dt) {
  input.poll();
  if (input.state.mutePressed) {
    const muted = audio.toggleMute();
    announce(muted ? 'Sound off.' : 'Sound on.');
  }
  if (input.state.startPressed) {
    audio.unlock();
    if (world.screen === SCREEN_TITLE || world.screen === SCREEN_OVER) {
      resetRun(world);
      announce(`Wave 1. Score 0. Three ships.`);
    }
  }
  // The pointer steers only while the pointer is over the canvas; the
  // keys always work. Pointer angle wins when the mouse moved recently.
  const pointerAngle = input.state.pointerAngle;
  const steer = pointerAngle !== null ? 0 : input.state.steer;
  const events = stepWorld(world, dt, steer, pointerAngle);
  handleEvents(events);
  input.consume();
}

// --- screenshot scenes -----------------------------------------------------
if (shotName !== null) {
  stageShot(shotName, world);
  drawFrame(ctx, world);
  drawFrame(ctx, world);
  window.__shotReady = true;
  window.__shotState = {
    screen: world.screen,
    score: world.score,
    lives: world.lives,
    wave: world.wave,
    combo: world.combo,
    shards: world.shards.length,
    asteroids: world.asteroids.length,
  };
} else {
  // --- live play -----------------------------------------------------------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    drawFrame(ctx, world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
