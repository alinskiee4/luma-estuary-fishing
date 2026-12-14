// world.js — the estuary itself: spots, species, bait, weather and the day.
// Everything the other modules need to know about Luma Estuary lives here as
// plain data plus a few pure helpers, so the rules read in one place.

export const VIEW = { width: 1280, height: 720, waterline: 392 };

// Six spots, each with its own depth band, palette, scenery and fish pool:
// shallow water teaches, deep and rocky water pays — if the line holds.
export const SPOTS = [
  {
    id: "reed-shallows", name: "Reed Shallows", depth: [0, 3],
    blurb: "Warm, weedy and kind to beginners.",
    scenery: "reeds",
    palette: { skyTop: "#2b4a7a", skyLow: "#f2a65a", waterTop: "#3e7d8c", waterDeep: "#173f52" },
    species: ["glass-minnow", "luma-perch", "copper-bream", "amber-sprat", "rosefin-darter", "willow-shiner", "honey-goby"],
  },
  {
    id: "lantern-pier", name: "Lantern Pier", depth: [3, 7],
    blurb: "Lantern light draws the evening feeders.",
    scenery: "pier",
    palette: { skyTop: "#1d2f5e", skyLow: "#ff9e5e", waterTop: "#2f6d8a", waterDeep: "#102f4a" },
    species: ["luma-perch", "copper-bream", "starback-trout", "moon-catfish", "opal-koi", "lantern-anchovy", "willow-shiner"],
  },
  {
    id: "misty-mangroves", name: "Misty Mangroves", depth: [1, 5],
    blurb: "Roots, fog and fish that ambush from cover.",
    scenery: "mangroves",
    palette: { skyTop: "#274a5e", skyLow: "#e8b07a", waterTop: "#2e6b66", waterDeep: "#0e3336" },
    species: ["rosefin-darter", "emerald-pike", "moon-catfish", "violet-darter", "copper-bream", "rootback-snapper", "honey-goby"],
  },
  {
    id: "moonlit-lagoon", name: "Moonlit Lagoon", depth: [2, 9],
    blurb: "Still, silver water. Rare fish rise after dark.",
    scenery: "lagoon",
    palette: { skyTop: "#1a2a5e", skyLow: "#c97a8c", waterTop: "#2a5d84", waterDeep: "#0c2748" },
    species: ["opal-koi", "pearl-drum", "starback-trout", "violet-darter", "sunscale-carp", "aurora-tetra", "lantern-anchovy"],
  },
  {
    id: "lighthouse-rocks", name: "Lighthouse Rocks", depth: [5, 12],
    blurb: "Surf, stone and strong shoulders required.",
    scenery: "rocks",
    palette: { skyTop: "#1c2c52", skyLow: "#f08a4e", waterTop: "#275f7e", waterDeep: "#0a243e" },
    species: ["emerald-pike", "indigo-stargazer", "ribbon-eel", "pearl-drum", "sunscale-carp", "gale-bass", "coral-wrasse"],
  },
  {
    id: "deep-channel", name: "Deep Channel", depth: [7, 16],
    blurb: "Cold, dark and worth the wait. Something old lives here.",
    scenery: "deep",
    palette: { skyTop: "#141f45", skyLow: "#e2703a", waterTop: "#24506e", waterDeep: "#081c33" },
    species: ["ribbon-eel", "moon-catfish", "indigo-stargazer", "king-lanternfish", "abyss-leviathan", "umbral-angler", "gale-bass"],
  },
];

