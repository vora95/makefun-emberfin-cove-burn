// Emberfin Cove — game state, input and the frame loop. The scene is
// painted by render-scene.js, the loop lives in fishing-loop.js; this file
// owns the angler's day: coins, ledger, collection, gear and spots.

import { SPECIES } from './fish-species.js';
import { SPOTS, WEATHERS } from './world.js';
import { GEAR, nextTier } from './gear-shop.js';
import { ensureAudio, sfx } from './audio.js';
import {
  drawSky, drawWater, drawFish, drawPierAndAngler, drawLine,
  drawBobber, drawSplashes, drawHud, WATER_Y, PANEL_X,
} from './render-scene.js';
import {
  makeRng, startCharge, releaseCast, hookAttempt, endCast,
  setBanner, updateLoop, jumpHeight, splash,
} from './fishing-loop.js';

const canvas = document.getElementById('water');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

const g = {
  time: 0,
  hour: 18.55,               // golden dusk to open on
  fastTime: false,
  spot: 0,
  unlocked: [0],
  weather: WEATHERS[1],
  phase: 'idle',
  charge: 0, chargeDir: 1, castDepth: 0.4,
  bobber: null, bobberFlight: null, biteIn: 0, biteWindow: 0,
  nibblesLeft: 0, nextNibble: 0,
  fight: null, tension: 0, rodBend: 0, rodAngle: -0.62, rodTip: null,
  lineTo: null, reeling: false,
  coins: 40, dayValue: 0, lifetimeValue: 0, catchCount: 0, combo: 0,
  log: [], collection: {},
  owned: { rod: 0, line: 0, lure: 0 },
  panel: null, shopButtons: [],
  banner: null, catchCard: null,
  particles: [], rings: [], bubbles: [], ambient: [],
  input: { hold: false },
  allSpecies: SPECIES,
  rng: makeRng(20261213),
  sunX: 640,
};

// ambient shadows cruising each depth band, so the water is never empty
for (let i = 0; i < 9; i++) {
  const s = SPECIES[[0, 1, 2, 4, 5, 3, 6, 8, 10][i]];
  g.ambient.push({
    species: s,
    x: 330 + g.rng() * 560,
    y: WATER_Y + 56 + s.depth * 300,
    dir: g.rng() > 0.5 ? 1 : -1,
    speed: 16 + g.rng() * 30,
    len: 52 + g.rng() * 66,
    flap: g.rng() * 9,
  });
}

function travelTo(spotId) {
  if (!g.unlocked.includes(spotId)) {
    setBanner(g, `${SPOTS[spotId].name} unlocks at ${SPOTS[spotId].unlock} 🪙 of catch value`, '#ffb59a');
    return;
  }
  if (g.spot === spotId) return;
  g.spot = spotId;
  endCast(g);
  g.weather = WEATHERS[Math.floor(g.rng() * WEATHERS.length)];
  setBanner(g, `${SPOTS[spotId].name} — ${SPOTS[spotId].blurb}`, '#ffd9a0');
}

function buyGear(key) {
  const next = nextTier(g.owned, key);
  if (!next) return;
  if (g.coins < next.cost) {
    setBanner(g, `Not enough coins for the ${next.name} (${next.cost} 🪙)`, '#ffb59a');
    return;
  }
  g.coins -= next.cost;
  g.owned[key] += 1;
  sfx.buy();
  setBanner(g, `Bought the ${next.name}! ${next.note}`, '#aef2c0');
}

function press() {
  ensureAudio();
  if (g.panel) return;
  if (g.phase === 'idle') startCharge(g);
  else if (g.phase === 'bite' || g.phase === 'wait') hookAttempt(g);
  g.input.hold = true;
}

function release() {
  g.input.hold = false;
  if (g.phase === 'charge') releaseCast(g);
}

canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (canvas.width / rect.width);
  const y = (e.clientY - rect.top) * (canvas.height / rect.height);
  if (g.panel === 'shop') {
    const btn = g.shopButtons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (btn) buyGear(btn.key);
    return;
  }
  if (g.panel) { g.panel = null; return; }
  press();
});
window.addEventListener('pointerup', release);
canvas.addEventListener('pointerleave', release);

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  ensureAudio();
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'enter') { e.preventDefault(); press(); }
  else if (k === 'b') g.panel = g.panel === 'shop' ? null : 'shop';
  else if (k === 'c') g.panel = g.panel === 'collection' ? null : 'collection';
  else if (k === 't') { g.fastTime = !g.fastTime; setBanner(g, g.fastTime ? '⏩ time rushes by…' : '🕰 time settles', '#cfe3e8'); }
  else if (k === '1' || k === '2' || k === '3') travelTo(Number(k) - 1);
  else if (k === 'escape') g.panel = null;
});
window.addEventListener('keyup', (e) => {
  if (e.key === ' ' || e.key === 'Enter') release();
});

