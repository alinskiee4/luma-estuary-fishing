// fishing.js — the cast, the wait, the bite and the fight.
// A small state machine the renderer and interface read from:
//   idle -> charging -> flying -> waiting -> bite -> fighting -> caught
// Reading the water matters: fish shadows gather, nibbles tease, and the
// real bite is the splash with the ring. In the fight you reel while the
// fish rests and give line while it surges, or the tension snaps it.

import { SPOTS, SPECIES, BAITS, WEATHERS, speciesForSpot, rollFish, forecastFor, dayPhase, tideFor } from "./world.js";
import { rollDailyQuests, advanceQuests } from "./quests.js";

export const PHASES = ["idle", "charging", "flying", "waiting", "bite", "fighting", "caught"];

export function createGame(rng) {
  return {
    rng,
    phase: "idle",
    day: 1,
    clock: 17 * 60 + 40,          // minutes; the day ends at 20:30
    weather: WEATHERS[0],
    spotIndex: 1,                  // start on the Lantern Pier
    fisherX: 300,                  // along the pier, in view pixels
    coins: 40,
    baitIndex: 0,
    baitStock: { "glow-worm": 8, "silver-lure": 3, "crab-paste": 3, "ember-shrimp": 2, "moon-moth": 1, "tide-pearl": 1 },
    upgrades: { rod: 0, line: 0, reel: 0, lantern: 0, charm: 0, net: 0 },
    log: [],                       // every counted catch, newest first
    collection: {},                // almanac: speciesId -> { count, bestKg }
    dayWorth: 0,
    dayCaught: 0,
    totalCaught: 0,
    bestKg: 0,
    streak: 0,                     // catches in a row without a loss
    bestStreak: 0,
    perfects: 0,                   // perfect strikes landed
    tournament: 0,                 // Tide Tournament points this run
    quests: [],                    // the pier board, four daily quests
    forecast: [],                  // next three evenings' weather
    order: null,                   // legacy pier order (kept for the prompt)
    orderDone: false,
    cast: null,                    // live cast / fight details
    shadows: [],                   // fish silhouettes under the surface
    ripples: [],
    splashes: [],
    message: "",
    toast: "",
    toastUntil: 0,
    time: 0,
  };
}

export function currentSpot(game) { return SPOTS[game.spotIndex]; }
export function currentBait(game) { return BAITS[game.baitIndex]; }

export function newDailyOrder(game) {
  const spot = currentSpot(game);
  const speciesId = game.rng.pick(spot.species);
  game.order = { speciesId, need: 2, have: 0, bonus: 35 };
  game.orderDone = false;
  rollDailyQuests(game);
  game.forecast = forecastFor(game.day, game.rng);
}

export function seedShadows(game) {
  const spot = currentSpot(game);
  game.shadows = [];
  const count = 9 + game.spotIndex * 2;
  for (let i = 0; i < count; i++) {
    const speciesId = game.rng.pick(spot.species);
    game.shadows.push({
      speciesId,
      x: game.rng.range(430, 1240),
      depth: game.rng.range(0.25, 0.92),      // 0 surface, 1 bottom
      dir: game.rng.chance(0.5) ? 1 : -1,
      speed: game.rng.range(9, 30),
      size: game.rng.range(0.7, 1.5),
      wobble: game.rng.range(0, Math.PI * 2),
      interest: 0,
    });
  }
}

export function startCharge(game) {
  if (game.phase !== "idle" && game.phase !== "caught") return false;
  const bait = currentBait(game);
  if ((game.baitStock[bait.id] || 0) <= 0) {
    game.toast = `Out of ${bait.name} — press Q or visit the shop (B)`;
    game.toastUntil = game.time + 2.6;
    return false;
  }
  game.phase = "charging";
  game.cast = { power: 0, dir: 1 };
  return true;
}

