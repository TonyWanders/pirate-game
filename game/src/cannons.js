// cannons.js — gunpowder and iron: volleys, cannonballs, the firing
// arc drawn on the water, and what a hit does to a hull.
import { CONFIG } from './config.js';

// Where a broadside volley leaves the ship, and where it is going:
// the arc is drawn from the muzzles toward the aim, so the player
// can see the shot before she fires it.
export function aimPoint(ship, mouseWorld) {
  if (mouseWorld) return mouseWorld;
  return {
    x: ship.x + Math.cos(ship.angle) * CONFIG.cannonRange,
    y: ship.y + Math.sin(ship.angle) * CONFIG.cannonRange,
  };
}

export function fireVolley(ship, target, balls, fromPlayer) {
  const angle = Math.atan2(target.y - ship.y, target.x - ship.x);
  const side = Math.cos(angle - ship.angle) >= 0 ? 1 : -1;
  // Broadside: balls leave from the ship's side, fanned across the arc.
  const muzzle = {
    x: ship.x + Math.cos(ship.angle + (side * Math.PI) / 2) * ship.radius * 0.8,
    y: ship.y + Math.sin(ship.angle + (side * Math.PI) / 2) * ship.radius * 0.8,
  };
  const spread = 0.16;
  for (let i = 0; i < CONFIG.ballsPerVolley; i++) {
    const t = (i - (CONFIG.ballsPerVolley - 1) / 2) * spread;
    const a = angle + t;
    balls.push({
      x: muzzle.x,
      y: muzzle.y,
      vx: Math.cos(a) * CONFIG.ballSpeed,
      vy: Math.sin(a) * CONFIG.ballSpeed,
      life: CONFIG.ballLife,
      fromPlayer,
      damage: CONFIG.cannonDamage,
    });
  }
  ship.reload = ship.reloadTime;
  ship.fireFlash = 0.18;
  return side;
}

export function powderBonus(player) {
  return Math.min(15, player.cargo.powder * CONFIG.powderDamageBonus);
}

// Fly every ball, splash it out at the end of its range, and settle
// hits against the ships. Returns the hits it scored.
export function updateBalls(balls, ships, particles, dt) {
  const hits = [];
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    let dead = b.life <= 0;
    if (!dead) {
      for (const ship of ships) {
        if (ship.sunk) continue;
        if (b.fromPlayer && ship.kind === 'player') continue;
        if (!b.fromPlayer && ship.kind !== 'player') continue;
        const d = Math.hypot(b.x - ship.x, b.y - ship.y);
        if (d < ship.radius) {
          hits.push({ ball: b, ship });
          dead = true;
          break;
        }
      }
    }
    if (dead) {
      particles.push({ kind: 'splash', x: b.x, y: b.y, t: 0, life: 0.5 });
      balls.splice(i, 1);
    }
  }
  return hits;
}

export function damageShip(ship, amount, particles) {
  ship.hull = Math.max(0, ship.hull - amount);
  ship.hitFlash = 0.25;
  for (let i = 0; i < 6; i++) {
    particles.push({
      kind: 'splinter',
      x: ship.x + (Math.random() - 0.5) * ship.radius,
      y: ship.y + (Math.random() - 0.5) * ship.radius,
      t: 0,
      life: 0.6,
    });
  }
  if (ship.hull <= 0) ship.sunk = true;
}
