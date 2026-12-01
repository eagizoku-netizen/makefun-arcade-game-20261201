// All canvas drawing: the starfield, the star, the orbit ring, the ship,
// shards, asteroids, particles, and the arcade HUD (score on top, lives
// in a corner, wave number, game-over final score). Nothing here mutates
// the world; it only reads it.
import { CANVAS, CENTER, ORBIT_RADIUS, SHIP } from './config.js';
import { comboMultiplier } from './world.js';

const FONT_DISPLAY = '700 44px "Arial Black", Arial, sans-serif';
const FONT_HUD = '700 26px Arial, sans-serif';
const FONT_SMALL = '700 16px Arial, sans-serif';
const FONT_TITLE = '900 84px "Arial Black", Arial, sans-serif';

/** Draw one jagged rock polygon, centred at (x, y) with the given radius. */
function drawRock(ctx, x, y, radius, rotation, seed) {
  ctx.beginPath();
  const points = 9;
  for (let i = 0; i <= points; i += 1) {
    const a = rotation + (i / points) * Math.PI * 2;
    const wobble = 0.78 + 0.22 * Math.sin(seed * 7.3 + i * 2.7);
    const r = radius * wobble;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#8a6f5c';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#e8b08a';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - radius * 0.25, y - radius * 0.2, radius * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = '#6b5344';
  ctx.fill();
}

/** Draw the harvester ship at its ring position, nose pointing outward. */
function drawShip(ctx, world, x, y) {
  const blink = world.invulnerable > 0 && Math.floor(world.time * 12) % 2 === 0;
  if (blink) return; // invulnerability flicker
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(world.shipAngle + Math.PI / 2);
  ctx.shadowColor = '#5ee6ff';
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.moveTo(0, -SHIP.radius);
  ctx.lineTo(SHIP.radius * 0.78, SHIP.radius * 0.85);
  ctx.lineTo(0, SHIP.radius * 0.42);
  ctx.lineTo(-SHIP.radius * 0.78, SHIP.radius * 0.85);
  ctx.closePath();
  ctx.fillStyle = '#37c8e8';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#eafcff';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -2, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe066';
  ctx.fill();
  ctx.restore();
}

/** Draw the star at the centre of the ring. */
function drawStar(ctx, world) {
  const pulse = 1 + 0.05 * Math.sin(world.time * 2.2);
  const radius = 46 * pulse;
  const glow = ctx.createRadialGradient(CENTER.x, CENTER.y, 4, CENTER.x, CENTER.y, radius * 2.6);
  glow.addColorStop(0, 'rgba(255, 214, 90, 0.95)');
  glow.addColorStop(0.35, 'rgba(255, 150, 60, 0.55)');
  glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, radius * 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd65a';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#fff3c4';
  ctx.stroke();
  // Rays.
  ctx.strokeStyle = 'rgba(255, 214, 90, 0.8)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + world.time * 0.15;
    ctx.beginPath();
    ctx.moveTo(CENTER.x + Math.cos(a) * (radius + 6), CENTER.y + Math.sin(a) * (radius + 6));
    ctx.lineTo(CENTER.x + Math.cos(a) * (radius + 20), CENTER.y + Math.sin(a) * (radius + 20));
    ctx.stroke();
  }
}

function drawOrbitRing(ctx, world) {
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, ORBIT_RADIUS, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(94, 230, 255, 0.28)';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, ORBIT_RADIUS, world.time * 0.1, world.time * 0.1 + 1.1);
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(94, 230, 255, 0.55)';
  ctx.stroke();
}