// A gentle plucked bed while you fish; denser at dusk.
let pluckStep = 0, pluckIn = 2;
function musicTick(dt) {
  pluckIn -= dt;
  if (pluckIn <= 0) {
    pluckIn = 1.6 + g.rng() * 2.4;
    sfx.pluck(pluckStep++);
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last ?? now)) / 1000);
  frame.last = now;
  updateLoop(g, dt);
  musicTick(dt);

  drawSky(ctx, g);
  drawWater(ctx, g);
  // ambient fish under the surface, dimmer with depth
  for (const a of g.ambient) {
    const alpha = 0.85 - a.species.depth * 0.45;
    drawFish(ctx, a.species, a.x, a.y + Math.sin(g.time * 1.3 + a.flap) * 5, a.len, a.dir, a.flap, alpha);
  }
  // the hooked fish, leaping clear when it jumps
  if (g.phase === 'fight' && g.fight) {
    const f = g.fight;
    const jy = jumpHeight(f);
    const tilt = jy > 4 ? -0.5 : 0;
    ctx.save();
    ctx.translate(f.x, f.y - jy);
    ctx.rotate(tilt * (f.dir ?? -1) * -1);
    ctx.translate(-f.x, -(f.y - jy));
    drawFish(ctx, f.species, f.x, f.y - jy, 92 + f.kg * 7, -1, f.flap);
    ctx.restore();
    if (jy > 10) splashRingOnce(f.x);
  }
  drawPierAndAngler(ctx, g);
  drawLine(ctx, g);
  if (g.bobber && g.phase !== 'fight') drawBobber(ctx, g.bobber.x, g.bobber.y, g.bobber.dip);
  drawSplashes(ctx, g);
  drawHud(ctx, g);
  requestAnimationFrame(frame);
}

let lastRingAt = 0;
function splashRingOnce(x) {
  if (g.time - lastRingAt > 0.22) {
    lastRingAt = g.time;
    g.rings.push({ x, y: WATER_Y + 6, r: 10, life: 0.8 });
  }
}

// ---- staged scenes for the maker's screenshots (?scene=...) ----
// Each is the real game state, set up the way an hour of play would leave
// it, so the cover shows the fight, the ledger and the shop truthfully.
function seedLedger() {
  const byId = (id) => SPECIES.find((s) => s.id === id);
  g.log = [
    { species: byId('perch'), kg: 1.2, price: 11 },
    { species: byId('pike'), kg: 2.8, price: 31 },
    { species: byId('koi'), kg: 1.9, price: 68 },
    { species: byId('catfish'), kg: 4.1, price: 30 },
    { species: byId('emberfin'), kg: 2.6, price: 214 },
    { species: byId('perch'), kg: 0.9, price: 9 },
  ];
  g.catchCount = 6;
  g.dayValue = g.log.reduce((a, e) => a + e.price, 0);
  g.coins = 40 + g.dayValue;
  g.combo = 3;
  for (const e of g.log) {
    const rec = g.collection[e.species.id];
    g.collection[e.species.id] = { kg: Math.max(rec?.kg ?? 0, e.kg), count: (rec?.count ?? 0) + 1 };
  }
}

const scene = params.get('scene');
if (scene === 'fight') {
  seedLedger();
  g.hour = 18.62;
  const emberfin = SPECIES.find((s) => s.id === 'emberfin');
  g.phase = 'fight';
  g.tension = 0.68;
  g.rodBend = 0.72;
  g.rodAngle = -0.72;
  g.fight = {
    species: emberfin, kg: 3.1, x: 618, y: WATER_Y + 118,
    stamina: 0.46, surge: 0.5, surgeIn: 99, snapAt: 0.83,
    dir: -1, flap: 2.2, jump: 0.92,
  };
  g.input.hold = true; // mid-reel, the way the fight is actually played
  g.lineTo = { x: 652, y: WATER_Y - 40 };
  setBanner(g, 'Hooked! Emberfin — read the tension!', '#aef2c0');
} else if (scene === 'catch') {
  seedLedger();
  g.hour = 17.4;
  const koi = SPECIES.find((s) => s.id === 'koi');
  g.catchCard = { species: koi, kg: 2.74, price: 92, isRecord: true, age: 0.4 };
  g.bobber = { x: 560, y: WATER_Y + 4, dip: 0 };
  g.phase = 'wait'; g.biteIn = 999; g.nextNibble = 999; g.nibblesLeft = 0;
  g.lineTo = { x: 560, y: WATER_Y - 10 };
} else if (scene === 'shop') {
  seedLedger();
  g.hour = 12.3;
  g.owned = { rod: 1, line: 1, lure: 0 };
  g.panel = 'shop';
  g.bobber = { x: 640, y: WATER_Y + 4, dip: 0 };
  g.phase = 'wait'; g.biteIn = 999; g.nextNibble = 999; g.nibblesLeft = 0;
  g.lineTo = { x: 640, y: WATER_Y - 10 };
} else if (scene === 'night') {
  seedLedger();
  g.hour = 22.6;
  g.spot = 2;
  g.unlocked = [0, 1, 2];
  g.weather = WEATHERS[0];
  const moonfin = SPECIES.find((s) => s.id === 'moonfish');
  g.phase = 'fight';
  g.tension = 0.44;
  g.rodBend = 0.5;
  g.rodAngle = -0.66;
  g.fight = {
    species: moonfin, kg: 1.8, x: 700, y: WATER_Y + 150,
    stamina: 0.72, surge: 0.2, surgeIn: 99, snapAt: 0.83,
    dir: -1, flap: 4.1, jump: 0,
  };
  g.lineTo = { x: 734, y: WATER_Y + 150 };
  setBanner(g, 'Moonfin rising at the Moonlit Pier…', '#cfe2ff');
} else {
  setBanner(g, 'Hold SPACE to charge your cast — dusk is feeding time!', '#ffd9a0');
}

requestAnimationFrame(frame);
