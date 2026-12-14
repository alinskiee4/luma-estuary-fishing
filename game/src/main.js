// main.js — boot, input and the frame loop for Luma Estuary.
// Keyboard and mouse share one verb: hold to charge / reel, release to
// cast / give line. Screenshot scenes (?shot=…) stage real game states
// through the same code paths a player reaches.

import { makeRandom, SPOTS, SPECIES, BAITS, WEATHERS } from "./world.js";
import { saveGame, loadGame } from "./save.js";
import {
  createGame, seedShadows, newDailyOrder, startCharge, releaseCast,
  hookFish, countCatch, updateGame, endDay, buyBait, buyUpgrade,
} from "./fishing.js";
import { UPGRADES } from "./world.js";
import { renderScene } from "./render.js";
import { createUI, syncUI, togglePanel, closePanel, refreshPanel } from "./ui.js";
import { sfx, startAmbience, setSoundEnabled, soundEnabled } from "./audio.js";

const params = new URLSearchParams(location.search);
const seed = params.has("seed") ? Number(params.get("seed")) : (Date.now() % 2147483647);
const rng = makeRandom(seed);
const game = createGame(rng);
seedShadows(game);
newDailyOrder(game);
// A returning fisher keeps coins, tackle, almanac and records. Seeded and
// screenshot runs start clean so scenes stay reproducible.
const persistent = !params.has("seed") && !params.has("shot");
if (persistent && loadGame(game)) {
  game.toast = `Welcome back — day ${game.day}, purse ${game.coins}c, best ${game.bestKg.toFixed(2)} kg`;
  game.toastUntil = game.time + 4;
}

const canvas = document.getElementById("lake");
const ctx = canvas.getContext("2d");

const input = { holding: false, move: 0 };
const keys = new Set();
let daySummaryShown = false;

const handlers = {
  onSpot(index) { setSpot(index); },
  onBait() { cycleBait(); },
  onSound() { toggleSound(); },
  onPanelOpen() { refreshPanel(ui, game, handlers); },
  onBuyBait(baitId) {
    if (buyBait(game, baitId)) { sfx.coin(); refreshPanel(ui, game, handlers); if (persistent) saveGame(game); }
    else sfx.denied();
  },
  onBuyUpgrade(upgradeId) {
    const upgrade = UPGRADES.find((u) => u.id === upgradeId);
    if (upgrade && buyUpgrade(game, upgrade)) { sfx.coin(); refreshPanel(ui, game, handlers); if (persistent) saveGame(game); }
    else sfx.denied();
  },
};
const ui = createUI(handlers);

function setSpot(index) {
  if (index === game.spotIndex) return;
  if (!["idle", "caught"].includes(game.phase)) {
    game.toast = "Finish this cast before moving spots";
    game.toastUntil = game.time + 2;
    return;
  }
  game.spotIndex = index;
  game.phase = "idle";
  game.cast = null;
  seedShadows(game);
  game.toast = `${SPOTS[index].name} — ${SPOTS[index].blurb}`;
  game.toastUntil = game.time + 2.8;
  sfx.splash(false);
}

function cycleBait() {
  game.baitIndex = (game.baitIndex + 1) % BAITS.length;
  game.toast = `Bait: ${BAITS[game.baitIndex].name} — ${BAITS[game.baitIndex].note}`;
  game.toastUntil = game.time + 2.2;
}

function toggleSound() {
  const on = setSoundEnabled(!soundEnabled());
  ui.els.soundState.textContent = on ? "on" : "off";
  if (on) startAmbience();
}

function pressAction() {
  startAmbience();
  if (game.phase === "bite") {
    const fish = hookFish(game);
    if (fish) {
      sfx.splash(true);
      if (game.cast.perfect) {
        sfx.perfect();
        game.toast = "PERFECT STRIKE! +50% value if you land it";
        game.toastUntil = game.time + 2.4;
      }
      if (game.cast.boss) {
        game.toast = "Something enormous takes the line — the Abyss Leviathan!";
        game.toastUntil = game.time + 3.4;
      }
    }
    return;
  }
  if (game.phase === "idle" || game.phase === "caught") {
    if (startCharge(game)) sfx.cast();
  }
}

function releaseAction() {
  if (game.phase === "charging") {
    const cast = releaseCast(game);
    if (cast) sfx.cast();
  }
}

window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  keys.add(key);
  if (key === " ") {
    event.preventDefault();
    if (!input.holding) { input.holding = true; pressAction(); }
  } else if (["1", "2", "3", "4", "5", "6"].includes(key)) setSpot(Number(key) - 1);
  else if (key === "q") cycleBait();
  else if (key === "l") togglePanel(ui, "log", handlers);
  else if (key === "c") togglePanel(ui, "quests", handlers);
  else if (key === "b") togglePanel(ui, "shop", handlers);
  else if (key === "m") toggleSound();
  else if (key === "escape") closePanel(ui);
});
window.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();
  keys.delete(key);
  if (key === " " && input.holding) {
    input.holding = false;
    releaseAction();
  }
});
canvas.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  if (!input.holding) { input.holding = true; pressAction(); }
});
window.addEventListener("pointerup", () => {
  if (input.holding) {
    input.holding = false;
    releaseAction();
  }
});