function drawShards(ctx, world) {
  for (const shard of world.shards) {
    const x = CENTER.x + Math.cos(shard.angle) * ORBIT_RADIUS;
    const y = CENTER.y + Math.sin(shard.angle) * ORBIT_RADIUS;
    const appear = Math.min(1, shard.age / 0.25);
    const fade = shard.ttl - shard.age < 0.8 ? (shard.ttl - shard.age) / 0.8 : 1;
    const alpha = appear * fade;
    const size = shard.gold ? 15 : 11;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(shard.spin);
    ctx.shadowColor = shard.gold ? '#ffd54a' : '#5ee6ff';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.7, 0);
    ctx.lineTo(0, size);
    ctx.lineTo(-size * 0.7, 0);
    ctx.closePath();
    ctx.fillStyle = shard.gold ? '#ffd54a' : '#5ee6ff';
    ctx.fill();
    ctx.restore();
  }
}

function drawAsteroids(ctx, world) {
  for (const rock of world.asteroids) {
    const x = CENTER.x + Math.cos(rock.angle) * rock.distance;
    const y = CENTER.y + Math.sin(rock.angle) * rock.distance;
    drawRock(ctx, x, y, rock.radius, rock.rotation, rock.angle);
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawLives(ctx, world) {
  const x0 = CANVAS.width - 30;
  const y = 44;
  for (let i = 0; i < 3; i += 1) {
    const x = x0 - i * 34;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI);
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(9, 10);
    ctx.lineTo(0, 5);
    ctx.lineTo(-9, 10);
    ctx.closePath();
    ctx.fillStyle = i < world.lives ? '#37c8e8' : 'rgba(120, 130, 150, 0.35)';
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#9fb4c8';
  ctx.font = FONT_SMALL;
  ctx.textAlign = 'right';
  ctx.fillText('SHIPS', x0 - 3 * 34 - 12, y + 5);
}

function drawHud(ctx, world) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eafcff';
  ctx.font = FONT_DISPLAY;
  ctx.fillText(String(world.score).padStart(6, '0'), CANVAS.width / 2, 56);
  ctx.fillStyle = '#9fb4c8';
  ctx.font = FONT_SMALL;
  ctx.fillText('SCORE', CANVAS.width / 2, 26);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#eafcff';
  ctx.font = FONT_HUD;
  ctx.fillText(`WAVE ${world.wave}`, 28, 52);
  ctx.fillStyle = '#9fb4c8';
  ctx.font = FONT_SMALL;
  ctx.fillText(`BEST ${String(world.best).padStart(6, '0')}`, 28, 78);

  drawLives(ctx, world);

  if (world.combo >= 2) {
    const mult = comboMultiplier(world);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd54a';
    ctx.font = FONT_HUD;
    ctx.fillText(`COMBO x${mult.toFixed(1)}  (${world.combo})`, CANVAS.width / 2, 92);
    const barWidth = 150;
    const frac = Math.max(0, world.comboTimer / 3.0);
    ctx.fillStyle = 'rgba(255, 213, 74, 0.25)';
    ctx.fillRect(CANVAS.width / 2 - barWidth / 2, 100, barWidth, 6);
    ctx.fillStyle = '#ffd54a';
    ctx.fillRect(CANVAS.width / 2 - barWidth / 2, 100, barWidth * frac, 6);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = '#5f7387';
  ctx.font = FONT_SMALL;
  ctx.fillText('CREDIT 01', CANVAS.width - 28, CANVAS.height - 22);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(4, 8, 18, 0.55)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd54a';
  ctx.font = '700 24px Arial, sans-serif';
  ctx.fillText('★  A R C A D E  ★', CANVAS.width / 2, 168);
  ctx.fillStyle = '#eafcff';
  ctx.font = FONT_TITLE;
  ctx.shadowColor = '#5ee6ff';
  ctx.shadowBlur = 26;
  ctx.fillText('ORBIT HARVEST', CANVAS.width / 2, 258);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#9fd8e8';
  ctx.font = '700 22px Arial, sans-serif';
  ctx.fillText('Ride the ring. Catch the star shards. Dodge the rocks.', CANVAS.width / 2, 306);
  ctx.fillStyle = '#eafcff';
  ctx.font = FONT_HUD;
  ctx.fillText('← →  or  MOUSE  to steer', CANVAS.width / 2, 372);
  ctx.fillText('Catch shards in a row to build your combo', CANVAS.width / 2, 408);
  ctx.fillText('Gold shards are worth 5x — rocks cost a ship', CANVAS.width / 2, 444);
  const blink = world.promptVisible || Math.floor(world.time * 1.6) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffd54a';
    ctx.font = '700 30px Arial, sans-serif';
    ctx.fillText('PRESS SPACE OR CLICK TO START', CANVAS.width / 2, 540);
  }
  ctx.fillStyle = '#5f7387';
  ctx.font = FONT_SMALL;
  ctx.fillText('3 SHIPS  ·  M TO MUTE', CANVAS.width / 2, 640);
}

function drawOver(ctx, world) {
  ctx.fillStyle = 'rgba(4, 8, 18, 0.62)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5a4e';
  ctx.font = FONT_TITLE;
  ctx.shadowColor = '#ff5a4e';
  ctx.shadowBlur = 22;
  ctx.fillText('GAME OVER', CANVAS.width / 2, 240);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#eafcff';
  ctx.font = '700 26px Arial, sans-serif';
  ctx.fillText('FINAL SCORE', CANVAS.width / 2, 310);
  ctx.fillStyle = '#ffd54a';
  ctx.font = FONT_DISPLAY;
  ctx.fillText(String(world.score).padStart(6, '0'), CANVAS.width / 2, 372);
  ctx.fillStyle = '#9fb4c8';
  ctx.font = FONT_HUD;
  ctx.fillText(`WAVE ${world.wave}  ·  SHARDS ${world.shardsCollected}  ·  BEST ${String(world.best).padStart(6, '0')}`, CANVAS.width / 2, 424);
  if (world.lastHitCause !== '') {
    ctx.fillStyle = '#ff9a94';
    ctx.font = '700 20px Arial, sans-serif';
    ctx.fillText(world.lastHitCause, CANVAS.width / 2, 466);
  }
  const blink = world.promptVisible || Math.floor(world.time * 1.6) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#eafcff';
    ctx.font = '700 28px Arial, sans-serif';
    ctx.fillText('PRESS SPACE OR CLICK TO PLAY AGAIN', CANVAS.width / 2, 540);
  }
}

