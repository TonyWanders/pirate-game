// trade.js — the economy of the Saltwind ports: what cargo is worth,
// what a repair costs, and what a new hand aboard costs. Buying heavy
// slows the ship; powder makes the guns hit harder; rum keeps the
// crew cheerful. The player chooses the trade, and the trade chooses
// how she sails.
import { CONFIG } from './config.js';

export const GOODS = ['rum', 'spice', 'powder'];
export const GOOD_NAMES = { rum: 'Rum', spice: 'Spice', powder: 'Powder' };
export const GOOD_BLURB = {
  rum: 'Keeps the crew cheerful. Heavy, but worth it.',
  spice: 'Light, dear, and sells for a king’s ransom.',
  powder: 'Every barrel makes the guns hit harder.',
};

export function cargoTotal(player) {
  return player.cargo.rum + player.cargo.spice + player.cargo.powder;
}

export function buyPrice(good) {
  return CONFIG.prices[good];
}

export function sellPrice(good) {
  return CONFIG.sellPrices[good];
}

export function canBuy(player, good) {
  return player.gold >= buyPrice(good) && cargoTotal(player) < 40;
}

export function buyGood(player, good) {
  if (!canBuy(player, good)) return false;
  player.gold -= buyPrice(good);
  player.cargo[good] += 1;
  return true;
}

export function canSell(player, good) {
  return player.cargo[good] > 0;
}

export function sellGood(player, good) {
  if (!canSell(player, good)) return false;
  player.cargo[good] -= 1;
  player.gold += sellPrice(good);
  return true;
}

export function repairCost(player) {
  return (player.maxHull - player.hull) * CONFIG.repairCostPerHull;
}

export function repairHull(player) {
  const cost = repairCost(player);
  if (player.hull >= player.maxHull || player.gold < cost) return false;
  player.gold -= cost;
  player.hull = player.maxHull;
  return true;
}

export function hireCost(player) {
  return CONFIG.hireCostPerHand;
}

export function hireCrew(player) {
  if (player.crew >= player.maxCrew || player.gold < hireCost(player)) return false;
  player.gold -= hireCost(player);
  player.crew += 1;
  return true;
}
