// world.js — the Saltwind chart: the sea the game sails on.
// It owns the wind, the islands and ports, the drifting treasure,
// and the rules that keep a ship inside the chart and off the rocks.
import { CONFIG, PORTS, ISLANDS } from './config.js';
import { mulberry32, range } from './random.js';

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    time: 0,
    wind: { angle: range(rng, 0, Math.PI * 2), strength: CONFIG.windBaseStrength },
    windTimer: CONFIG.windShiftInterval,
    ports: PORTS.map((p) => ({ ...p })),
    islands: ISLANDS.map((i) => ({ ...i })),
    pickups: [],
    pickupTimer: 0,
    spawnTimer: CONFIG.enemySpawnInterval,
  };
  // A first scatter of salvage and chests, away from the home port.
  for (let i = 0; i < 7; i++) world.pickups.push(spawnPickup(rng, world, i % 2 === 0 ? 'chest' : 'barrel'));
  return world;
}

function openWater(rng, world, margin = 260) {
  for (let tries = 0; tries < 40; tries++) {
    const x = range(rng, margin, CONFIG.worldWidth - margin);
    const y = range(rng, margin, CONFIG.worldHeight - margin);
    const clearOfIslands = world.islands.every((isle) => Math.hypot(x - isle.x, y - isle.y) > isle.r + 90);
    const clearOfPorts = world.ports.every((port) => Math.hypot(x - port.x, y - port.y) > 260);
    if (clearOfIslands && clearOfPorts) return { x, y };
  }
  return { x: CONFIG.worldWidth / 2, y: CONFIG.worldHeight / 2 };
}

export function spawnPickup(rng, world, kind) {
  const spot = openWater(rng, world);
  return {
    kind,
    x: spot.x,
    y: spot.y,
    bob: rng() * Math.PI * 2,
    gold: kind === 'chest' ? CONFIG.chestGold : CONFIG.salvageGold,
  };
}

// Wind strength and direction drift so no two crossings sail alike.
export function updateWind(world, dt) {
  world.time += dt;
  world.windTimer -= dt;
  if (world.windTimer <= 0) {
    world.windTimer = CONFIG.windShiftInterval;
    const rng = mulberry32((world.seed + Math.floor(world.time)) >>> 0);
    world.wind.angle += (rng() - 0.5) * 2 * CONFIG.windMaxShift;
    world.wind.strength = 0.7 + rng() * 0.6;
  }
}

// How fast the wind lets a ship sail on its heading: a beam reach is
// quick, a run before the wind is steady, and straight into the wind
// the sails go slack and the ship barely creeps.
export function windFactor(heading, windAngle) {
  let diff = Math.abs(((heading - windAngle) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
  const intoWind = diff > Math.PI * 0.82;
  if (intoWind) return 0.12;
  const reach = Math.sin(diff);
  return 0.55 + 0.45 * reach;
}

export function updatePickups(world, dt, rng) {
  world.pickupTimer -= dt;
  if (world.pickupTimer <= 0 && world.pickups.length < 9) {
    world.pickupTimer = CONFIG.pickupRespawn;
    world.pickups.push(spawnPickup(rng, world, rng() < 0.45 ? 'chest' : 'barrel'));
  }
  for (const p of world.pickups) p.bob += dt * 1.4;
}

export function nearestPort(world, x, y, maxDist = 190) {
  let best = null;
  let bestD = maxDist;
  for (const port of world.ports) {
    const d = Math.hypot(x - port.x, y - port.y);
    if (d < bestD) {
      bestD = d;
      best = port;
    }
  }
  return best;
}

// Push a ship out of an island's rocks and keep it inside the chart.
export function resolveCollisions(ship, world) {
  for (const isle of world.islands) {
    const dx = ship.x - isle.x;
    const dy = ship.y - isle.y;
    const d = Math.hypot(dx, dy);
    const min = isle.r + ship.radius * 0.7;
    if (d < min && d > 0.01) {
      ship.x = isle.x + (dx / d) * min;
      ship.y = isle.y + (dy / d) * min;
      ship.speed *= 0.4;
    }
  }
  ship.x = Math.max(60, Math.min(CONFIG.worldWidth - 60, ship.x));
  ship.y = Math.max(60, Math.min(CONFIG.worldHeight - 60, ship.y));
}