// Original species of the Luma: shape and pattern drive the renderer,
// temperament drives the fight, value is coins per kilogram.
export const SPECIES = {
  "glass-minnow": {
    name: "Glass Minnow", shape: "slim", pattern: "stripe",
    body: "#bfe6ef", fin: "#7fc4d8", belly: "#eefafd",
    weight: [0.08, 0.4], valuePerKg: 22, fight: 0.25, rarity: "common",
    depth: [0.4, 1.6], likes: ["glow-worm"],
  },
  "luma-perch": {
    name: "Luma Perch", shape: "round", pattern: "bands",
    body: "#e8a13c", fin: "#b96a1e", belly: "#ffe3ae",
    weight: [0.4, 1.8], valuePerKg: 30, fight: 0.45, rarity: "common",
    depth: [0.8, 3.2], likes: ["glow-worm", "silver-lure"],
  },
  "copper-bream": {
    name: "Copper Bream", shape: "deep", pattern: "scales",
    body: "#c96f3b", fin: "#8f4520", belly: "#f4c48d",
    weight: [0.7, 2.6], valuePerKg: 36, fight: 0.55, rarity: "common",
    depth: [1.5, 4.5], likes: ["crab-paste", "glow-worm"],
  },
  "starback-trout": {
    name: "Starback Trout", shape: "slim", pattern: "stars",
    body: "#5e8f7b", fin: "#38604e", belly: "#e8f2d8",
    weight: [0.6, 2.4], valuePerKg: 58, fight: 0.75, rarity: "fine",
    depth: [2.0, 6.0], likes: ["silver-lure"],
  },
  "moon-catfish": {
    name: "Moon Catfish", shape: "broad", pattern: "moon",
    body: "#5a6b9e", fin: "#39466e", belly: "#cdd8f2",
    weight: [1.2, 4.5], valuePerKg: 44, fight: 0.8, rarity: "fine",
    depth: [3.0, 8.0], likes: ["crab-paste"],
  },
  "ribbon-eel": {
    name: "Ribbon Eel", shape: "ribbon", pattern: "ribbon",
    body: "#7a4a8c", fin: "#522e63", belly: "#d9b8e8",
    weight: [0.5, 1.9], valuePerKg: 72, fight: 0.9, rarity: "rare",
    depth: [5.0, 11.0], likes: ["glow-worm", "crab-paste"],
  },
  "king-lanternfish": {
    name: "King Lanternfish", shape: "deep", pattern: "lantern",
    body: "#274b73", fin: "#16324f", belly: "#a8d4f0",
    weight: [1.8, 5.5], valuePerKg: 120, fight: 1.15, rarity: "legendary",
    depth: [8.0, 14.0], likes: ["silver-lure", "glow-worm", "moon-moth"],
  },
  "amber-sprat": {
    name: "Amber Sprat", shape: "slim", pattern: "chevron",
    body: "#e8b13c", fin: "#b97a1e", belly: "#ffe9ae",
    weight: [0.1, 0.55], valuePerKg: 26, fight: 0.3, rarity: "common",
    depth: [0.3, 1.8], likes: ["ember-shrimp"],
  },
  "rosefin-darter": {
    name: "Rosefin Darter", shape: "slim", pattern: "spots",
    body: "#c95a7a", fin: "#8f2e4e", belly: "#f7d3dd",
    weight: [0.2, 0.9], valuePerKg: 40, fight: 0.5, rarity: "common",
    depth: [0.6, 2.6], likes: ["glow-worm", "ember-shrimp"],
  },
  "opal-koi": {
    name: "Opal Koi", shape: "round", pattern: "opal",
    body: "#e8e2f2", fin: "#b8a8d8", belly: "#ffffff",
    weight: [0.8, 3.2], valuePerKg: 66, fight: 0.65, rarity: "fine",
    depth: [1.2, 4.2], likes: ["moon-moth", "glow-worm"],
  },
  "emerald-pike": {
    name: "Emerald Pike", shape: "slim", pattern: "chevron",
    body: "#2e8c5e", fin: "#1a5c3c", belly: "#cdeeda",
    weight: [1.0, 4.2], valuePerKg: 62, fight: 0.95, rarity: "fine",
    depth: [1.5, 5.5], likes: ["silver-lure", "ember-shrimp"],
  },
  "violet-darter": {
    name: "Violet Darter", shape: "slim", pattern: "stripe",
    body: "#7a4ae8", fin: "#4e2a9e", belly: "#ddd0ff",
    weight: [0.3, 1.1], valuePerKg: 78, fight: 0.7, rarity: "rare",
    depth: [2.0, 6.0], likes: ["moon-moth"],
  },
  "pearl-drum": {
    name: "Pearl Drum", shape: "deep", pattern: "opal",
    body: "#d8c9a8", fin: "#a88c5e", belly: "#fff6dd",
    weight: [1.4, 5.0], valuePerKg: 58, fight: 0.85, rarity: "fine",
    depth: [3.0, 8.0], likes: ["crab-paste", "ember-shrimp"],
  },
  "sunscale-carp": {
    name: "Sunscale Carp", shape: "round", pattern: "scales",
    body: "#e87a2e", fin: "#b34e14", belly: "#ffe0ae",
    weight: [1.6, 6.0], valuePerKg: 54, fight: 0.9, rarity: "fine",
    depth: [2.5, 7.5], likes: ["crab-paste", "glow-worm"],
  },
  "indigo-stargazer": {
    name: "Indigo Stargazer", shape: "broad", pattern: "stars",
    body: "#2e3a8c", fin: "#1a2260", belly: "#b8c4f2",
    weight: [0.9, 3.4], valuePerKg: 96, fight: 1.0, rarity: "rare",
    depth: [6.0, 12.0], likes: ["moon-moth", "silver-lure"],
  },
  "abyss-leviathan": {
    name: "Abyss Leviathan", shape: "deep", pattern: "crown",
    body: "#1b3a56", fin: "#0d2036", belly: "#416f92",
    weight: [6.0, 14.0], valuePerKg: 160, fight: 1.45, rarity: "legendary",
    depth: [11.0, 16.0], likes: ["moon-moth", "crab-paste"], boss: true,
  },
  "willow-shiner": {
    name: "Willow Shiner", shape: "slim", pattern: "stripe",
    body: "#9fd8b4", fin: "#4e9e72", belly: "#f2ffe8",
    weight: [0.15, 0.8], valuePerKg: 34, fight: 0.42, rarity: "common",
    depth: [0.4, 2.2], likes: ["glow-worm", "tide-pearl"],
  },
  "honey-goby": {
    name: "Honey Goby", shape: "broad", pattern: "spots",
    body: "#d99a2b", fin: "#9e6414", belly: "#ffedbe",
    weight: [0.2, 1.0], valuePerKg: 42, fight: 0.5, rarity: "common",
    depth: [0.5, 3.0], likes: ["crab-paste", "ember-shrimp"],
  },
  "lantern-anchovy": {
    name: "Lantern Anchovy", shape: "slim", pattern: "lantern",
    body: "#7ab8d8", fin: "#3e7ea6", belly: "#eaf7ff",
    weight: [0.1, 0.6], valuePerKg: 64, fight: 0.55, rarity: "fine",
    depth: [1.0, 4.5], likes: ["glow-worm", "moon-moth"],
  },
  "rootback-snapper": {
    name: "Rootback Snapper", shape: "deep", pattern: "chevron",
    body: "#a85a3c", fin: "#6e3418", belly: "#f4d8ae",
    weight: [1.2, 4.8], valuePerKg: 68, fight: 0.98, rarity: "fine",
    depth: [1.5, 6.0], likes: ["crab-paste", "tide-pearl"],
  },
  "aurora-tetra": {
    name: "Aurora Tetra", shape: "slim", pattern: "aurora",
    body: "#4ad8c2", fin: "#8a5ae8", belly: "#e8fff8",
    weight: [0.2, 0.9], valuePerKg: 110, fight: 0.72, rarity: "rare",
    depth: [2.0, 7.0], likes: ["moon-moth", "tide-pearl"],
  },
  "gale-bass": {
    name: "Gale Bass", shape: "deep", pattern: "bands",
    body: "#4a7a9e", fin: "#274a66", belly: "#d8ecf7",
    weight: [1.8, 7.0], valuePerKg: 76, fight: 1.12, rarity: "rare",
    depth: [4.0, 11.0], likes: ["silver-lure", "ember-shrimp"],
  },
  "coral-wrasse": {
    name: "Coral Wrasse", shape: "round", pattern: "opal",
    body: "#e86a8a", fin: "#2ea8a0", belly: "#ffe8ee",
    weight: [0.6, 2.8], valuePerKg: 88, fight: 0.82, rarity: "rare",
    depth: [3.0, 9.0], likes: ["ember-shrimp", "tide-pearl"],
  },
  "umbral-angler": {
    name: "Umbral Angler", shape: "broad", pattern: "lantern",
    body: "#241a3e", fin: "#120c26", belly: "#8a7ad8",
    weight: [2.5, 8.5], valuePerKg: 145, fight: 1.3, rarity: "legendary",
    depth: [9.0, 16.0], likes: ["moon-moth", "tide-pearl"], boss: true,
  },
};

