// The twelve fish of Emberfin Cove. Each species has a home depth, a temper
// (how it fights), a silhouette and colours the renderer paints, and a price
// the dockside ledger pays. Rarity is rolled against spot, time and lure.

export const RARITY = [
  { name: 'Common', color: '#b8d8dc', mult: 1 },
  { name: 'Uncommon', color: '#7fe0a8', mult: 1.8 },
  { name: 'Rare', color: '#6fc3ff', mult: 3.2 },
  { name: 'Epic', color: '#c99aff', mult: 6 },
  { name: 'Legendary', color: '#ffc857', mult: 14 },
];

// depth: 0 surface .. 1 abyss. temper: run strength / dart frequency.
// spots: which coves it haunts. hours: [from, to] in game time (0..24).
export const SPECIES = [
  { id: 'minnow', name: 'Copper Minnow', rarity: 0, depth: 0.12, temper: 0.25, kg: [0.1, 0.5], price: 4,
    spots: [0, 1, 2], hours: [0, 24], body: '#d98a4b', belly: '#f2c894', fin: '#a85a28', shape: 'slim' },
  { id: 'perch', name: 'Lantern Perch', rarity: 0, depth: 0.3, temper: 0.4, kg: [0.4, 1.6], price: 9,
    spots: [0, 2], hours: [5, 21], body: '#e0a83e', belly: '#ffe3a3', fin: '#b97a1e', shape: 'deep', stripes: 4 },
  { id: 'dace', name: 'Mist Dace', rarity: 0, depth: 0.2, temper: 0.35, kg: [0.2, 0.9], price: 7,
    spots: [0, 1], hours: [4, 12], body: '#9fb8c4', belly: '#e8f2f4', fin: '#6d8a96', shape: 'slim' },
  { id: 'catfish', name: 'Mudwhisker', rarity: 1, depth: 0.82, temper: 0.55, kg: [1.5, 6], price: 22,
    spots: [0, 1], hours: [18, 6], body: '#5d6e5a', belly: '#a8b394', fin: '#3e4c3c', shape: 'broad', whiskers: true },
  { id: 'pike', name: 'Reed Pike', rarity: 1, depth: 0.45, temper: 0.7, kg: [1, 4.5], price: 26,
    spots: [0, 1], hours: [6, 19], body: '#4e7d4a', belly: '#cfe0b0', fin: '#33542f', shape: 'long', spots: true },
  { id: 'koi', name: 'Ember Koi', rarity: 2, depth: 0.35, temper: 0.5, kg: [0.8, 3], price: 55,
    spots: [0], hours: [16, 22], body: '#f4ead8', belly: '#fffaf0', fin: '#e2603a', shape: 'deep', patches: '#e2603a' },
  { id: 'eel', name: 'Glass Eel', rarity: 2, depth: 0.7, temper: 0.8, kg: [0.5, 2.2], price: 48,
    spots: [1, 2], hours: [20, 5], body: '#7fd4d9', belly: '#dffcff', fin: '#4aa8b5', shape: 'eel', glow: '#9ff5ff' },
  { id: 'sturgeon', name: 'Old Sturgeon', rarity: 2, depth: 0.9, temper: 0.65, kg: [4, 14], price: 80,
    spots: [1], hours: [0, 24], body: '#6b7280', belly: '#c9ced6', fin: '#454b54', shape: 'broad', plates: true },
  { id: 'moonfish', name: 'Moonfin', rarity: 3, depth: 0.25, temper: 0.75, kg: [0.6, 2.4], price: 140,
    spots: [2], hours: [21, 4], body: '#dfe9ff', belly: '#ffffff', fin: '#8fb4ff', shape: 'deep', glow: '#cfe2ff' },
  { id: 'emberfin', name: 'Emberfin', rarity: 3, depth: 0.55, temper: 0.9, kg: [1.2, 4], price: 175,
    spots: [0, 1], hours: [17, 23], body: '#ff7a3c', belly: '#ffd9a0', fin: '#c23c14', shape: 'slim', glow: '#ffb03c' },
  { id: 'abyssal', name: 'Abyssal Lanternfish', rarity: 4, depth: 0.96, temper: 1.0, kg: [2, 7], price: 420,
    spots: [1], hours: [22, 3], body: '#2c3550', belly: '#5a6a94', fin: '#1a2036', shape: 'deep', glow: '#7ffbe8', lure: true },
  { id: 'coveheart', name: 'Coveheart Leviathan', rarity: 4, depth: 0.6, temper: 1.15, kg: [9, 26], price: 650,
    spots: [2], hours: [19, 2], body: '#3a6ea8', belly: '#bcd9f2', fin: '#274e78', shape: 'broad', glow: '#ffd9a0', plates: true },
];

export function hourInRange(hour, [from, to]) {
  return from <= to ? hour >= from && hour < to : hour >= from || hour < to;
}

// Weighted pick: spot and hour gate the pool, lure luck bends rarity up,
// cast depth rewards matching the species' home depth.
export function rollSpecies({ spot, hour, depth, luck, rng }) {
  const pool = SPECIES.filter((s) => s.spots.includes(spot) && hourInRange(hour, s.hours));
  const weights = pool.map((s) => {
    const base = [100, 42, 15, 4.5, 1.1][s.rarity];
    const depthFit = 1 - Math.min(0.85, Math.abs(s.depth - depth) * 1.15);
    return base * depthFit * Math.pow(1 + luck, s.rarity);
  });
  let total = weights.reduce((a, b) => a + b, 0);
  let roll = rng() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[0];
}

export function rollWeight(species, rng) {
  const [lo, hi] = species.kg;
  const t = Math.pow(rng(), 1.6); // big ones are rare
  return lo + (hi - lo) * t;
}

export function priceOf(species, kg) {
  const [lo, hi] = species.kg;
  const sizeBonus = 0.6 + 1.1 * ((kg - lo) / Math.max(0.01, hi - lo));
  return Math.max(1, Math.round(species.price * sizeBonus));
}
