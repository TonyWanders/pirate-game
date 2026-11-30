// config.js — tuning constants for "The Black Gull", a pirate game.
// One place for every number the game balances on, so a tweak never
// means hunting through the sailing, cannon or trading code.
export const CONFIG = {
  viewWidth: 1280,
  viewHeight: 720,
  worldWidth: 3600,
  worldHeight: 2600,

  // Sailing: speed in pixels per second at full sail, fair wind.
  playerMaxSpeed: 165,
  enemyMaxSpeed: 132,
  turnRate: 1.9, // radians per second at full speed
  sailSteps: [0, 0.35, 0.7, 1.0],
  windBaseStrength: 1.0,
  windShiftInterval: 14, // seconds between wind changes
  windMaxShift: 0.55, // radians a shift may turn the wind

  // Weight: every cargo unit drags the hull; every hand aboard helps.
  cargoSpeedPenalty: 0.006, // per cargo unit, fraction of top speed
  crewTurnBonus: 0.012, // per crew hand, fraction of turn rate
  crewReloadBonus: 0.02, // per crew hand, fraction off reload time

  // Cannons.
  cannonRange: 330,
  cannonReload: 2.6, // seconds, before crew bonus
  cannonDamage: 34,
  powderDamageBonus: 3, // per gunpowder unit, up to +15
  ballSpeed: 520,
  ballLife: 1.4, // seconds of flight
  ballsPerVolley: 3,

  // Hull and crew.
  playerMaxHull: 100,
  playerMaxCrew: 24,
  playerStartCrew: 12,
  playerStartGold: 40,
  sloopHull: 60,
  frigateHull: 120,

  // Economy and the win.
  goalGold: 600, // hoard this much and the Black Gull retires rich
  prices: { rum: 6, spice: 14, powder: 9 },
  sellPrices: { rum: 9, spice: 21, powder: 13 },
  repairCostPerHull: 2, // gold per hull point at a port
  hireCostPerHand: 8, // gold per crew hand at a port
  chestGold: 45,
  salvageGold: 25,
  sloopBounty: 60,
  frigateBounty: 140,

  // Spawning.
  enemySpawnInterval: 16,
  maxEnemies: 4,
  pickupRespawn: 9,
};

// The ports of the Saltwind chart. Names are invented for this game.
export const PORTS = [
  { name: 'Port Saltwind', x: 420, y: 480, home: true },
  { name: 'Rum Cay', x: 3150, y: 620 },
  { name: 'Turtle Back', x: 1780, y: 2180 },
];

// Islands that are not ports: reefs to dodge, coves to hide in.
export const ISLANDS = [
  { name: 'Gull Rock', x: 900, y: 1500, r: 150 },
  { name: 'Dead Man Cay', x: 2400, y: 1300, r: 180 },
  { name: 'Widow Reef', x: 2900, y: 1900, r: 130 },
  { name: 'Parrot Isle', x: 1300, y: 700, r: 120 },
  { name: 'Skull Shoal', x: 2050, y: 900, r: 110 },
];