export const SPECIES_COUNT = Object.keys(SPECIES).length;

export const BAITS = [
  { id: "glow-worm", name: "Glow Worm", price: 3, note: "Shines at dusk. Almost everything notices." },
  { id: "silver-lure", name: "Silver Lure", price: 6, note: "Flashes like a fleeing minnow. Trout love it." },
  { id: "crab-paste", name: "Crab Paste", price: 5, note: "Rich and heavy. Bottom feeders follow the scent." },
  { id: "ember-shrimp", name: "Ember Shrimp", price: 7, note: "Warm spice. Pike and sprat charge it." },
  { id: "moon-moth", name: "Moon Moth", price: 9, note: "Pale wings for night water. Rare fish rise." },
  { id: "tide-pearl", name: "Tide Pearl", price: 11, note: "A pearl that hums with the turning tide. Legends listen." },
];

export const UPGRADES = [
  { id: "rod", name: "Bamboo Rod +", max: 3, basePrice: 60,
    note: "Longer casts, gentler tension spikes." },
  { id: "line", name: "Braided Line +", max: 3, basePrice: 50,
    note: "The red zone forgives you longer." },
  { id: "reel", name: "Brass Reel +", max: 3, basePrice: 55,
    note: "Reel faster, tire fish sooner." },
  { id: "lantern", name: "Pier Lantern +", max: 2, basePrice: 45,
    note: "Brighter water, quicker bites after dark." },
  { id: "charm", name: "Lucky Charm +", max: 3, basePrice: 70,
    note: "Rare and legendary fish notice you sooner." },
  { id: "net", name: "Landing Net +", max: 2, basePrice: 65,
    note: "A wider perfect-strike window, gentler landings." },
];