/** Draw the whole frame for the world's current screen. */
export function drawFrame(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const magnitude = world.shake * 22;
    ctx.translate((Math.random() - 0.5) * magnitude, (Math.random() - 0.5) * magnitude);
  }
  ctx.fillStyle = '#04081a';
  ctx.fillRect(-30, -30, CANVAS.width + 60, CANVAS.height + 60);

  for (const star of world.stars) {
    const alpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(star.twinkle));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#cfe8ff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;

  drawStar(ctx, world);
  drawOrbitRing(ctx, world);
  drawShards(ctx, world);
  drawAsteroids(ctx, world);
  const ship = {
    x: CENTER.x + Math.cos(world.shipAngle) * ORBIT_RADIUS,
    y: CENTER.y + Math.sin(world.shipAngle) * ORBIT_RADIUS,
  };
  drawShip(ctx, world, ship.x, ship.y);
  drawParticles(ctx, world);

  if (world.waveBanner > 0 && world.screen === 'play') {
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(1, world.waveBanner);
    ctx.fillStyle = '#ffd54a';
    ctx.font = FONT_DISPLAY;
    ctx.fillText(`WAVE ${world.wave}`, CANVAS.width / 2, 330);
    ctx.globalAlpha = 1;
  }

  drawHud(ctx, world);
  if (world.screen === 'title') drawTitle(ctx, world);
  if (world.screen === 'over') drawOver(ctx, world);

  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 90, 78, ${world.flash * 0.6})`;
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  }
  ctx.restore();
}