// --- Screenshot scenes -------------------------------------------------
// Each scene drives the real state machine into a photogenic moment:
// a hooked fish mid-fight, a counted catch, the log, and the shop.
function stageCatch(speciesId, kg, cm, value, spotIndex, clock, perfect = false) {
  const entry = {
    speciesId, species: SPECIES[speciesId].name, rarity: SPECIES[speciesId].rarity,
    kg, cm, value, spot: SPOTS[spotIndex].name, clock, day: game.day, perfect,
  };
  game.log.unshift(entry);
  game.tournament = (game.tournament || 0) + Math.round(value / 9) + (perfect ? 12 : 0);
  game.dayWorth += value;
  game.dayCaught += 1;
  game.totalCaught += 1;
  game.bestKg = Math.max(game.bestKg, kg);
  const record = game.collection[speciesId] || { count: 0, bestKg: 0 };
  record.count += 1;
  record.bestKg = Math.max(record.bestKg, kg);
  game.collection[speciesId] = record;
  return entry;
}

function stageScene(name) {
  game.clock = 18 * 60 + 24;
  game.weather = WEATHERS[1];
  if (name === "fight") {
    // Cover: the Abyss Leviathan leaps on a perfect strike at high tide,
    // streak hot, tournament points climbing — the whole game in one frame.
    game.spotIndex = 5;
    game.clock = 19 * 60 + 12;
    game.weather = WEATHERS[5];
    seedShadows(game);
    stageCatch("aurora-tetra", 0.74, 34, 92, 3, 18 * 60 + 58, true);
    stageCatch("gale-bass", 5.12, 84, 389, 4, 18 * 60 + 41);
    stageCatch("coral-wrasse", 2.18, 52, 192, 4, 18 * 60 + 22);
    stageCatch("umbral-angler", 6.44, 98, 934, 5, 18 * 60 + 5, true);
    stageCatch("lantern-anchovy", 0.42, 26, 31, 1, 17 * 60 + 52);
    game.coins = 612;
    game.streak = 5;
    game.bestStreak = 8;
    game.perfects = 4;
    game.baitIndex = 5;
    game.baitStock["tide-pearl"] = 3;
    game.tournament = 486;
    game.quests[0] = { ...game.quests[0], label: "Land a legendary fish", speciesId: "abyss-leviathan", have: 0, need: 1, bonus: 150 };
    game.quests[1] = { ...game.quests[1], have: 5.2 };
    game.quests[2] = { ...game.quests[2], have: 1 };
    game.phase = "fighting";
    game.cast = {
      power: 0.74, sweet: true, distance: 18, targetX: 1040,
      bobberX: 1040, bobberY: 392, t: 1, nibbles: 2, perfect: true, boss: true,
      hooked: { speciesId: "abyss-leviathan", kg: 9.86, cm: 132, value: 1578 },
      tension: 0.74, stamina: 0.62, fishDist: 7.4,
      surge: 1.1, surgeTimer: 0.9, fishX: 838, fishDepth: 0.07,
      reeling: true, strainWarned: 0,
    };
    game.toast = "PERFECT STRIKE — ABYSS LEVIATHAN! +50% if you land it";
    game.toastUntil = game.time + 999;
  } else if (name === "caught") {
    game.spotIndex = 5;
    game.clock = 19 * 60 + 38;
    game.weather = WEATHERS[0];
    seedShadows(game);
    stageCatch("gale-bass", 4.66, 79, 354, 4, 18 * 60 + 47);
    stageCatch("aurora-tetra", 0.81, 36, 101, 3, 18 * 60 + 31, true);
    stageCatch("indigo-stargazer", 2.02, 54, 194, 5, 18 * 60 + 12, true);
    game.coins = 468;
    game.streak = 4;
    game.baitIndex = 5;
    game.baitStock["tide-pearl"] = 2;
    game.tournament = 612;
    game.phase = "fighting";
    game.cast = {
      power: 0.7, sweet: true, distance: 16, targetX: 980,
      bobberX: 980, bobberY: 392, t: 1, nibbles: 1, perfect: true, boss: false,
      hooked: { speciesId: "umbral-angler", kg: 6.92, cm: 104, value: 1003 },
      tension: 0.3, stamina: 0.1, fishDist: 0.3,
      surge: 0, surgeTimer: 2, fishX: 470, fishDepth: 0.3,
      reeling: false, strainWarned: 0,
    };
    countCatch(game);
  } else if (name === "log") {
    game.spotIndex = 1;
    seedShadows(game);
    stageCatch("glass-minnow", 0.28, 20, 6, 0, 17 * 60 + 38);
    stageCatch("luma-perch", 1.24, 38, 37, 1, 17 * 60 + 52);
    stageCatch("amber-sprat", 0.42, 24, 11, 0, 17 * 60 + 59);
    stageCatch("rosefin-darter", 0.61, 31, 24, 2, 18 * 60 + 6);
    stageCatch("copper-bream", 2.05, 46, 74, 1, 18 * 60 + 4);
    stageCatch("starback-trout", 1.67, 50, 97, 1, 18 * 60 + 17, true);
    stageCatch("opal-koi", 2.41, 55, 159, 3, 18 * 60 + 24);
    stageCatch("emerald-pike", 2.88, 71, 179, 2, 18 * 60 + 31);
    stageCatch("moon-catfish", 3.12, 61, 137, 5, 18 * 60 + 29);
    stageCatch("pearl-drum", 3.08, 62, 179, 3, 18 * 60 + 36);
    stageCatch("sunscale-carp", 3.66, 68, 198, 3, 18 * 60 + 41);
    stageCatch("violet-darter", 0.74, 34, 58, 3, 18 * 60 + 45);
    stageCatch("ribbon-eel", 1.41, 66, 102, 5, 18 * 60 + 41);
    stageCatch("indigo-stargazer", 2.02, 54, 194, 5, 18 * 60 + 49, true);
    stageCatch("willow-shiner", 0.62, 30, 24, 0, 17 * 60 + 44);
    stageCatch("honey-goby", 0.84, 33, 39, 2, 17 * 60 + 57);
    stageCatch("lantern-anchovy", 0.48, 27, 34, 1, 18 * 60 + 9);
    stageCatch("rootback-snapper", 3.42, 66, 233, 2, 18 * 60 + 15);
    stageCatch("aurora-tetra", 0.74, 34, 92, 3, 18 * 60 + 28, true);
    stageCatch("gale-bass", 5.12, 84, 389, 4, 18 * 60 + 33);
    stageCatch("coral-wrasse", 2.18, 52, 192, 4, 18 * 60 + 38);
    stageCatch("king-lanternfish", 4.12, 76, 494, 5, 18 * 60 + 52, true);
    game.coins = 726;
    game.tournament = 838;
    game.streak = 6;
    game.bestStreak = 7;
    game.perfects = 4;
    game.phase = "waiting";
    game.cast = {
      power: 0.68, sweet: true, distance: 15, targetX: 735,
      bobberX: 735, bobberY: 392, t: 1, nibbles: 2,
      biteAt: game.time + 999, nextNibble: game.time + 999,
      hooked: null, tension: 0, stamina: 1, fishDist: 15,
      surge: 0, surgeTimer: 0, fishX: 920, fishDepth: 0.45,
      reeling: false, strainWarned: 0,
    };
    togglePanel(ui, "log", handlers);
  } else if (name === "shop") {
    game.spotIndex = 1;
    game.clock = 18 * 60 + 52;
    seedShadows(game);
    stageCatch("luma-perch", 1.05, 35, 32, 1, 18 * 60 + 2);
    stageCatch("copper-bream", 1.78, 43, 64, 1, 18 * 60 + 21);
    stageCatch("starback-trout", 1.92, 52, 111, 1, 18 * 60 + 39, true);
    stageCatch("opal-koi", 2.41, 55, 159, 3, 18 * 60 + 47);
    game.coins = 688;
    game.streak = 5;
    game.tournament = 704;
    game.upgrades = { rod: 2, line: 1, reel: 2, lantern: 1, charm: 2, net: 1 };
    game.baitStock = { "glow-worm": 11, "silver-lure": 4, "crab-paste": 6, "ember-shrimp": 3, "moon-moth": 2, "tide-pearl": 3 };
    game.phase = "idle";
    togglePanel(ui, "shop", handlers);
  }
}