export const WEATHERS = [
  { id: "clear", name: "Clear", bite: 1.0, note: "A calm amber evening." },
  { id: "breeze", name: "Breeze", bite: 1.15, note: "Ripples hide your line." },
  { id: "rain", name: "Soft Rain", bite: 1.35, note: "Rain rings wake the whole estuary." },
  { id: "fog", name: "Fog", bite: 0.85, note: "Quiet water, shy fish, big shadows." },
  { id: "golden", name: "Golden Hour", bite: 1.25, note: "Low sun, bold fish, long shadows." },
  { id: "storm-edge", name: "Storm Edge", bite: 1.45, note: "Electric air. Big fish feed before the rain." },
];

// Four tide phases turn through the evening. The tide is a real system,
// not a label: it speeds or slows bites, lifts catch value, and pulls
// rare and deep fish into reach on the flood and the ebb.
export const TIDES = [
  { id: "slack", name: "Slack Water", bite: 0.92, value: 1.0, rare: 0.9,
    hint: "still water, patient fish", arrow: "·" },
  { id: "flood", name: "Flood Tide", bite: 1.28, value: 1.1, rare: 1.45,
    hint: "the sea pushes in — rare fish ride it", arrow: "⇑" },
  { id: "high", name: "High Tide", bite: 1.12, value: 1.2, rare: 1.2,
    hint: "deep water over the pier stones, best prices", arrow: "▲" },
  { id: "ebb", name: "Ebb Tide", bite: 1.38, value: 1.06, rare: 1.55,
    hint: "the current runs out — predators hunt the flow", arrow: "⇓" },
];

export function tideFor(minutes, day = 1) {
  const step = Math.floor((minutes - 17 * 60) / 48) + (day - 1) * 2;
  return TIDES[((step % 4) + 4) % 4];
}

