// save.js — the tackle-box notebook: coins, upgrades, almanac, records and
// the day survive a closed tab, stored only in this browser (localStorage).
// Screenshot scenes and ?seed= runs never touch the save.

const KEY = "luma-estuary-save-v2";

export function saveGame(game) {
  try {
    localStorage.setItem(KEY, JSON.stringify({
      day: game.day, coins: game.coins, baitStock: game.baitStock,
      upgrades: game.upgrades, collection: game.collection,
      bestKg: game.bestKg, bestStreak: game.bestStreak,
      totalCaught: game.totalCaught, perfects: game.perfects,
      log: game.log.slice(0, 40),
    }));
  } catch { /* private mode: the evening simply is not kept */ }
}

export function loadGame(game) {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    game.day = data.day || 1;
    game.coins = data.coins ?? game.coins;
    Object.assign(game.baitStock, data.baitStock || {});
    Object.assign(game.upgrades, data.upgrades || {});
    game.collection = data.collection || {};
    game.bestKg = data.bestKg || 0;
    game.bestStreak = data.bestStreak || 0;
    game.totalCaught = data.totalCaught || 0;
    game.perfects = data.perfects || 0;
    game.log = Array.isArray(data.log) ? data.log : [];
    return true;
  } catch { return false; }
}
