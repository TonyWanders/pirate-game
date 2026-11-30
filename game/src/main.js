// main.js — the helm: the game loop, the state machine, and the
// wiring between input, sailing, guns, trade and the renderer.
// The game is a single canvas; every screen (title, play, trade,
// victory, sunk) is a mode of one state object.
import { CONFIG } from './config.js';
import { createWorld, updateWind, updatePickups, nearestPort, resolveCollisions, spawnPickup, windFactor } from './world.js';
import { createPlayer, createEnemy, steerPlayer, steerEnemy, tickCooldowns, reloadSeconds } from './ships.js';
import { fireVolley, updateBalls, damageShip, powderBonus, aimPoint } from './cannons.js';
import { buyGood, sellGood, repairHull, hireCrew } from './trade.js';
import { drawGame } from './render.js';
import { createInput, attachInput } from './input.js';
import { applyShot } from './shots.js';
import { mulberry32 } from './random.js';
import {
  ensureAudio, playCannon, playSplash, playHit, playCoin, playCreak, playHorn, playFanfare, toggleMute,
} from './audio.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 20261130);

function createState() {
  const world = createWorld(seed);
  const player = createPlayer(world.ports[0].x + 160, world.ports[0].y + 40);
  return {
    world,
    player,
    enemies: [],
    balls: [],
    particles: [],
    camera: { x: 0, y: 0 },
    mode: 'title',
    paused: false,
    showCrewPanel: false,
    tradePort: null,
    nearPort: null,
    mouseWorld: null,
    messages: [],
    ui: { buttons: [] },
    rng: mulberry32(seed + 7),
    shot: null,
    shotLabel: null,
  };
}

let state = createState();
const input = createInput();
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function addMessage(text) {
  state.messages.push({ text, t: state.world.time });
  if (state.messages.length > 3) state.messages.shift();
}

function startGame() {
  state.mode = 'play';
  addMessage('The Black Gull puts to sea. Hoard 600 gold!');
  playHorn();
}

function restart() {
  state = createState();
  state.mode = 'play';
  addMessage('A new voyage begins. Hoard 600 gold!');
}

function onKey(code) {
  ensureAudio();
  if (code === 'Enter' && state.mode === 'title') startGame();
  else if (code === 'KeyR' && (state.mode === 'victory' || state.mode === 'sunk')) restart();
  else if (code === 'KeyE' && state.mode === 'play' && state.nearPort) openTrade(state.nearPort);
  else if (code === 'KeyE' && state.mode === 'trade') closeTrade();
  else if (code === 'KeyC' && (state.mode === 'play' || state.mode === 'trade')) state.showCrewPanel = !state.showCrewPanel;
  else if (code === 'KeyM') toggleMute();
  else if (code === 'KeyP' && state.mode === 'play') state.paused = !state.paused;
}

function openTrade(port) {
  state.mode = 'trade';
  state.tradePort = port;
  state.player.speed = 0;
  state.player.sail = 0;
  playCreak();
  addMessage(`Docked at ${port.name}. Trade well, Captain.`);
}

function closeTrade() {
  state.mode = 'play';
  state.tradePort = null;
  addMessage('Weigh anchor! The sea is calling.');
}

function handleTradeClick(click) {
  for (const b of state.ui.buttons) {
    if (!b.enabled) continue;
    if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
      const p = state.player;
      if (b.id === 'leave') closeTrade();
      else if (b.id === 'repair' && repairHull(p)) { playCoin(); addMessage('Hull patched and caulked.'); }
      else if (b.id === 'hire' && hireCrew(p)) { playCoin(); addMessage('A new hand signs aboard!'); }
      else if (b.id.startsWith('buy-') && buyGood(p, b.id.slice(4))) { playCoin(); addMessage(`Bought a barrel of ${b.id.slice(4)}.`); }
      else if (b.id.startsWith('sell-') && sellGood(p, b.id.slice(5))) { playCoin(); addMessage(`Sold a barrel of ${b.id.slice(5)}.`); }
      return true;
    }
  }
  return false;
}

function fireGuns() {
  const p = state.player;
  if (p.reload > 0 || state.mode !== 'play' || state.paused) return;
  const target = aimPoint(p, state.mouseWorld);
  fireVolley(p, target, state.balls, true);
  p.reload = reloadSeconds(p);
  playCannon();
}