// Tide Tournament: every counted catch scores points by value and rarity;
// tiers are the pier's evening leaderboard, from Deckhand to Tide Legend.
export const TOURNAMENT_TIERS = [
  [0, "Deckhand"], [120, "Pier Regular"], [300, "Lantern Angler"],
  [550, "Tide Runner"], [900, "Estuary Champion"], [1400, "Tide Legend"],
];
export function tournamentTier(points) {
  let tier = TOURNAMENT_TIERS[0][1];
  for (const [need, name] of TOURNAMENT_TIERS) if (points >= need) tier = name;
  return tier;
}

// The evening in four acts; each act favours different water.
export function dayPhase(minutes) {
  if (minutes < 17 * 60 + 45) return { id: "golden", name: "Golden Hour", hint: "shallows wake first" };
  if (minutes < 18 * 60 + 45) return { id: "dusk", name: "Dusk Feed", hint: "lantern light draws them in" };
  if (minutes < 19 * 60 + 45) return { id: "twilight", name: "Twilight", hint: "rare fish rise in the lagoon" };
  return { id: "night", name: "Lantern Night", hint: "deep water, old fish, steady hands" };
}

// A three-evening forecast so tomorrow's spot choice starts tonight.
export function forecastFor(day, rng) {
  const out = [];
  for (let i = 0; i < 3; i++) out.push(WEATHERS[Math.floor(rng.next() * WEATHERS.length)]);
  return out;
}

// A tiny seeded random so screenshot scenes and tests are reproducible,
// while ordinary play seeds itself from the clock.
export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return {
    next() {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    },
    range(lo, hi) { return lo + this.next() * (hi - lo); },
    pick(list) { return list[Math.floor(this.next() * list.length)]; },
    chance(p) { return this.next() < p; },
  };
}

export function speciesForSpot(spot, baitId, rng, luck = 0, night = false, tide = null) {
  const pool = [];
  for (const id of spot.species) {
    const s = SPECIES[id];
    let weight = s.rarity === "common" ? 10 : s.rarity === "fine" ? 5 : s.rarity === "rare" ? 2.2 : 0.8;
    if (s.likes.includes(baitId)) weight *= 2.4;
    if (s.rarity === "rare" || s.rarity === "legendary") weight *= 1 + luck * 0.55;
    if (night && (s.rarity === "rare" || s.rarity === "legendary")) weight *= 1.7;
    if (s.boss && !night) weight *= 0.25;   // the Leviathan mostly keeps night hours
    if (tide && (s.rarity === "rare" || s.rarity === "legendary")) weight *= tide.rare;
    if (tide && tide.id === "high" && s.depth[0] >= 5) weight *= 1.5; // deep fish over the stones
    pool.push({ id, weight });
  }
  let roll = rng.next() * pool.reduce((sum, p) => sum + p.weight, 0);
  for (const p of pool) {
    roll -= p.weight;
    if (roll <= 0) return p.id;
  }
  return pool[pool.length - 1].id;
}

export function rollFish(speciesId, rng) {
  const s = SPECIES[speciesId];
  // Weight leans small; the occasional heavy fish is the story of the day.
  const t = Math.pow(rng.next(), 1.6);
  const kg = s.weight[0] + t * (s.weight[1] - s.weight[0]);
  const cm = Math.round(14 + Math.cbrt(kg) * 26 + rng.range(-2, 3));
  const value = Math.max(2, Math.round(kg * s.valuePerKg * rng.range(0.9, 1.15)));
  return { speciesId, kg: Math.round(kg * 100) / 100, cm, value };
}

export function clockLabel(minutes) {
  const h = Math.floor(minutes / 60) % 24;
  const m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

// Sky mood from the clock: gold at 17:00, violet by 20:00, dawn resets.
export function duskAmount(minutes) {
  if (minutes < 360) return 0.85;               // before dawn
  if (minutes < 1020) return 0.15;              // daytime
  return Math.min(1, 0.15 + (minutes - 1020) / 220);
}
