// main.js — boot, input and the frame loop for Luma Estuary.
// Keyboard and mouse share one verb: hold to charge / reel, release to
// cast / give line. Screenshot scenes (?shot=…) stage real game states
// through the same code paths a player reaches.

import { makeRandom, SPOTS, SPECIES, WEATHERS } from "./world.js";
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
    if (buyBait(game, baitId)) { sfx.coin(); refreshPanel(ui, game, handlers); }
    else sfx.denied();
  },
  onBuyUpgrade(upgradeId) {
    const upgrade = UPGRADES.find((u) => u.id === upgradeId);
    if (upgrade && buyUpgrade(game, upgrade)) { sfx.coin(); refreshPanel(ui, game, handlers); }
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
  game.baitIndex = (game.baitIndex + 1) % 3;
  const bait = ["Glow Worm", "Silver Lure", "Crab Paste"][game.baitIndex];
  game.toast = `Bait: ${bait}`;
  game.toastUntil = game.time + 1.6;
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
    if (fish) sfx.splash(true);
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
  } else if (key === "1" || key === "2" || key === "3") setSpot(Number(key) - 1);
  else if (key === "q") cycleBait();
  else if (key === "l") togglePanel(ui, "log", handlers);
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
function stageCatch(speciesId, kg, cm, value, spotIndex, clock) {
  const entry = {
    speciesId, species: SPECIES[speciesId].name, rarity: SPECIES[speciesId].rarity,
    kg, cm, value, spot: SPOTS[spotIndex].name, clock, day: game.day,
  };
  game.log.unshift(entry);
  game.dayWorth += value;
  game.dayCaught += 1;
  game.bestKg = Math.max(game.bestKg, kg);
  return entry;
}

function stageScene(name) {
  game.clock = 18 * 60 + 24;
  game.weather = WEATHERS[1];
  if (name === "fight") {
    game.spotIndex = 1;
    seedShadows(game);
    stageCatch("luma-perch", 1.24, 38, 37, 1, 17 * 60 + 58);
    stageCatch("copper-bream", 1.86, 44, 67, 1, 18 * 60 + 9);
    stageCatch("glass-minnow", 0.31, 21, 7, 0, 17 * 60 + 41);
    game.coins = 86;
    game.phase = "fighting";
    game.cast = {
      power: 0.72, sweet: true, distance: 17, targetX: 1010,
      bobberX: 1010, bobberY: 392, t: 1, nibbles: 2,
      hooked: { speciesId: "starback-trout", kg: 1.92, cm: 52, value: 111 },
      tension: 0.58, stamina: 0.62, fishDist: 9.4,
      surge: 0.9, surgeTimer: 0.9, fishX: 815, fishDepth: 0.27,
      reeling: true, strainWarned: 0,
    };
    game.toast = "";
  } else if (name === "caught") {
    game.spotIndex = 2;
    game.clock = 19 * 60 + 6;
    game.weather = WEATHERS[0];
    seedShadows(game);
    stageCatch("moon-catfish", 2.74, 58, 121, 2, 18 * 60 + 47);
    stageCatch("ribbon-eel", 1.18, 63, 85, 2, 18 * 60 + 31);
    stageCatch("starback-trout", 1.44, 47, 84, 1, 18 * 60 + 12);
    game.coins = 132;
    game.phase = "fighting";
    game.cast = {
      power: 0.7, sweet: true, distance: 16, targetX: 980,
      bobberX: 980, bobberY: 392, t: 1, nibbles: 1,
      hooked: { speciesId: "king-lanternfish", kg: 3.86, cm: 71, value: 463 },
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
    stageCatch("copper-bream", 2.05, 46, 74, 1, 18 * 60 + 4);
    stageCatch("starback-trout", 1.67, 50, 97, 1, 18 * 60 + 17);
    stageCatch("moon-catfish", 3.12, 61, 137, 2, 18 * 60 + 29);
    stageCatch("ribbon-eel", 1.41, 66, 102, 2, 18 * 60 + 41);
    game.coins = 148;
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
    stageCatch("starback-trout", 1.92, 52, 111, 1, 18 * 60 + 39);
    game.coins = 214;
    game.upgrades = { rod: 1, line: 1, reel: 0, lantern: 1 };
    game.baitStock = { "glow-worm": 11, "silver-lure": 2, "crab-paste": 4 };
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