export function releaseCast(game) {
  if (game.phase !== "charging") return null;
  const bait = currentBait(game);
  game.baitStock[bait.id] -= 1;
  const power = game.cast.power;                       // 0..1
  const sweet = power > 0.62 && power < 0.78;          // the marked zone
  const maxDist = 15 + game.upgrades.rod * 3;
  const distance = 4 + power * maxDist;                // metres out
  const targetX = Math.min(1230, game.fisherX + 150 + power * 640);
  game.phase = "flying";
  game.cast = {
    power, sweet, distance, targetX,
    bobberX: game.fisherX + 96, bobberY: 300,
    t: 0, waitFor: 0, nibbles: 0, biteAt: 0, hooked: null,
    tension: 0, stamina: 1, fishDist: distance, surge: 0, surgeTimer: 0,
    fishX: targetX, fishDepth: 0.45, reeling: false, strainWarned: 0,
  };
  return game.cast;
}

function scheduleBite(game) {
  const cast = game.cast;
  const lanternBonus = 1 - game.upgrades.lantern * 0.14;
  const sweetBonus = cast.sweet ? 0.62 : 1;
  const base = game.rng.range(2.6, 6.5);
  cast.biteAt = game.time + base * sweetBonus * lanternBonus / (game.weather.bite * tideFor(game.clock, game.day).bite);
  cast.nibbles = 0;
  cast.nextNibble = game.time + game.rng.range(0.9, 2.0);
}

// Strike timing is a skill: hook inside the perfect window (the first
// blink of the splash) and the catch pays +50% and feeds the streak.
export function perfectWindow(game) {
  return 0.34 + (game.upgrades.net || 0) * 0.09;
}

export function hookFish(game) {
  const cast = game.cast;
  if (!cast || game.phase !== "bite") return null;
  const night = dayPhase(game.clock).id === "night" || dayPhase(game.clock).id === "twilight";
  const speciesId = speciesForSpot(
    currentSpot(game), currentBait(game).id, game.rng, game.upgrades.charm || 0, night,
    tideFor(game.clock, game.day));
  const fish = rollFish(speciesId, game.rng);
  cast.perfect = cast.biteAt !== undefined && game.time - cast.biteAt <= perfectWindow(game);
  cast.boss = Boolean(SPECIES[speciesId].boss);
  cast.hooked = fish;
  cast.stamina = 0.55 + SPECIES[speciesId].fight * 0.6 + fish.kg * 0.06;
  cast.fishDist = cast.distance;
  cast.tension = 0.32;
  cast.surge = 0;
  cast.surgeTimer = game.rng.range(1.2, 2.4);
  game.phase = "fighting";
  return fish;
}

export function countCatch(game) {
  const fish = game.cast.hooked;
  const perfect = Boolean(game.cast.perfect);
  const streakBonus = Math.min(40, game.streak * 4);   // a hot hand pays
  const firstOfSpecies = !game.collection[fish.speciesId];
  const perfectBonus = perfect ? Math.round(fish.value * 0.5) : 0;
  const discoveryBonus = firstOfSpecies ? 25 : 0;
  const tide = tideFor(game.clock, game.day);
  const tideBonus = Math.round(fish.value * (tide.value - 1));
  const totalValue = fish.value + perfectBonus + streakBonus + discoveryBonus + tideBonus;
  const rarityPoints = { common: 2, fine: 6, rare: 16, legendary: 45 }[SPECIES[fish.speciesId].rarity] || 2;
  game.tournament = (game.tournament || 0) + Math.round(totalValue / 9) + rarityPoints + (perfect ? 12 : 0);
  const entry = {
    ...fish,
    value: totalValue,
    baseValue: fish.value,
    perfect, perfectBonus, streakBonus, discoveryBonus, tideBonus, tide: tide.name,
    boss: Boolean(game.cast.boss),
    species: SPECIES[fish.speciesId].name,
    rarity: SPECIES[fish.speciesId].rarity,
    spot: currentSpot(game).name,
    clock: game.clock,
    day: game.day,
  };
  game.log.unshift(entry);
  game.dayWorth += totalValue;
  game.dayCaught += 1;
  game.totalCaught += 1;
  game.bestKg = Math.max(game.bestKg, fish.kg);
  game.streak += 1;
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  if (perfect) game.perfects += 1;
  const record = game.collection[fish.speciesId] || { count: 0, bestKg: 0 };
  record.count += 1;
  record.bestKg = Math.max(record.bestKg, fish.kg);
  game.collection[fish.speciesId] = record;
  const questsDone = advanceQuests(game, entry);
  if (questsDone.length) {
    const q = questsDone[0];
    game.toast = `Quest complete: ${q.label}  +${q.bonus} coins`;
    game.toastUntil = game.time + 3.6;
  } else if (firstOfSpecies) {
    game.toast = `New species for the almanac: ${entry.species}! +25c`;
    game.toastUntil = game.time + 3.2;
  } else if (perfect) {
    game.toast = `Perfect strike! +${perfectBonus}c bonus`;
    game.toastUntil = game.time + 2.8;
  }
  if (game.order && !game.orderDone && fish.speciesId === game.order.speciesId) {
    game.order.have += 1;
    if (game.order.have >= game.order.need) {
      game.orderDone = true;
      game.coins += game.order.bonus;
      game.dayWorth += game.order.bonus;
    }
  }
  game.phase = "caught";
  return entry;
}

