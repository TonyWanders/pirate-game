// render.js — everything the eye sees: the charted sea, the ships
// under sail, the cannon arc on the water, the crew and cargo panels,
// the ports, and the title, trade, victory and sunk screens.
// All art is drawn with canvas paths, nothing is loaded from a file.
import { CONFIG } from './config.js';
import { GOOD_NAMES, GOOD_BLURB, buyPrice, sellPrice, repairCost, hireCost, cargoTotal } from './trade.js';
import { topSpeed, cargoWeight } from './ships.js';
import { aimPoint } from './cannons.js';

const SEA_TOP = '#0f5e6e';
const SEA_DEEP = '#0a3d4d';
const PARCHMENT = '#e8d5a3';
const INK = '#2b1d0e';

export function drawGame(ctx, state) {
  const { world, player } = state;
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;
  drawSea(ctx, state);
  drawIslands(ctx, state);
  drawPorts(ctx, state);
  drawPickups(ctx, state);
  if (state.mode === 'play') drawCannonArc(ctx, state);
  drawShips(ctx, state);
  drawBalls(ctx, state);
  drawParticles(ctx, state);
  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.mode === 'victory') drawEndScreen(ctx, state, true);
  if (state.mode === 'sunk') drawEndScreen(ctx, state, false);
  if (state.mode === 'play' || state.mode === 'trade') {
    drawHud(ctx, state);
    drawMinimap(ctx, state);
    if (state.showCrewPanel) drawCrewPanel(ctx, state);
  }
  if (state.mode === 'trade') drawTradePanel(ctx, state);
  drawMessages(ctx, state);
  if (state.shotLabel) {
    ctx.fillStyle = 'rgba(232,213,163,0.9)';
    ctx.font = 'italic 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.shotLabel, W / 2, H - 12);
  }
}

// --- the sea ---------------------------------------------------------

function drawSea(ctx, state) {
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, SEA_TOP);
  grad.addColorStop(1, SEA_DEEP);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Chart grid: faint lines and depth soundings, the "charted" sea.
  ctx.strokeStyle = 'rgba(232,213,163,0.07)';
  ctx.lineWidth = 1;
  const grid = 160;
  const ox = -(state.camera.x % grid);
  const oy = -(state.camera.y % grid);
  ctx.beginPath();
  for (let x = ox; x < W; x += grid) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
  }
  for (let y = oy; y < H; y += grid) {
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
  }
  ctx.stroke();
  // Rolling swell: long soft strokes that drift with the wind.
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 2;
  const t = state.world.time;
  for (let i = 0; i < 26; i++) {
    const wx = ((i * 397 + t * 22) % (W + 240)) - 120;
    const wy = (i * 173) % H;
    const len = 60 + ((i * 53) % 90);
    ctx.beginPath();
    ctx.moveTo(wx, wy + Math.sin(t * 0.7 + i) * 4);
    ctx.quadraticCurveTo(wx + len / 2, wy - 8 + Math.sin(t * 0.7 + i) * 4, wx + len, wy + Math.sin(t * 0.7 + i) * 4);
    ctx.stroke();
  }
  // Depth soundings, fixed to the chart.
  ctx.fillStyle = 'rgba(232,213,163,0.28)';
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < 14; i++) {
    const wx = (i * 613) % CONFIG.worldWidth;
    const wy = (i * 911) % CONFIG.worldHeight;
    const sx = wx - state.camera.x;
    const sy = wy - state.camera.y;
    if (sx > -20 && sx < W + 20 && sy > -20 && sy < H + 20) {
      ctx.fillText(String(12 + ((i * 7) % 30)), sx, sy);
    }
  }
}

function toScreen(state, x, y) {
  return { x: x - state.camera.x, y: y - state.camera.y };
}

