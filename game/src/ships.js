// ships.js — the ships themselves: the player's Black Gull and the
// enemy sloops and frigates that hunt her across the Saltwind chart.
// It owns helm physics, the cargo-against-speed trade, and the
// enemy captains' simple, readable hunting behaviour.
import { CONFIG } from './config.js';
import { windFactor, resolveCollisions } from './world.js';

export function createPlayer(x, y) {
  return {
    kind: 'player',
    name: 'Black Gull',
    x,
    y,
    angle: -Math.PI / 2,
    speed: 0,
    sail: 2, // sail setting 0-3, W/S raises and lowers it
    radius: 26,
    hull: CONFIG.playerMaxHull,
    maxHull: CONFIG.playerMaxHull,
    crew: CONFIG.playerStartCrew,
    maxCrew: CONFIG.playerMaxCrew,
    gold: CONFIG.playerStartGold,
    cargo: { rum: 4, spice: 2, powder: 3 },
    reload: 0,
    reloadTime: CONFIG.cannonReload,
    fireFlash: 0,
    hitFlash: 0,
    kills: 0,
    sunk: false,
  };
}

export function createEnemy(kind, x, y, rng) {
  const frigate = kind === 'frigate';
  return {
    kind,
    name: frigate ? 'Crimson Frigate' : 'Corsair Sloop',
    x,
    y,
    angle: rng() * Math.PI * 2,
    speed: 0,
    sail: 2,
    radius: frigate ? 34 : 24,
    hull: frigate ? CONFIG.frigateHull : CONFIG.sloopHull,
    maxHull: frigate ? CONFIG.frigateHull : CONFIG.sloopHull,
    crew: frigate ? 18 : 10,
    reload: 1 + rng() * 2,
    reloadTime: frigate ? 3.4 : 3.0,
    fireFlash: 0,
    hitFlash: 0,
    huntTimer: 0,
    sunk: false,
    bounty: frigate ? CONFIG.frigateBounty : CONFIG.sloopBounty,
  };
}

export function cargoWeight(ship) {
  return ship.cargo.rum + ship.cargo.spice + ship.cargo.powder;
}

// Top speed after wind, sails, cargo weight and crew are counted.
export function topSpeed(ship, wind) {
  const base = ship.kind === 'player' ? CONFIG.playerMaxSpeed : CONFIG.enemyMaxSpeed;
  const windPush = windFactor(ship.angle, wind.angle) * (0.6 + 0.4 * wind.strength);
  const sail = CONFIG.sailSteps[ship.sail] ?? 0.7;
  let speed = base * windPush * sail;
  if (ship.kind === 'player') {
    speed *= Math.max(0.55, 1 - cargoWeight(ship) * CONFIG.cargoSpeedPenalty);
  }
  return speed;
}

export function reloadSeconds(ship) {
  const crew = ship.crew ?? 10;
  const bonus = ship.kind === 'player' ? Math.min(0.45, crew * CONFIG.crewReloadBonus) : 0;
  return ship.reloadTime * (1 - bonus);
}

// Turn the helm: A/D (or arrows) swing the rudder; the ship only
// answers well while she has way on her.
export function steerPlayer(player, input, wind, dt) {
  const turn = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  const way = Math.min(1, Math.abs(player.speed) / 60);
  const crewBonus = 1 + Math.min(0.3, player.crew * CONFIG.crewTurnBonus);
  player.angle += turn * CONFIG.turnRate * way * crewBonus * dt;
  if (input.sailUp) player.sail = Math.min(3, player.sail + dt * 2);
  if (input.sailDown) player.sail = Math.max(0, player.sail - dt * 2);
  const target = topSpeed(player, wind);
  const accel = player.speed < target ? 55 : 90;
  player.speed += Math.sign(target - player.speed) * Math.min(Math.abs(target - player.speed), accel * dt);
  player.x += Math.cos(player.angle) * player.speed * dt;
  player.y += Math.sin(player.angle) * player.speed * dt;
}

// An enemy captain: close to broadside range, hold the player's beam,
// and fire whenever the guns bear. A crippled ship breaks off and runs.
export function steerEnemy(enemy, player, world, dt, rng) {
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const dist = Math.hypot(dx, dy) || 1;
  const toPlayer = Math.atan2(dy, dx);
  const fleeing = enemy.hull < enemy.maxHull * 0.25;
  let wantAngle = toPlayer;
  if (fleeing) {
    wantAngle = toPlayer + Math.PI; // run for the horizon
    enemy.sail = 3;
  } else if (dist > 380) {
    wantAngle = toPlayer; // close the distance
    enemy.sail = 3;
  } else if (dist < 200) {
    wantAngle = toPlayer + Math.PI / 2; // hold the beam, guns to bear
    enemy.sail = 2;
  } else {
    wantAngle = toPlayer + Math.PI / 2;
    enemy.sail = 2;
  }
  let diff = ((wantAngle - enemy.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  const way = Math.min(1, Math.abs(enemy.speed) / 50);
  enemy.angle += Math.max(-1, Math.min(1, diff * 2)) * CONFIG.turnRate * 0.7 * way * dt;
  const target = topSpeed(enemy, world.wind);
  const accel = enemy.speed < target ? 45 : 80;
  enemy.speed += Math.sign(target - enemy.speed) * Math.min(Math.abs(target - enemy.speed), accel * dt);
  enemy.x += Math.cos(enemy.angle) * enemy.speed * dt;
  enemy.y += Math.sin(enemy.angle) * enemy.speed * dt;
  resolveCollisions(enemy, world);
  return fleeing;
}

export function tickCooldowns(ship, dt) {
  if (ship.reload > 0) ship.reload -= dt;
  if (ship.fireFlash > 0) ship.fireFlash -= dt;
  if (ship.hitFlash > 0) ship.hitFlash -= dt;
}