function loseFish(game, reason) {
  game.phase = "idle";
  game.cast = null;
  game.streak = 0;               // the streak is what a loss costs you
  game.toast = reason;
  game.toastUntil = game.time + 3;
  return reason;
}

// Advance the whole simulation. `input` = { holding, move } where holding is
// Space or the mouse button, move is -1/0/1 along the pier.
// Returns a list of event names for sound and interface reactions.
export function updateGame(game, dt, input) {
  const events = [];
  game.time += dt;
  game.clock += dt * 0.55;                       // a day lasts ~5 minutes
  if (game.clock >= 20 * 60 + 30) events.push("day-end");

  if ((game.phase === "idle" || game.phase === "caught") && input.move) {
    game.fisherX = Math.max(215, Math.min(430, game.fisherX + input.move * 150 * dt));
  }

  // Fish shadows drift, and gather toward a waiting bobber.
  const cast = game.cast;
  for (const s of game.shadows) {
    s.wobble += dt * 2.2;
    let vx = s.dir * s.speed;
    if (cast && (game.phase === "waiting" || game.phase === "bite")) {
      const dx = cast.bobberX - s.x;
      if (Math.abs(dx) < 330) {
        s.interest = Math.min(1, s.interest + dt * 0.35);
        vx = Math.sign(dx) * (14 + s.interest * 42);
        if (Math.abs(dx) < 46) vx *= 0.25;
      }
    } else {
      s.interest = Math.max(0, s.interest - dt * 0.2);
    }
    s.x += vx * dt;
    s.dir = vx >= 0 ? 1 : -1;
    if (s.x < 405) { s.x = 405; s.dir = 1; }
    if (s.x > 1255) { s.x = 1255; s.dir = -1; }
  }
  game.ripples = game.ripples.filter((r) => (r.age += dt) < 1.6);
  game.splashes = game.splashes.filter((s) => (s.age += dt) < 0.7);

  if (!cast) return events;

  if (game.phase === "charging") {
    cast.power += cast.dir * dt * 0.85;
    if (cast.power >= 1) { cast.power = 1; cast.dir = -1; }
    if (cast.power <= 0) { cast.power = 0; cast.dir = 1; }
  }

  if (game.phase === "flying") {
    cast.t += dt * 1.55;
    const t = Math.min(1, cast.t);
    const fromX = game.fisherX + 96;
    cast.bobberX = fromX + (cast.targetX - fromX) * t;
    cast.bobberY = 300 + (392 - 300) * t - Math.sin(t * Math.PI) * (120 + cast.power * 90);
    if (t >= 1) {
      game.phase = "waiting";
      cast.bobberY = 392;
      game.splashes.push({ x: cast.bobberX, y: 392, age: 0, big: false });
      game.ripples.push({ x: cast.bobberX, age: 0, big: true });
      scheduleBite(game);
      events.push("splash");
    }
  }

  if (game.phase === "waiting") {
    cast.bobberY = 392 + Math.sin(game.time * 2.4) * 2.5;
    if (game.time >= cast.nextNibble && game.time < cast.biteAt - 0.4) {
      cast.nibbles += 1;
      cast.nextNibble = game.time + game.rng.range(0.8, 1.7);
      game.ripples.push({ x: cast.bobberX + game.rng.range(-14, 14), age: 0, big: false });
      events.push("nibble");
    }
    if (game.time >= cast.biteAt) {
      game.phase = "bite";
      cast.biteEnds = game.time + 1.15;
      game.splashes.push({ x: cast.bobberX, y: 392, age: 0, big: true });
      game.ripples.push({ x: cast.bobberX, age: 0, big: true });
      events.push("bite");
    }
  }

  if (game.phase === "bite") {
    cast.bobberY = 392 + Math.sin(game.time * 26) * 5;
    if (game.time > cast.biteEnds) {
      events.push("escaped");
      loseFish(game, "Too slow — the fish stole the bait.");
    }
  }

  if (game.phase === "fighting") {
    const fish = cast.hooked;
    const temper = SPECIES[fish.speciesId].fight;
    cast.surgeTimer -= dt;
    if (cast.surgeTimer <= 0) {
      cast.surge = cast.surge > 0 ? 0 : game.rng.range(0.7, 1.4) * (0.5 + temper * 0.6);
      cast.surgeTimer = cast.surge > 0
        ? game.rng.range(0.8, 1.5)
        : game.rng.range(1.1, 2.3) / (0.6 + temper * 0.5);
      if (cast.surge > 0) events.push("surge");
    }
    const reeling = input.holding;
    cast.reeling = reeling;
    const rodEase = 1 - game.upgrades.rod * 0.13;
    if (reeling) {
      cast.tension += dt * (0.26 + cast.surge * 0.62) * rodEase;
      cast.fishDist -= dt * (2.7 + game.upgrades.reel * 0.6) * (cast.surge > 0 ? 0.22 : 1);
      cast.stamina -= dt * (0.085 + game.upgrades.reel * 0.02) * (cast.surge > 0 ? 0.4 : 1.3);
      if (Math.random() < dt * 9) events.push("reel");
    } else {
      cast.tension -= dt * 0.55;
      cast.fishDist += dt * cast.surge * 1.15;
      cast.stamina -= dt * 0.012;
    }
    cast.tension += dt * cast.surge * 0.16 * rodEase;
    cast.tension = Math.max(0.04, Math.min(1.25, cast.tension));
    cast.fishDist = Math.max(0, Math.min(cast.distance + 6, cast.fishDist));
    const span = Math.max(1, cast.distance);
    cast.fishX = game.fisherX + 130 + (cast.fishDist / span) * (cast.targetX - game.fisherX - 130);
    cast.fishDepth = 0.3 + 0.45 * (cast.fishDist / span) + Math.sin(game.time * 3.1) * 0.05;
    if (cast.tension > 0.82 && game.time - cast.strainWarned > 0.5) {
      cast.strainWarned = game.time;
      events.push("strain");
    }
    const snapAt = 1.02 + game.upgrades.line * 0.09;
    if (cast.tension >= snapAt) {
      events.push("snap");
      loseFish(game, "The line snapped! Ease off while it surges.");
    } else if (cast.fishDist <= 0.4 || cast.stamina <= 0) {
      events.push("caught");
      countCatch(game);
    }
  }

  return events;
}