function spawnEnemy() {
  const rng = state.rng;
  const kind = rng() < 0.3 ? 'frigate' : 'sloop';
  // Over the horizon from the player, never on top of her.
  const angle = rng() * Math.PI * 2;
  const dist = 900 + rng() * 300;
  const x = Math.max(80, Math.min(CONFIG.worldWidth - 80, state.player.x + Math.cos(angle) * dist));
  const y = Math.max(80, Math.min(CONFIG.worldHeight - 80, state.player.y + Math.sin(angle) * dist));
  state.enemies.push(createEnemy(kind, x, y, rng));
  addMessage(kind === 'frigate' ? 'A crimson frigate on the horizon!' : 'A corsair sloop bears down!');
  playHorn();
}

function update(dt) {
  const { world, player } = state;
  updateWind(world, dt);
  updatePickups(world, dt, state.rng);
  state.nearPort = nearestPort(world, player.x, player.y);

  if (state.mode === 'play' && !state.paused) {
    steerPlayer(player, input, world.wind, dt);
    resolveCollisions(player, world);
    tickCooldowns(player, dt);

    // Guns: SPACE fires a broadside, a click fires at the mouse.
    if (input.fire) fireGuns();
    if (input.clicked) {
      state.mouseWorld = { x: input.clicked.x + state.camera.x, y: input.clicked.y + state.camera.y };
      fireGuns();
      input.clicked = null;
    } else {
      state.mouseWorld = { x: input.mouseX + state.camera.x, y: input.mouseY + state.camera.y };
    }

    // Enemies arrive over the horizon on their own schedule.
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0 && state.enemies.length < CONFIG.maxEnemies) {
      world.spawnTimer = CONFIG.enemySpawnInterval;
      spawnEnemy();
    }
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      if (e.sunk) {
        state.enemies.splice(i, 1);
        continue;
      }
      steerEnemy(e, player, world, dt, state.rng);
      tickCooldowns(e, dt);
      const dist = Math.hypot(player.x - e.x, player.y - e.y);
      if (e.reload <= 0 && dist < CONFIG.cannonRange * 0.95 && !player.sunk) {
        const lead = { x: player.x + Math.cos(player.angle) * player.speed * 0.4, y: player.y + Math.sin(player.angle) * player.speed * 0.4 };
        fireVolley(e, lead, state.balls, false);
        e.reload = reloadSeconds(e);
        playCannon();
      }
    }

    // Cannonballs fly, hulls take the iron.
    const ships = [player, ...state.enemies];
    const hits = updateBalls(state.balls, ships, state.particles, dt);
    for (const { ball, ship } of hits) {
      const dmg = ball.fromPlayer ? ball.damage + powderBonus(player) : ball.damage * 0.8;
      damageShip(ship, dmg, state.particles);
      playHit();
      if (ship.kind === 'player') {
        addMessage('Hit! The Gull takes iron!');
      } else if (ship.sunk) {
        player.kills += 1;
        player.gold += ship.bounty;
        state.world.pickups.push({ kind: 'chest', x: ship.x, y: ship.y, bob: 0, gold: CONFIG.chestGold });
        addMessage(`${ship.name} goes down! +${ship.bounty} gold in plunder.`);
        playFanfare();
      }
    }

    // Treasure: sail over it and haul it aboard.
    for (let i = world.pickups.length - 1; i >= 0; i--) {
      const pk = world.pickups[i];
      if (Math.hypot(player.x - pk.x, player.y - pk.y) < 46) {
        player.gold += pk.gold;
        addMessage(pk.kind === 'chest' ? `Treasure chest! +${pk.gold} gold.` : `Salvage hauled aboard! +${pk.gold} gold.`);
        playCoin();
        world.pickups.splice(i, 1);
      }
    }

    // Win and lose.
    if (player.gold >= CONFIG.goalGold) {
      state.mode = 'victory';
      playFanfare();
    } else if (player.hull <= 0) {
      state.mode = 'sunk';
      player.sunk = true;
    }
  }

  if (state.mode === 'trade' && input.clicked) {
    handleTradeClick(input.clicked);
    input.clicked = null;
  }

  // Particles fade.
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.t += dt;
    if (p.t >= p.life) state.particles.splice(i, 1);
  }

  // The camera chases the Gull and stays inside the chart.
  state.camera.x = Math.max(0, Math.min(CONFIG.worldWidth - CONFIG.viewWidth, player.x - CONFIG.viewWidth / 2));
  state.camera.y = Math.max(0, Math.min(CONFIG.worldHeight - CONFIG.viewHeight, player.y - CONFIG.viewHeight / 2));
  input.pressed.clear();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.shot) update(dt);
  else updateShotFrame(dt);
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}

// In a screenshot scene the world is posed, not played: only the sea
// and the bobbing treasure move, so the frame is identical each run.
function updateShotFrame(dt) {
  state.world.time += dt;
  for (const p of state.world.pickups) p.bob += dt * 1.4;
  for (const part of state.particles) part.t = Math.min(part.life, part.t + dt * 0.2);
}

