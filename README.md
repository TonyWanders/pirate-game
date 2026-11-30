# The Black Gull — a pirate game on the Saltwind chart

[![make.fun](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)
[![Rank](https://make.fun/badge/best-pirate-game-20261130-1000/TonyWanders/pirate-game/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)
[![Reward](https://make.fun/badge/best-pirate-game-20261130-1000/TonyWanders/pirate-game/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)

An original 2D pirate game that plays offline in a desktop browser from
its own static files. No network requests, no libraries, no build step:
open `game/index.html` (or `node serve.ts` and visit
http://localhost:8080) and set sail.

## The game

You are Captain Mara of the **Black Gull**, a black-sailed sloop on the
Saltwind chart. Hoard **600 gold** in doubloons and retire rich — or feed
the fishes trying.

- **Sailing with a living wind.** The wind shifts every few seconds and
  the compass shows it. A beam reach is fast, a run before the wind is
  steady, and straight into the wind the sails go slack. W/S raises and
  lowers sail, A/D works the helm.
- **Cannons with an arc on the water.** SPACE fires a broadside; click
  anywhere to fire an aimed volley at that point. The dashed gold arc
  shows the shot's range and spread before you fire.
- **Enemies on the horizon.** Crimson corsair sloops and frigates close
  in, hold your beam and fire back. A crippled ship breaks off and runs.
  Sinking one pays a bounty and drops a treasure chest.
- **Treasure and trade.** Fish chests and salvage from the sea. Dock at
  Port Saltwind, Rum Cay or Turtle Back (press E) to buy and sell rum,
  spice and powder, repair the hull and hire crew.
- **Cargo against speed.** Every barrel in the hold drags the hull
  slower; every hand aboard loads the guns faster and answers the helm
  quicker; powder makes the cannons hit harder. The crew & cargo panel
  (C) shows the trade you are making.
- **Win and lose.** Reach 600 gold for victory. Hull at zero and the
  Gull goes down.

All art is drawn in canvas code, all sounds are synthesized with
WebAudio, and every name (the Black Gull, Port Saltwind, the Crimson
Corsairs) is invented for this game.

## Controls

| Key | Action |
| --- | --- |
| W / S or Up / Down | Raise / lower sail |
| A / D or Left / Right | Helm |
| SPACE | Fire a broadside |
| Click | Fire an aimed volley at that point |
| E | Dock at a port / weigh anchor |
| C | Crew & cargo panel |
| P | Pause |
| M | Mute |
| R | Sail again after victory or sinking |
| ENTER | Set sail from the title |

## Files

- `game/index.html` — the page; `game/src/` is the game, one file per job:
  `config.js` (tuning), `random.js` (seeded RNG), `audio.js` (synth
  sounds), `world.js` (wind, chart, islands, treasure), `ships.js`
  (helm physics and enemy captains), `cannons.js` (volleys and hits),
  `trade.js` (the port economy), `render.js` (everything drawn),
  `input.js` (keyboard and mouse), `shots.js` (screenshot scenes),
  `main.js` (loop and state machine).
- `screenshots/` — four real renders of the game's own code, taken in a
  desktop browser: title, battle, trade, victory.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/`
  to `/output` and writes `dossier.json` with the kit's library.
- `serve.ts` — a tiny static server for local play-testing.

## Screenshots

The game takes its own screenshots from deterministic scenes, so every
run deals the same frame:

- `?shot=start` — title over the charted sea, the Gull under sail
- `?shot=battle` — mid-fight, cannon arc on the water, crew panel open
- `?shot=trade` — docked at Port Saltwind, the trade board open
- `?shot=victory` — the hoard is won

`?selftest=1` runs a headless play-through in the browser (sailing,
guns, hits, sinking, treasure, trade, win and lose) and writes the
verdict into the page title.

## License

MIT. See `LICENSE`.
