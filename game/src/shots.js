// shots.js — the four screenshot scenes. A ?shot= name in the URL
// sets the game up exactly the same way every time, so the
// screenshots are real renders of the game's own code, taken in a
// browser, of a scene the player can reach by playing.
//   ?shot=start   — title over the charted sea, the Gull under sail
//   ?shot=battle  — mid-fight, cannon arc on the water, crew panel open
//   ?shot=trade   — docked at Port Saltwind, the trade board open
//   ?shot=victory — the hoard won, the Gull at anchor in gold
import { CONFIG } from './config.js';
import { createEnemy } from './ships.js';
import { mulberry32 } from './random.js';

function centreCamera(state) {
  state.camera.x = Math.max(0, Math.min(CONFIG.worldWidth - CONFIG.viewWidth, state.player.x - CONFIG.viewWidth / 2));
  state.camera.y = Math.max(0, Math.min(CONFIG.worldHeight - CONFIG.viewHeight, state.player.y - CONFIG.viewHeight / 2));
}

export function applyShot(state, name) {
  const rng = mulberry32(20261130);
  state.shot = name;
  if (name === 'start') {
    state.mode = 'title';
    state.player.x = 1500;
    state.player.y = 1200;
    state.player.angle = -0.6;
    state.player.sail = 3;
    state.player.speed = 120;
    state.enemies = [createEnemy('sloop', 1950, 1000, rng)];
    state.enemies[0].angle = Math.PI;
    state.enemies[0].speed = 60;
    centreCamera(state);
    // Drop the ship below the title text, so her name bar never
    // crosses the words.
    state.camera.y = Math.max(0, state.camera.y - 260);
    state.shotLabel = 'The Black Gull — title over the Saltwind chart';
  } else if (name === 'battle') {
    state.mode = 'play';
    state.player.x = 1500;
    state.player.y = 1200;
    state.player.angle = -0.35;
    state.player.sail = 3;
    state.player.speed = 140;
    state.player.gold = 342;
    state.player.crew = 16;
    state.player.cargo = { rum: 6, spice: 5, powder: 4 };
    state.player.hull = 82;
    state.showCrewPanel = true;
    const e1 = createEnemy('frigate', 1500 + 240, 1200 - 160, rng);
    e1.angle = Math.PI * 0.85;
    e1.hull = 88;
    e1.speed = 90;
    const e2 = createEnemy('sloop', 1500 + 420, 1200 + 210, rng);
    e2.angle = Math.PI * 0.7;
    e2.hull = 34;
    e2.speed = 80;
    state.enemies = [e1, e2];
    // Balls already in the air, and the aim on the frigate.
    state.mouseWorld = { x: e1.x, y: e1.y };
    state.balls = [
      { x: 1560, y: 1150, vx: 380, vy: -180, life: 0.9, fromPlayer: true, damage: 34 },
      { x: 1540, y: 1180, vx: 390, vy: -150, life: 0.8, fromPlayer: true, damage: 34 },
      { x: 1620, y: 1120, vx: 370, vy: -200, life: 1.0, fromPlayer: true, damage: 34 },
    ];
    state.particles = [{ kind: 'splash', x: 1700, y: 1090, t: 0.1, life: 0.5 }];
    state.messages = [{ text: 'Broadside away! The Crimson Frigate is taking water.', t: 0 }];
    centreCamera(state);
    state.shotLabel = 'The Black Gull — broadside on the Crimson Frigate';
  } else if (name === 'trade') {
    state.mode = 'trade';
    state.player.x = 420 + 150;
    state.player.y = 480 + 60;
    state.player.angle = 2.4;
    state.player.sail = 0;
    state.player.speed = 0;
    state.player.gold = 268;
    state.player.crew = 14;
    state.player.cargo = { rum: 5, spice: 3, powder: 6 };
    state.player.hull = 74;
    state.tradePort = state.world.ports[0];
    state.enemies = [createEnemy('sloop', 420 + 700, 480 - 300, rng)];
    centreCamera(state);
    state.shotLabel = 'The Black Gull — trading at Port Saltwind';
  } else if (name === 'victory') {
    state.mode = 'victory';
    state.player.x = 1500;
    state.player.y = 1200;
    state.player.angle = -0.9;
    state.player.sail = 3;
    state.player.speed = 90;
    state.player.gold = 612;
    state.player.kills = 5;
    state.player.crew = 19;
    state.enemies = [];
    centreCamera(state);
    // Same drop as the title: the ship sits below the victory words.
    state.camera.y = Math.max(0, state.camera.y - 260);
    state.shotLabel = 'The Black Gull — the hoard is won';
  }
}