attachInput(input, canvas, onKey);

// A screenshot scene from the URL, e.g. ?shot=battle&seed=1.
const shotName = params.get('shot');
if (shotName) applyShot(state, shotName);

// A headless self-test: ?selftest=1 simulates play and writes the
// verdict into the page, so a browser run can prove the game works.
if (params.get('selftest') === '1') {
  runSelfTest();
} else {
  requestAnimationFrame(frame);
}

function runSelfTest() {
  const results = [];
  const check = (name, ok) => results.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  try {
    // Sailing: the ship answers the helm and moves with the wind.
    const s1 = createState();
    s1.mode = 'play';
    const x0 = s1.player.x;
    s1.player.sail = 3;
    state = s1;
    for (let i = 0; i < 120; i++) update(1 / 60);
    check('ship sails forward', s1.player.x !== x0 || s1.player.y !== s1.world.ports[0].y + 40);
    check('wind factor varies with heading', (() => {
      const downwind = windFactor(0, 0);
      const intoWind = windFactor(Math.PI, 0);
      return downwind > 0.5 && intoWind < 0.2 && downwind > intoWind;
    })());
    // Guns: a volley leaves three balls and the reload blocks a second.
    const balls0 = s1.balls.length;
    s1.player.reload = 0;
    fireGuns();
    check('volley fires 3 balls', s1.balls.length === balls0 + 3);
    check('reload blocks immediate refire', (() => {
      const n = s1.balls.length;
      fireGuns();
      return s1.balls.length === n;
    })());
    // A ball at point-blank range hits and hurts the enemy.
    const e = createEnemy('sloop', s1.player.x + 60, s1.player.y, mulberry32(5));
    s1.enemies = [e];
    const hull0 = e.hull;
    s1.balls.push({ x: s1.player.x + 30, y: s1.player.y, vx: 500, vy: 0, life: 1, fromPlayer: true, damage: 34 });
    for (let i = 0; i < 30; i++) update(1 / 60);
    check('ball hits enemy hull', e.hull < hull0);
    // Sinking pays the bounty and drops a chest.
    e.hull = 1;
    s1.balls.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 1, fromPlayer: true, damage: 34 });
    const gold0 = s1.player.gold;
    for (let i = 0; i < 30; i++) update(1 / 60);
    check('sinking pays bounty', s1.player.gold > gold0);
    // Treasure pickup adds gold.
    const pk = { kind: 'chest', x: s1.player.x, y: s1.player.y, bob: 0, gold: 45 };
    s1.world.pickups.push(pk);
    const gold1 = s1.player.gold;
    for (let i = 0; i < 5; i++) update(1 / 60);
    check('treasure pickup pays gold', s1.player.gold === gold1 + 45);
    // Trade: buying and selling move gold and cargo both ways.
    const g0 = s1.player.gold;
    const r0 = s1.player.cargo.rum;
    check('buy rum', buyGood(s1.player, 'rum') && s1.player.gold === g0 - 6 && s1.player.cargo.rum === r0 + 1);
    check('sell rum', sellGood(s1.player, 'rum') && s1.player.gold === g0 - 6 + 9);
    // Win: reaching the hoard ends the game in victory.
    s1.player.gold = CONFIG.goalGold;
    for (let i = 0; i < 5; i++) update(1 / 60);
    check('hoard triggers victory', s1.mode === 'victory');
    // Lose: a stove-in hull ends the game sunk.
    const s2 = createState();
    s2.mode = 'play';
    s2.player.hull = 1;
    state = s2;
    damageShip(s2.player, 50, s2.particles);
    for (let i = 0; i < 5; i++) update(1 / 60);
    check('hull zero triggers sunk', s2.mode === 'sunk');
    // Rendering: every screenshot scene draws without throwing.
    for (const name of ['start', 'battle', 'trade', 'victory']) {
      const s3 = createState();
      applyShot(s3, name);
      state = s3;
      drawGame(ctx, s3);
      check(`scene ${name} renders`, true);
    }
  } catch (err) {
    results.push(`FAIL exception: ${err.message}`);
  }
  const passed = results.filter((r) => r.startsWith('PASS')).length;
  const verdict = `SELFTEST ${passed}/${results.length} ${passed === results.length ? 'PASS' : 'FAIL'}`;
  document.title = verdict;
  const div = document.getElementById('selftest');
  if (div) div.textContent = [verdict, ...results].join('\n');
  state = createState();
  drawGame(ctx, state);
}
