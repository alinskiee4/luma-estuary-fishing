// quests.js — the pier board: three daily quests that give every evening
// a shape. Catch a named species, land real weight, strike perfectly, or
// find a rare fish — each quest pays coins the moment it completes.

import { SPOTS, SPECIES } from "./world.js";

export function rollDailyQuests(game) {
  const rng = game.rng;
  const spot = SPOTS[game.spotIndex];
  const speciesId = rng.pick(spot.species);
  game.quests = [
    {
      id: "species", kind: "species", speciesId, need: 2, have: 0, bonus: 45,
      label: `Catch 2 × ${SPECIES[speciesId].name}`,
    },
    {
      id: "weight", kind: "weight", need: 6, have: 0, bonus: 55,
      label: "Land 6 kg of fish today",
    },
    {
      id: "perfect", kind: "perfect", need: 2, have: 0, bonus: 60,
      label: "Land 2 perfect strikes (+50% value)",
    },
    {
      id: "rare", kind: "rare", need: 1, have: 0, bonus: 80,
      label: "Catch a rare or legendary fish",
    },
  ];
  return game.quests;
}

// Feed one counted catch into the board; returns quests completed by it.
export function advanceQuests(game, entry) {
  const done = [];
  for (const quest of game.quests || []) {
    if (quest.have >= quest.need) continue;
    if (quest.kind === "species" && entry.speciesId === quest.speciesId) quest.have += 1;
    else if (quest.kind === "weight") quest.have = Math.round((quest.have + entry.kg) * 100) / 100;
    else if (quest.kind === "perfect" && entry.perfect) quest.have += 1;
    else if (quest.kind === "rare" && ["rare", "legendary"].includes(entry.rarity)) quest.have += 1;
    if (quest.have >= quest.need) {
      quest.have = quest.need;
      game.coins += quest.bonus;
      game.dayWorth += quest.bonus;
      done.push(quest);
    }
  }
  return done;
}

export function questProgressText(quest) {
  const have = quest.kind === "weight" ? quest.have.toFixed(1) : quest.have;
  const need = quest.kind === "weight" ? quest.need.toFixed(1) : quest.need;
  return `${have}/${need}`;
}

export function nextOpenQuest(game) {
  return (game.quests || []).find((q) => q.have < q.need) || null;
}
