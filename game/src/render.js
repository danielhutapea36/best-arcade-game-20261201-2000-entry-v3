// NOVA DRIFT — all drawing. Canvas only: gradient void, nebula blobs, drifting
// stars, glowing geometric foes, the ship, bullets, pickups, particles,
// floating score text, HUD, banners and screens. No borrowed sprites.
import { ARENA, SHIP, FOES, PICKUP, SCORE } from './tuning.js';

function padScore(score) {
  return String(Math.max(0, Math.floor(score))).padStart(SCORE.padWidth, '0');
}

function drawPolygon(ctx, x, y, radius, sides, angle) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = angle + (i / sides) * Math.PI * 2;
    const px = x + Math.cos(a) * radius;
    const py = y + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawBackground(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  g.addColorStop(0, '#070818');
  g.addColorStop(0.55, '#0d1030');
  g.addColorStop(1, '#12041f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  for (const n of world.nebulas) {
    const rg = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    rg.addColorStop(0, n.color + '55');
    rg.addColorStop(1, n.color + '00');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const s of world.stars) {
    const drift = (world.time * 12 * s.layer) % ARENA.height;
    const y = (s.y + drift) % ARENA.height;
    const tw = 0.55 + 0.45 * Math.sin(world.time * 2 + s.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#cfe6ff';
    ctx.fillRect(s.x, y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, world) {
  const ship = world.ship;
  if (ship.invulnerable > 0 && Math.floor(world.time * 14) % 2 === 0) return;

  // Engine trail.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < ship.trail.length; i++) {
    const t = ship.trail[i];
    const a = (i / ship.trail.length) * 0.5;
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.arc(t.x, t.y + 12 + (ship.trail.length - i) * 0.6, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(ship.x, SHIP.y);
  ctx.shadowColor = '#4fd8ff';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#dfefff';
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(12, 12);
  ctx.lineTo(5, 8);
  ctx.lineTo(0, 12);
  ctx.lineTo(-5, 8);
  ctx.lineTo(-12, 12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ff4fd8';
  ctx.beginPath();
  ctx.arc(0, -4, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (ship.shield) {
    ctx.save();
    ctx.strokeStyle = '#4fd8ff';
    ctx.globalAlpha = 0.55 + 0.25 * Math.sin(world.time * 6);
    ctx.lineWidth = 2;
    ctx.shadowColor = '#4fd8ff';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(ship.x, SHIP.y, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawFoe(ctx, foe) {
  const def = FOES[foe.kind];
  ctx.save();
  ctx.translate(foe.x, foe.y);
  ctx.rotate(foe.angle);
  ctx.shadowColor = def.glow;
  ctx.shadowBlur = 16;
  ctx.fillStyle = def.color;
  ctx.globalAlpha = 0.92;
  if (foe.kind === 'splitter') {
    drawPolygon(ctx, 0, 0, foe.radius, 4, Math.PI / 4);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0d1030';
    drawPolygon(ctx, 0, 0, foe.radius * 0.45, 4, Math.PI / 4);
    ctx.fill();
  } else if (foe.kind === 'chaser') {
    drawPolygon(ctx, 0, 0, foe.radius, 5, Math.PI / 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#071018';
    ctx.beginPath();
    ctx.arc(0, 2, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawPolygon(ctx, 0, 0, foe.radius, def.sides, 0);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(0, 0, foe.radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Hit points left on tough foes: a thin ring that shrinks.
  if (def.hp > 1 && foe.hp < def.hp) {
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(foe.x, foe.y, foe.radius + 5, -Math.PI / 2, -Math.PI / 2 + (foe.hp / def.hp) * Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawBullets(ctx, world) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const b of world.bullets) {
    ctx.shadowColor = '#ffe66d';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.arc(b.x, b.y + 6, b.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPickups(ctx, world) {
  for (const p of world.pickups) {
    const blink = p.life < 2 ? (Math.floor(world.time * 10) % 2 === 0 ? 0.35 : 1) : 1;
    ctx.save();
    ctx.globalAlpha = blink;
    ctx.translate(p.x, p.y);
    ctx.shadowColor = PICKUP.colors[p.kind];
    ctx.shadowBlur = 14;
    ctx.fillStyle = PICKUP.colors[p.kind];
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0a0a18';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.kind === 'spread' ? 'S' : p.kind === 'rapid' ? 'R' : 'H', 0, 0.5);
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFloaters(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px monospace';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}

function drawLifeIcons(ctx, world) {
  for (let i = 0; i < world.lives; i++) {
    const x = ARENA.width - 24 - i * 26;
    const y = 30;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#dfefff';
    ctx.shadowColor = '#4fd8ff';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(6, 7);
    ctx.lineTo(0, 4);
    ctx.lineTo(-6, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawHud(ctx, world) {
  ctx.save();
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(padScore(world.score), 18, 14);
  ctx.font = 'bold 13px monospace';
  ctx.fillStyle = '#9fb4ff';
  ctx.fillText(`HI ${padScore(world.hiScore)}`, 18, 46);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe66d';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(`WAVE ${world.wave}`, ARENA.width / 2, 16);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#9fb4ff';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('LIVES', ARENA.width - 96, 20);
  drawLifeIcons(ctx, world);

  if (world.combo.chain > 1) {
    const frac = Math.max(0, world.combo.timer / 2.2);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ff4fd8';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`COMBO x${world.combo.mult.toFixed(2)}  (${world.combo.chain})`, 18, 70);
    ctx.fillStyle = '#3a2a4d';
    ctx.fillRect(18, 92, 150, 7);
    ctx.fillStyle = '#ff4fd8';
    ctx.fillRect(18, 92, 150 * frac, 7);
  }

  const active = [];
  if (world.ship.spreadTimer > 0) active.push(`SPREAD ${Math.ceil(world.ship.spreadTimer)}s`);
  if (world.ship.rapidTimer > 0) active.push(`RAPID ${Math.ceil(world.ship.rapidTimer)}s`);
  if (world.ship.shield) active.push(`SHIELD ${Math.ceil(world.ship.shieldTimer)}s`);
  if (active.length > 0) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#4fd8ff';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(active.join('   '), 18, ARENA.height - 26);
  }
  ctx.restore();
}

function drawBanner(ctx, world) {
  if (world.bannerTimer <= 0) return;
  const a = Math.min(1, world.bannerTimer / 0.5, (2.2 - world.bannerTimer) / 0.3 + 0.4);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#ff4fd8';
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px monospace';
  ctx.fillText(world.bannerText, ARENA.width / 2, ARENA.height / 2 - 60);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffe66d';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('CLEAR THE SKY — HARVEST THE EMBERS', ARENA.width / 2, ARENA.height / 2 - 12);
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#ff4fd8';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 74px monospace';
  ctx.fillText('NOVA DRIFT', ARENA.width / 2, 190);
  ctx.shadowColor = '#4fd8ff';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffe66d';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('A NEON HARVEST SHOOTER', ARENA.width / 2, 248);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#cfe0ff';
  ctx.font = '16px monospace';
  ctx.fillText('Steer with ARROWS / A D or the mouse — hold SPACE or click to fire.', ARENA.width / 2, 320);
  ctx.fillText('Chain kills for combo. Graze embers for bonus. Catch S / R / H drops.', ARENA.width / 2, 346);
  ctx.fillText('P pause — M mute — R instant retry — ENTER launch.', ARENA.width / 2, 372);
  if (Math.floor(world.time * 1.6) % 2 === 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('— PRESS ENTER TO LAUNCH —', ARENA.width / 2, 448);
  }
  ctx.fillStyle = '#9fb4ff';
  ctx.font = '14px monospace';
  ctx.fillText(`HI-SCORE ${padScore(world.hiScore)}`, ARENA.width / 2, 500);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 5, 20, 0.72)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#ff4f4f';
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 58px monospace';
  ctx.fillText('GAME OVER', ARENA.width / 2, 170);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffe66d';
  ctx.font = 'bold 30px monospace';
  ctx.fillText(`FINAL SCORE  ${padScore(world.score)}`, ARENA.width / 2, 250);
  if (world.newBest) {
    ctx.fillStyle = '#7dff5e';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('★ NEW BEST! ★', ARENA.width / 2, 292);
  }
  ctx.fillStyle = '#cfe0ff';
  ctx.font = '18px monospace';
  ctx.fillText(`WAVE REACHED  ${world.wave}`, ARENA.width / 2, 340);
  ctx.fillText(`KILLS  ${world.stats.kills}      GRAZES  ${world.stats.grazes}`, ARENA.width / 2, 372);
  ctx.fillText(`WAVES CLEARED  ${world.stats.wavesCleared}`, ARENA.width / 2, 404);
  if (Math.floor(world.time * 1.6) % 2 === 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('PRESS R TO FLY AGAIN', ARENA.width / 2, 470);
  }
  ctx.restore();
}

function drawPaused(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 5, 20, 0.6)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px monospace';
  ctx.fillText('PAUSED', ARENA.width / 2, ARENA.height / 2 - 10);
  ctx.fillStyle = '#9fb4ff';
  ctx.font = '16px monospace';
  ctx.fillText('Press P to resume', ARENA.width / 2, ARENA.height / 2 + 34);
  ctx.restore();
}

// Draw one frame of the world in its current screen.
export function renderWorld(ctx, world) {
  ctx.save();
  if (world.shakeTime > 0) {
    const mag = 7 * (world.shakeTime / 0.4);
    ctx.translate((Math.random() * 2 - 1) * mag, (Math.random() * 2 - 1) * mag);
  }
  drawBackground(ctx, world);
  if (world.screen === 'title') {
    drawTitle(ctx, world);
    ctx.restore();
    return;
  }
  drawPickups(ctx, world);
  for (const foe of world.foes) drawFoe(ctx, foe);
  drawBullets(ctx, world);
  drawShip(ctx, world);
  drawParticles(ctx, world);
  drawFloaters(ctx, world);
  drawHud(ctx, world);
  drawBanner(ctx, world);
  if (world.flashTime > 0) {
    ctx.fillStyle = `rgba(255, 80, 80, ${0.28 * (world.flashTime / 0.25)})`;
    ctx.fillRect(-20, -20, ARENA.width + 40, ARENA.height + 40);
  }
  if (world.screen === 'over') drawGameOver(ctx, world);
  if (world.screen === 'paused') drawPaused(ctx, world);
  ctx.restore();
}