const shot = params.get("shot");
if (shot) stageScene(shot);

// --- Frame loop ---------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  input.move = (keys.has("d") || keys.has("arrowright") ? 1 : 0)
    - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
  // Staged screenshot scenes hold their pose; the water still moves.
  const frozen = shot && game.phase !== "waiting";
  const events = frozen ? [] : updateGame(game, dt, input);
  if (frozen) game.time += dt;

  for (const event of events) {
    if (event === "splash") sfx.splash(false);
    else if (event === "nibble") sfx.nibble();
    else if (event === "bite") sfx.bite();
    else if (event === "reel") sfx.reelClick();
    else if (event === "strain") sfx.strain();
    else if (event === "snap") sfx.snap();
    else if (event === "escaped") sfx.splash(false);
    else if (event === "caught") {
      const rare = ["rare", "legendary"].includes(SPECIES[game.cast.hooked.speciesId].rarity);
      sfx.catchJingle(rare);
      if (ui.panel) refreshPanel(ui, game, handlers);
      if (persistent) saveGame(game);
    } else if (event === "day-end" && !daySummaryShown) {
      daySummaryShown = true;
      const summary = endDay(game);
      game.toast =
        `Day ${summary.day} sold: ${summary.caught} fish for ${summary.worth}c — purse ${game.coins}c. ` +
        `Day ${game.day}, ${game.weather.name.toLowerCase()} skies.`;
      game.toastUntil = game.time + 6;
      sfx.coin();
      if (ui.panel) refreshPanel(ui, game, handlers);
      setTimeout(() => { daySummaryShown = false; }, 4000);
    }
  }

  renderScene(ctx, game);
  syncUI(ui, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
