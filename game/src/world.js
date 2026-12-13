// world.js — the estuary itself: spots, species, bait, weather and the day.
// Everything the other modules need to know about Luma Estuary lives here as
// plain data plus a few pure helpers, so the rules read in one place.

export const VIEW = { width: 1280, height: 720, waterline: 392 };

export const SPOTS = [
  {
    id: "reed-shallows", name: "Reed Shallows", depth: [0, 3],
    blurb: "Warm, weedy and kind to beginners.",
    palette: { skyTop: "#2b4a7a", skyLow: "#f2a65a", waterTop: "#3e7d8c", waterDeep: "#173f52" },
    species: ["glass-minnow", "luma-perch", "copper-bream"],
  },
  {
    id: "lantern-pier", name: "Lantern Pier", depth: [3, 7],
    blurb: "Lantern light draws the evening feeders.",
    palette: { skyTop: "#1d2f5e", skyLow: "#ff9e5e", waterTop: "#2f6d8a", waterDeep: "#102f4a" },
    species: ["luma-perch", "copper-bream", "starback-trout", "moon-catfish"],
  },
  {
    id: "deep-channel", name: "Deep Channel", depth: [7, 14],
    blurb: "Cold, dark and worth the wait.",
    palette: { skyTop: "#141f45", skyLow: "#e2703a", waterTop: "#24506e", waterDeep: "#081c33" },
    species: ["ribbon-eel", "moon-catfish", "starback-trout", "king-lanternfish"],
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
    depth: [8.0, 14.0], likes: ["silver-lure", "glow-worm"],
  },
};

export const BAITS = [
  { id: "glow-worm", name: "Glow Worm", price: 3, note: "Shines at dusk. Almost everything notices." },
  { id: "silver-lure", name: "Silver Lure", price: 6, note: "Flashes like a fleeing minnow. Trout love it." },
  { id: "crab-paste", name: "Crab Paste", price: 5, note: "Rich and heavy. Bottom feeders follow the scent." },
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
];

export const WEATHERS = [
  { id: "clear", name: "Clear", bite: 1.0, note: "A calm amber evening." },
  { id: "breeze", name: "Breeze", bite: 1.15, note: "Ripples hide your line." },
  { id: "rain", name: "Soft Rain", bite: 1.35, note: "Rain rings wake the whole estuary." },
  { id: "fog", name: "Fog", bite: 0.85, note: "Quiet water, shy fish, big shadows." },
];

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

export function speciesForSpot(spot, baitId, rng) {
  const pool = [];
  for (const id of spot.species) {
    const s = SPECIES[id];
    let weight = s.rarity === "common" ? 10 : s.rarity === "fine" ? 5 : s.rarity === "rare" ? 2.2 : 0.8;
    if (s.likes.includes(baitId)) weight *= 2.4;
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