export function endDay(game) {
  const summary = {
    day: game.day, caught: game.dayCaught, worth: game.dayWorth,
    bestKg: game.bestKg, coins: game.coins,
  };
  game.coins += game.dayWorth;      // the pier buys the day's catch
  game.day += 1;
  game.clock = 17 * 60 + 20;
  game.dayWorth = 0;
  game.dayCaught = 0;
  game.phase = "idle";
  game.cast = null;
  game.weather = (game.forecast && game.forecast[0]) || game.rng.pick(WEATHERS);
  newDailyOrder(game);
  seedShadows(game);
  return summary;
}

export function buyBait(game, baitId, packs = 5) {
  const bait = BAITS.find((b) => b.id === baitId);
  const cost = bait.price * packs;
  if (game.coins < cost) return false;
  game.coins -= cost;
  game.baitStock[baitId] = (game.baitStock[baitId] || 0) + packs;
  return true;
}

export function upgradePrice(game, upgrade) {
  const level = game.upgrades[upgrade.id];
  return level >= upgrade.max ? null : upgrade.basePrice + level * 45;
}

export function buyUpgrade(game, upgrade) {
  const price = upgradePrice(game, upgrade);
  if (price === null || game.coins < price) return false;
  game.coins -= price;
  game.upgrades[upgrade.id] += 1;
  return true;
}
