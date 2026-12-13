// Spots, sky and weather: where you stand, what hour it is, and how the
// water behaves. The renderer asks this file for palettes; the loop asks
// it how eager the fish are.

export const SPOTS = [
  { id: 0, name: 'Ember Cove', unlock: 0, depthMax: 0.75,
    blurb: 'Warm shallows under the lantern pier. Koi at dusk.',
    hills: '#274b57', hillFar: '#3a6a72', water: ['#2e7d8c', '#14505f', '#0a2e3d'] },
  { id: 1, name: 'Kelp Deep', unlock: 180, depthMax: 1.0,
    blurb: 'Cold green dark. Sturgeon below, lanternfish at midnight.',
    hills: '#1d4038', hillFar: '#2c5c4c', water: ['#1f6e5e', '#0e453c', '#06261f'] },
  { id: 2, name: 'Moonlit Pier', unlock: 420, depthMax: 0.9,
    blurb: 'Silver water, moonfin rising, something huge at night.',
    hills: '#232c4e', hillFar: '#36406e', water: ['#33549e', '#1c3266', '#0d1a3d'] },
];

export const WEATHERS = [
  { name: 'Calm', bite: 1.0, wind: 0.1 },
  { name: 'Breeze', bite: 1.15, wind: 0.45 },
  { name: 'Drift rain', bite: 1.35, wind: 0.3 },
  { name: 'Glass still', bite: 0.85, wind: 0.0 },
];

// Sky palette keyframes across 24h: [hour, top, horizon, sun/moon glow, ambient]
const SKY = [
  [0, '#060d24', '#12294d', '#dfe9ff', 0.25],
  [4.5, '#0a1633', '#27406e', '#dfe9ff', 0.32],
  [6, '#3a5a8c', '#f2a65e', '#ffd9a0', 0.62],
  [8, '#5fa8c9', '#cfe8dd', '#fff3d6', 0.95],
  [12, '#4f9fd0', '#d8f0e8', '#ffffff', 1.0],
  [16.5, '#5b93c4', '#f7d9a8', '#ffe9bb', 0.92],
  [18.5, '#4a4a86', '#ff8c52', '#ffb03c', 0.66],
  [19.8, '#1c2450', '#b5526e', '#ff9a6e', 0.42],
  [21, '#081228', '#1c3266', '#dfe9ff', 0.3],
  [24, '#060d24', '#12294d', '#dfe9ff', 0.25],
];

function hexLerp(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

export function skyAt(hour) {
  for (let i = 0; i < SKY.length - 1; i++) {
    const [h0, ...a] = SKY[i];
    const [h1, ...b] = SKY[i + 1];
    if (hour >= h0 && hour <= h1) {
      const t = (hour - h0) / (h1 - h0);
      return {
        top: hexLerp(a[0], b[0], t),
        horizon: hexLerp(a[1], b[1], t),
        glow: hexLerp(a[2], b[2], t),
        ambient: a[3] + (b[3] - a[3]) * t,
        night: 1 - Math.min(1, Math.max(0, (a[3] + (b[3] - a[3]) * t - 0.25) / 0.55)),
      };
    }
  }
  return { top: '#060d24', horizon: '#12294d', glow: '#dfe9ff', ambient: 0.25, night: 1 };
}

export function clockLabel(hour) {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour % 1) * 60);
  const phase = h < 5 ? 'deep night' : h < 8 ? 'dawn' : h < 12 ? 'morning'
    : h < 17 ? 'afternoon' : h < 20 ? 'dusk' : 'night';
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} ${phase}`;
}

// Fish feed hardest at dawn and dusk; the ledger calls it the golden hour.
export function feedingFrenzy(hour) {
  const d = (c) => Math.min(Math.abs(hour - c), 24 - Math.abs(hour - c));
  return 1 + 0.55 * Math.exp(-(d(6.5) ** 2) / 2.2) + 0.55 * Math.exp(-(d(18.7) ** 2) / 2.2);
}