function drawIslands(ctx, state) {
  for (const isle of state.world.islands) {
    const s = toScreen(state, isle.x, isle.y);
    if (s.x < -isle.r - 40 || s.x > CONFIG.viewWidth + isle.r + 40) continue;
    if (s.y < -isle.r - 40 || s.y > CONFIG.viewHeight + isle.r + 40) continue;
    // Sand ring, green heart, palms, and foam where the sea meets land.
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(s.x, s.y, isle.r + 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9c07a';
    ctx.beginPath();
    ctx.arc(s.x, s.y, isle.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a7a3a';
    ctx.beginPath();
    ctx.arc(s.x, s.y, isle.r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2f5c28';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const px = s.x + (i - 1) * isle.r * 0.4;
      const py = s.y - isle.r * 0.2 + (i % 2) * 14;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, py - 26);
      ctx.stroke();
      ctx.fillStyle = '#2f7a2e';
      ctx.beginPath();
      ctx.arc(px, py - 30, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = INK;
    ctx.font = 'italic 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(isle.name, s.x, s.y + isle.r + 22);
  }
}

function drawPorts(ctx, state) {
  for (const port of state.world.ports) {
    const s = toScreen(state, port.x, port.y);
    if (s.x < -120 || s.x > CONFIG.viewWidth + 120) continue;
    if (s.y < -120 || s.y > CONFIG.viewHeight + 120) continue;
    // A round harbour: stone quay, rooftops, a pier reaching for the sea.
    ctx.fillStyle = '#c9b078';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a6f4d';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 74, 0, Math.PI * 2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#6b543a';
    ctx.stroke();
    ctx.fillStyle = '#b5502a';
    ctx.fillRect(s.x - 34, s.y - 26, 24, 18);
    ctx.fillRect(s.x + 8, s.y - 30, 26, 20);
    ctx.fillStyle = '#f2e2b8';
    ctx.fillRect(s.x - 30, s.y + 8, 22, 16);
    ctx.fillRect(s.x + 10, s.y + 4, 24, 18);
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(s.x - 6, s.y + 34, 12, 44);
    ctx.fillStyle = '#e8d5a3';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(port.name + (port.home ? '  ⚓' : ''), s.x, s.y - 88);
    ctx.font = '12px Georgia, serif';
    ctx.fillStyle = 'rgba(232,213,163,0.85)';
    ctx.fillText('Sail close and press E to dock', s.x, s.y + 96);
  }
}

function drawPickups(ctx, state) {
  for (const p of state.world.pickups) {
    const s = toScreen(state, p.x, p.y + Math.sin(p.bob) * 3);
    if (s.x < -30 || s.x > CONFIG.viewWidth + 30) continue;
    if (s.y < -30 || s.y > CONFIG.viewHeight + 30) continue;
    if (p.kind === 'chest') {
      ctx.fillStyle = 'rgba(255,215,80,0.25)';
      ctx.beginPath();
      ctx.arc(s.x, s.y, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(s.x - 13, s.y - 9, 26, 18);
      ctx.fillStyle = '#ffd750';
      ctx.fillRect(s.x - 13, s.y - 2, 26, 4);
      ctx.fillStyle = '#fff2a8';
      ctx.beginPath();
      ctx.arc(s.x, s.y - 12, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#7a5230';
      ctx.beginPath();
      ctx.arc(s.x, s.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4a3018';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

// --- the cannon arc --------------------------------------------------

function drawCannonArc(ctx, state) {
  const player = state.player;
  if (player.sunk) return;
  const s = toScreen(state, player.x, player.y);
  const aim = aimPoint(player, state.mouseWorld);
  const angle = Math.atan2(aim.y - player.y, aim.x - player.x);
  const range = Math.min(CONFIG.cannonRange, Math.hypot(aim.x - player.x, aim.y - player.y));
  const spread = 0.16;
  // The arc itself, dashed, on the water ahead of the muzzles.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,220,120,0.85)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(s.x, s.y, range, angle - spread * 1.6, angle + spread * 1.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(s.x + Math.cos(angle - spread * 1.6) * 30, s.y + Math.sin(angle - spread * 1.6) * 30);
  ctx.lineTo(s.x + Math.cos(angle - spread * 1.6) * range, s.y + Math.sin(angle - spread * 1.6) * range);
  ctx.moveTo(s.x + Math.cos(angle + spread * 1.6) * 30, s.y + Math.sin(angle + spread * 1.6) * 30);
  ctx.lineTo(s.x + Math.cos(angle + spread * 1.6) * range, s.y + Math.sin(angle + spread * 1.6) * range);
  ctx.stroke();
  ctx.setLineDash([]);
  // The aim mark: a small cross where the shot will fall.
  const ax = s.x + Math.cos(angle) * range;
  const ay = s.y + Math.sin(angle) * range;
  ctx.strokeStyle = 'rgba(255,220,120,0.9)';
  ctx.beginPath();
  ctx.arc(ax, ay, 10, 0, Math.PI * 2);
  ctx.moveTo(ax - 16, ay);
  ctx.lineTo(ax + 16, ay);
  ctx.moveTo(ax, ay - 16);
  ctx.lineTo(ax, ay + 16);
  ctx.stroke();
  ctx.restore();
}

// --- ships -----------------------------------------------------------

function drawShips(ctx, state) {
  const ships = [state.player, ...state.enemies];
  for (const ship of ships) {
    if (ship.sunk) continue;
    drawShip(ctx, state, ship);
  }
}

function drawShip(ctx, state, ship) {
  const s = toScreen(state, ship.x, ship.y);
  if (s.x < -90 || s.x > CONFIG.viewWidth + 90) return;
  if (s.y < -90 || s.y > CONFIG.viewHeight + 90) return;
  const isPlayer = ship.kind === 'player';
  const frigate = ship.kind === 'frigate';
  const L = ship.radius * 2.1;
  const Wd = ship.radius * 0.95;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(ship.angle + Math.PI / 2);
  // Wake: white water trailing the stern.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-Wd * 0.3, L * 0.5);
  ctx.lineTo(-Wd * 0.55, L * 0.5 + 26 + ship.speed * 0.12);
  ctx.moveTo(Wd * 0.3, L * 0.5);
  ctx.lineTo(Wd * 0.55, L * 0.5 + 26 + ship.speed * 0.12);
  ctx.stroke();
  // Hull: a long hull with a gold sheer line for the Gull, crimson for the foe.
  ctx.fillStyle = isPlayer ? '#4a2c18' : frigate ? '#5a1f1f' : '#6b2d20';
  ctx.beginPath();
  ctx.moveTo(0, -L / 2);
  ctx.quadraticCurveTo(Wd / 2, -L * 0.28, Wd / 2, L * 0.18);
  ctx.quadraticCurveTo(Wd / 2, L * 0.48, 0, L / 2);
  ctx.quadraticCurveTo(-Wd / 2, L * 0.48, -Wd / 2, L * 0.18);
  ctx.quadraticCurveTo(-Wd / 2, -L * 0.28, 0, -L / 2);
  ctx.fill();
  ctx.strokeStyle = isPlayer ? '#d9a441' : '#c0392b';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Deck planks.
  ctx.strokeStyle = 'rgba(232,213,163,0.35)';
  ctx.lineWidth = 1;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(-Wd * 0.32, (i * L) / 6);
    ctx.lineTo(Wd * 0.32, (i * L) / 6);
    ctx.stroke();
  }
  // Masts and sails: the silhouette that tells the ships apart.
  const masts = frigate ? [-L * 0.28, 0, L * 0.28] : [-L * 0.2, L * 0.22];
  for (const my of masts) {
    ctx.strokeStyle = '#2b1d0e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, my);
    ctx.lineTo(0, my - 4);
    ctx.stroke();
    const sailW = Wd * (my === 0 ? 1.15 : 0.95);
    const sailH = frigate ? 34 : 28;
    // Slate-dark sails for the Gull: dark as a pirate's sail should be,
    // but pale enough against the sea to read at a glance.
    ctx.fillStyle = isPlayer ? '#454a61' : frigate ? '#8e1f2f' : '#b5502a';
    ctx.beginPath();
    ctx.moveTo(-sailW / 2, my + 6);
    ctx.quadraticCurveTo(0, my - sailH, sailW / 2, my + 6);
    ctx.quadraticCurveTo(0, my - 2, -sailW / 2, my + 6);
    ctx.fill();
    // A pale seam so the Gull's black sails read against the dark sea.
    ctx.strokeStyle = isPlayer ? 'rgba(232,213,163,0.65)' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = isPlayer ? 1.5 : 1;
    ctx.stroke();
    if (isPlayer && my === masts[0]) {
      // The Gull's mark: a white skull on the black main sail.
      ctx.fillStyle = '#f2ead8';
      ctx.beginPath();
      ctx.arc(0, my - sailH * 0.55, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-4, my - sailH * 0.55 + 3, 8, 4);
      ctx.fillStyle = '#1c1c22';
      ctx.beginPath();
      ctx.arc(-2, my - sailH * 0.55, 1.2, 0, Math.PI * 2);
      ctx.arc(2, my - sailH * 0.55, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Jolly Roger at the stern mast for the Gull, crimson pennant for foes.
  ctx.fillStyle = isPlayer ? '#111' : '#c0392b';
  ctx.beginPath();
  ctx.moveTo(0, -L * 0.32);
  ctx.lineTo(14, -L * 0.32 + 4);
  ctx.lineTo(0, -L * 0.32 + 8);
  ctx.closePath();
  ctx.fill();
  // Muzzle flash when the guns speak.
  if (ship.fireFlash > 0) {
    ctx.fillStyle = 'rgba(255,200,80,0.9)';
    ctx.beginPath();
    ctx.arc(Wd / 2 + 8, 0, 10, 0, Math.PI * 2);
    ctx.arc(-Wd / 2 - 8, 0, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Hull bar and name, floating above the ship.
  const barW = isPlayer ? 64 : 52;
  const pct = Math.max(0, ship.hull / ship.maxHull);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(s.x - barW / 2, s.y - ship.radius - 26, barW, 7);
  ctx.fillStyle = pct > 0.5 ? '#5ec95e' : pct > 0.25 ? '#e8b93c' : '#d94f3d';
  ctx.fillRect(s.x - barW / 2, s.y - ship.radius - 26, barW * pct, 7);
  ctx.fillStyle = '#f2ead8';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(ship.name, s.x, s.y - ship.radius - 32);
  if (ship.hitFlash > 0) {
    ctx.fillStyle = 'rgba(255,80,40,0.25)';
    ctx.beginPath();
    ctx.arc(s.x, s.y, ship.radius + 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBalls(ctx, state) {
  for (const b of state.balls) {
    const s = toScreen(state, b.x, b.y);
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,120,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 6.5, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const s = toScreen(state, p.x, p.y);
    const k = 1 - p.t / p.life;
    if (p.kind === 'splash') {
      ctx.strokeStyle = `rgba(255,255,255,${0.7 * k})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 6 + (1 - k) * 16, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = `rgba(120,70,30,${k})`;
      ctx.fillRect(s.x - 2, s.y - 2, 4, 4);
    }
  }
}

// --- HUD, panels, screens --------------------------------------------

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20,16,10,0.78)';
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function drawHud(ctx, state) {
  const p = state.player;
  const W = CONFIG.viewWidth;
  panel(ctx, 12, 12, 300, 86);
  ctx.fillStyle = '#e8d5a3';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('THE BLACK GULL', 24, 34);
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`Hull ${Math.ceil(p.hull)} / ${p.maxHull}`, 24, 56);
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(120, 46, 170, 10);
  ctx.fillStyle = p.hull / p.maxHull > 0.5 ? '#5ec95e' : p.hull / p.maxHull > 0.25 ? '#e8b93c' : '#d94f3d';
  ctx.fillRect(120, 46, 170 * Math.max(0, p.hull / p.maxHull), 10);
  ctx.fillStyle = '#ffd750';
  ctx.fillText(`Gold ${p.gold}  /  ${CONFIG.goalGold}`, 24, 78);
  ctx.fillStyle = '#e8d5a3';
  ctx.fillText(`Crew ${p.crew}   Rum ${p.cargo.rum}   Spice ${p.cargo.spice}   Powder ${p.cargo.powder}`, 24, 92 - 0);
  // Wind compass, top right.
  const cx = W - 62;
  const cy = 58;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(20,16,10,0.78)';
  ctx.beginPath();
  ctx.arc(0, 0, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#e8d5a3';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -28);
  ctx.fillText('S', 0, 38);
  ctx.fillText('E', 32, 5);
  ctx.fillText('W', -32, 5);
  ctx.rotate(state.world.wind.angle + Math.PI / 2);
  ctx.fillStyle = '#ffd750';
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.lineTo(7, 6);
  ctx.lineTo(-7, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#e8d5a3';
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Wind ${Math.round(state.world.wind.strength * 10)} kn`, cx, cy + 58);
  // Sails and guns, bottom right.
  panel(ctx, W - 252, CONFIG.viewHeight - 74, 240, 62);
  ctx.fillStyle = '#e8d5a3';
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Sails ${'▲'.repeat(p.sail)}${'·'.repeat(3 - p.sail)}  (W/S)`, W - 240, CONFIG.viewHeight - 50);
  const reloadPct = p.reload <= 0 ? 1 : 1 - p.reload / p.reloadTime;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(W - 240, CONFIG.viewHeight - 38, 216, 9);
  ctx.fillStyle = reloadPct >= 1 ? '#ffd750' : '#c98a2e';
  ctx.fillRect(W - 240, CONFIG.viewHeight - 38, 216 * reloadPct, 9);
  ctx.fillStyle = '#e8d5a3';
  ctx.fillText(reloadPct >= 1 ? 'Guns ready — SPACE or click to fire' : 'Guns loading…', W - 240, CONFIG.viewHeight - 20);
  // Dock hint.
  const port = state.nearPort;
  if (port && state.mode === 'play') {
    ctx.fillStyle = '#ffd750';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Press E to dock at ${port.name}`, W / 2, CONFIG.viewHeight - 96);
  }
  ctx.fillStyle = 'rgba(232,213,163,0.75)';
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('C — crew & cargo   M — mute   P — pause', 14, CONFIG.viewHeight - 12);
}

function drawMinimap(ctx, state) {
  const size = 168;
  const x0 = 14;
  const y0 = CONFIG.viewHeight - size - 34;
  const sx = size / CONFIG.worldWidth;
  const sy = size / CONFIG.worldHeight;
  ctx.save();
  ctx.fillStyle = 'rgba(232,213,163,0.92)';
  ctx.beginPath();
  ctx.roundRect(x0, y0, size, size, 6);
  ctx.fill();
  ctx.strokeStyle = '#6b543a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#2b1d0e';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('THE SALTWIND CHART', x0 + 8, y0 + 15);
  // Compass rose on the chart.
  ctx.save();
  ctx.translate(x0 + size - 20, y0 + 20);
  ctx.strokeStyle = '#6b543a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(0, 8);
  ctx.moveTo(-8, 0);
  ctx.lineTo(8, 0);
  ctx.stroke();
  ctx.restore();
  for (const isle of state.world.islands) {
    ctx.fillStyle = '#4a7a3a';
    ctx.beginPath();
    ctx.arc(x0 + isle.x * sx, y0 + isle.y * sy, Math.max(3, isle.r * sx), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const port of state.world.ports) {
    ctx.fillStyle = '#b5502a';
    ctx.beginPath();
    ctx.arc(x0 + port.x * sx, y0 + port.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of state.world.pickups) {
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(x0 + p.x * sx - 2, y0 + p.y * sy - 2, 4, 4);
  }
  for (const e of state.enemies) {
    if (e.sunk) continue;
    ctx.fillStyle = '#a02020';
    ctx.beginPath();
    ctx.arc(x0 + e.x * sx, y0 + e.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  const p = state.player;
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(x0 + p.x * sx, y0 + p.y * sy, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // View rectangle.
  ctx.strokeStyle = 'rgba(43,29,14,0.7)';
  ctx.strokeRect(x0 + state.camera.x * sx, y0 + state.camera.y * sy, CONFIG.viewWidth * sx, CONFIG.viewHeight * sy);
  ctx.restore();
}

function drawCrewPanel(ctx, state) {
  const p = state.player;
  const x = CONFIG.viewWidth - 300;
  const y = 120;
  const w = 288;
  const h = 250;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = '#ffd750';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('CREW & CARGO', x + 16, y + 28);
  ctx.fillStyle = '#e8d5a3';
  ctx.font = '14px Georgia, serif';
  const weight = cargoWeight(p);
  const speed = topSpeed(p, state.world.wind);
  const lines = [
    `Crew aboard: ${p.crew} / ${p.maxCrew}`,
    `Hands make the guns load ${Math.round(Math.min(45, p.crew * 2))}% faster`,
    `and the helm answer ${Math.round(Math.min(30, p.crew * 1.2))}% quicker.`,
    '',
    `Cargo in the hold: ${weight} units`,
    `Rum ${p.cargo.rum} · Spice ${p.cargo.spice} · Powder ${p.cargo.powder}`,
    `Every barrel drags the hull: top speed ${Math.round(speed)} px/s`,
    `Powder aboard: +${Math.min(15, p.cargo.powder * 3)} cannon damage`,
    '',
    `Gold: ${p.gold}  —  hoard ${CONFIG.goalGold} to retire rich.`,
    `Ships sunk: ${p.kills}`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + 16, y + 54 + i * 19));
}

function drawTradePanel(ctx, state) {
  const port = state.tradePort;
  if (!port) return;
  const p = state.player;
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;
  ctx.fillStyle = 'rgba(5,10,14,0.55)';
  ctx.fillRect(0, 0, W, H);
  const w = 560;
  const h = 490;
  const x = (W - w) / 2;
  const y = (H - h) / 2;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = '#ffd750';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(port.name.toUpperCase(), W / 2, y + 38);
  ctx.fillStyle = '#e8d5a3';
  ctx.font = '14px Georgia, serif';
  ctx.fillText(`Gold ${p.gold}   ·   Crew ${p.crew}/${p.maxCrew}   ·   Hull ${Math.ceil(p.hull)}/${p.maxHull}   ·   Hold ${cargoTotal(p)}/40`, W / 2, y + 64);
  const buttons = [];
  const rows = [
    { good: 'rum', label: 'Rum', buy: buyPrice('rum'), sell: sellPrice('rum') },
    { good: 'spice', label: 'Spice', buy: buyPrice('spice'), sell: sellPrice('spice') },
    { good: 'powder', label: 'Powder', buy: buyPrice('powder'), sell: sellPrice('powder') },
  ];
  rows.forEach((row, i) => {
    const ry = y + 96 + i * 62;
    ctx.fillStyle = '#e8d5a3';
    ctx.textAlign = 'left';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(`${row.label} — aboard ${p.cargo[row.good]}`, x + 24, ry + 6);
    ctx.font = '13px Georgia, serif';
    ctx.fillText(GOOD_BLURB[row.good], x + 24, ry + 26);
    drawTradeButton(ctx, buttons, `buy-${row.good}`, x + w - 220, ry - 12, 96, 34, `Buy ${row.buy}g`, p.gold >= row.buy && cargoTotal(p) < 40);
    drawTradeButton(ctx, buttons, `sell-${row.good}`, x + w - 112, ry - 12, 96, 34, `Sell ${row.sell}g`, p.cargo[row.good] > 0);
  });
  const ry = y + 96 + 3 * 62;
  ctx.fillStyle = '#e8d5a3';
  ctx.textAlign = 'left';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(`Repairs — hull ${Math.ceil(p.hull)}/${p.maxHull}`, x + 24, ry + 6);
  ctx.font = '13px Georgia, serif';
  ctx.fillText(p.hull >= p.maxHull ? 'The hull is sound.' : `Patch her up for ${repairCost(p)} gold.`, x + 24, ry + 26);
  drawTradeButton(ctx, buttons, 'repair', x + w - 220, ry - 12, 204, 34, `Repair ${repairCost(p)}g`, p.hull < p.maxHull && p.gold >= repairCost(p));
  const ry2 = ry + 62;
  ctx.fillStyle = '#e8d5a3';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(`Hire a hand — crew ${p.crew}/${p.maxCrew}`, x + 24, ry2 + 6);
  ctx.font = '13px Georgia, serif';
  ctx.fillText('More hands: faster guns, quicker helm.', x + 24, ry2 + 26);
  drawTradeButton(ctx, buttons, 'hire', x + w - 220, ry2 - 12, 204, 34, `Hire ${hireCost(p)}g`, p.crew < p.maxCrew && p.gold >= hireCost(p));
  drawTradeButton(ctx, buttons, 'leave', x + w / 2 - 90, y + h - 48, 180, 36, 'Set sail  (E)', true);
  ctx.fillStyle = 'rgba(232,213,163,0.8)';
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Click a button, or press E to weigh anchor.', W / 2, y + h - 56);
  state.ui.buttons = buttons;
}

function drawTradeButton(ctx, buttons, id, x, y, w, h, label, enabled) {
  ctx.fillStyle = enabled ? '#d9a441' : 'rgba(120,110,90,0.5)';
  ctx.strokeStyle = '#2b1d0e';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = enabled ? '#2b1d0e' : 'rgba(232,213,163,0.6)';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 5);
  buttons.push({ id, x, y, w, h, enabled });
}

function drawTitle(ctx, state) {
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;
  ctx.fillStyle = 'rgba(5,12,16,0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd750';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('THE BLACK GULL', W / 2, 190);
  ctx.fillStyle = '#e8d5a3';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('A pirate game on the Saltwind chart', W / 2, 232);
  ctx.font = '17px Georgia, serif';
  const lines = [
    'Hoard 600 gold in doubloons and retire rich — or feed the fishes trying.',
    'Sail with the wind, not against it. Broadside the crimson corsairs,',
    'fish treasure from the sea, and trade rum, spice and powder in port.',
    '',
    'W / S — raise and lower sail      A / D — helm',
    'SPACE or click — fire the guns (the dashed arc shows the shot)',
    'E — dock at a port      C — crew & cargo      P — pause',
    '',
    'Press ENTER to set sail',
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 300 + i * 28));
  ctx.fillStyle = '#ffd750';
  ctx.font = 'bold 18px Georgia, serif';
  if (Math.floor(state.world.time * 2) % 2 === 0) ctx.fillText('— PRESS ENTER —', W / 2, 300 + lines.length * 28 + 12);
}

function drawEndScreen(ctx, state, won) {
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;
  ctx.fillStyle = won ? 'rgba(10,30,12,0.6)' : 'rgba(20,5,5,0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd750';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText(won ? 'RICH BEYOND DREAMS' : 'THE GULL GOES DOWN', W / 2, 240);
  ctx.fillStyle = '#e8d5a3';
  ctx.font = '20px Georgia, serif';
  const p = state.player;
  const lines = won
    ? [
        `Captain, the hoard is ${p.gold} gold. The Black Gull retires a legend.`,
        `Ships sunk: ${p.kills}   ·   Crew home safe: ${p.crew}`,
        '',
        'Press R to sail again',
      ]
    : [
        `The sea takes the Black Gull — hull stove in, gold ${p.gold} of ${CONFIG.goalGold}.`,
        `Ships sunk: ${p.kills}   ·   The crew swims for Gull Rock.`,
        '',
        'Press R to sail again',
      ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 300 + i * 30));
}

function drawMessages(ctx, state) {
  ctx.textAlign = 'center';
  state.messages.forEach((m, i) => {
    const age = state.world.time - m.t;
    if (age > 4) return;
    ctx.fillStyle = `rgba(255,215,80,${Math.min(1, (4 - age) / 1)})`;
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(m.text, CONFIG.viewWidth / 2, 130 + i * 24);
  });
}
