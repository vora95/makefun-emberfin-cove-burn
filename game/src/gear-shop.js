// The dockside shop: rods throw farther, line holds more tension, lures
// bend luck toward rare fish. Every tier is visible in the ledger panel.

export const GEAR = [
  { key: 'rod', name: 'Rod', icon: 'Rod', tiers: [
    { name: 'Bamboo pole', cost: 0, cast: 0.62, note: 'short casts, honest work' },
    { name: 'Cedar rod', cost: 60, cast: 0.78, note: 'reaches the drop-off' },
    { name: 'Carbon lance', cost: 170, cast: 0.92, note: 'casts to the deep channel' },
    { name: 'Emberglass rod', cost: 420, cast: 1.0, note: 'the whole cove is yours' },
  ] },
  { key: 'line', name: 'Line', icon: 'Line', tiers: [
    { name: 'Hemp twine', cost: 0, strength: 0.55, note: 'snaps if you bully it' },
    { name: 'Braided silk', cost: 55, strength: 0.75, note: 'forgives a hard reel' },
    { name: 'Spiderwire', cost: 160, strength: 0.95, note: 'hold through the runs' },
    { name: 'Moonsteel leader', cost: 400, strength: 1.2, note: 'leviathan-rated' },
  ] },
  { key: 'lure', name: 'Lure', icon: 'Lure', tiers: [
    { name: 'Bread crust', cost: 0, luck: 0, note: 'the minnows approve' },
    { name: 'Copper spinner', cost: 70, luck: 0.35, note: 'rare fish notice you' },
    { name: 'Glow jig', cost: 190, luck: 0.7, note: 'deep things rise to it' },
    { name: 'Ember lure', cost: 460, luck: 1.15, note: 'legendaries turn their heads' },
  ] },
];

export function gearStats(owned) {
  const rod = GEAR[0].tiers[owned.rod];
  const line = GEAR[1].tiers[owned.line];
  const lure = GEAR[2].tiers[owned.lure];
  return { cast: rod.cast, strength: line.strength, luck: lure.luck };
}

export function nextTier(owned, key) {
  const track = GEAR.find((g) => g.key === key);
  return track.tiers[owned[key] + 1] ?? null;
}
