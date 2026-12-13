// The cast → wait → bite → hook → tension fight loop. A catch needs
// reading, not mashing: nibbles telegraph, the hook window is short, and
// during the fight the fish surges — reel into the green, ease off the red.

import { rollSpecies, rollWeight, priceOf } from './fish-species.js';
import { feedingFrenzy, SPOTS } from './world.js';
import { gearStats } from './gear-shop.js';
import { sfx } from './audio.js';
import { WATER_Y, PIER_X, PANEL_X } from './render-scene.js';

export function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function startCharge(g) {
  if (g.phase !== 'idle' || g.panel) return;
  g.phase = 'charge';
  g.charge = 0;
  g.chargeDir = 1;
}

export function releaseCast(g) {
  if (g.phase !== 'charge') return;
  const stats = gearStats(g.owned);
  const reach = 0.25 + g.charge * 0.75 * stats.cast;
  const targetX = PIER_X + 190 + reach * (PANEL_X - PIER_X - 300);
  g.castDepth = Math.min(SPOTS[g.spot].depthMax, 0.08 + g.charge * 0.92);
  g.bobberFlight = {
    t: 0, dur: 0.55 + g.charge * 0.45,
    fromX: g.rodTip?.x ?? PIER_X + 210, fromY: (g.rodTip?.y ?? WATER_Y - 210),
    toX: targetX, toY: WATER_Y + 6,
  };
  g.phase = 'cast';
  g.rodAngle = -0.5;
  sfx.cast();
}

export function splash(g, x, y, n = 16, color = '#dff6fa') {
  for (let i = 0; i < n; i++) {
    g.particles.push({
      x, y,
      vx: (g.rng() - 0.5) * 190,
      vy: -(60 + g.rng() * 190),
      r: 1.6 + g.rng() * 3.2,
      life: 0.55 + g.rng() * 0.5,
      color,
    });
  }
  g.rings.push({ x, y: y + 4, r: 8, life: 0.9 });
}

function scheduleBite(g) {
  const stats = gearStats(g.owned);
  const eagerness = feedingFrenzy(g.hour) * g.weather.bite * (1 + stats.luck * 0.25);
  g.biteIn = (2.2 + g.rng() * 4.5) / eagerness;
  g.nibblesLeft = 1 + Math.floor(g.rng() * 3);
  g.nextNibble = g.biteIn * (0.3 + g.rng() * 0.3);
}

export function hookAttempt(g) {
  if (g.phase === 'bite') {
    const stats = gearStats(g.owned);
    const species = rollSpecies({
      spot: g.spot, hour: g.hour, depth: g.castDepth,
      luck: stats.luck, rng: g.rng,
    });
    const kg = rollWeight(species, g.rng);
    g.fight = {
      species, kg,
      x: g.bobber.x, y: WATER_Y + 130 + species.depth * 240,
      stamina: 1, surge: 0, surgeIn: 0.7 + g.rng(),
      snapAt: Math.min(1, 0.62 + stats.strength * 0.34),
      dir: -1, flap: g.rng() * 9, jump: 0,
    };
    g.phase = 'fight';
    g.tension = 0.35;
    g.rodBend = 0.55;
    splash(g, g.bobber.x, WATER_Y + 4, 26);
    sfx.hook();
    setBanner(g, `Hooked! ${species.name} — read the tension!`, '#aef2c0');
  } else if (g.phase === 'wait') {
    // struck at a nibble: the fish spooks, combo resets
    g.combo = 0;
    setBanner(g, 'Too eager — it spooked. Wait for the !', '#ffb59a');
    endCast(g);
  }
}

export function endCast(g) {
  g.phase = 'idle';
  g.bobber = null;
  g.lineTo = null;
  g.tension = 0;
  g.rodBend = 0;
  g.rodAngle = -0.62;
  g.fight = null;
}

export function setBanner(g, text, color) {
  g.banner = { text, color, life: 2.6 };
}

function landCatch(g) {
  const f = g.fight;
  const price = priceOf(f.species, f.kg);
  const comboBonus = Math.round(price * Math.min(0.5, g.combo * 0.08));
  const total = price + comboBonus;
  g.coins += total;
  g.dayValue += total;
  g.catchCount += 1;
  g.combo += 1;
  g.log.push({ species: f.species, kg: f.kg, price: total });
  const rec = g.collection[f.species.id];
  const isRecord = !rec || f.kg > rec.kg;
  g.collection[f.species.id] = {
    kg: Math.max(rec?.kg ?? 0, f.kg),
    count: (rec?.count ?? 0) + 1,
  };
  for (const spot of SPOTS) {
    if (!g.unlocked.includes(spot.id) && g.dayValue + g.lifetimeValue >= spot.unlock) {
      g.unlocked.push(spot.id);
      setBanner(g, `${spot.name} unlocked — press ${spot.id + 1}!`, '#ffd23c');
    }
  }
  g.catchCard = { species: f.species, kg: f.kg, price: total, isRecord, age: 0 };
  splash(g, PIER_X + 120, WATER_Y + 2, 34, '#ffe9c4');
  sfx.catchFanfare(f.species.rarity);
  sfx.coin();
  endCast(g);
}

function loseFish(g, why) {
  g.combo = 0;
  setBanner(g, why, '#ff9a7a');
  if (why.includes('snapped')) sfx.snap(); else sfx.splash(0.7);
  endCast(g);
}

// Advance the loop by dt seconds. Input flags live on g.input.
export function updateLoop(g, dt) {
  g.time += dt;
  g.hour = (g.hour + dt * (g.fastTime ? 0.6 : 1 / 90)) % 24; // a day ≈ 36 min
  if (g.banner) { g.banner.life -= dt; if (g.banner.life <= 0) g.banner = null; }
  if (g.catchCard) { g.catchCard.age += dt; if (g.catchCard.age > 3.4) g.catchCard = null; }

  // particles, rings, bubbles
  for (const p of g.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; p.life -= dt * 1.15;
  }
  g.particles = g.particles.filter((p) => p.life > 0);
  for (const r of g.rings) { r.r += 95 * dt; r.life -= dt * 0.85; }
  g.rings = g.rings.filter((r) => r.life > 0);
  if (g.rng() < dt * 7) {
    g.bubbles.push({ x: 300 + g.rng() * 640, y: 700, r: 1.4 + g.rng() * 3.4, v: 22 + g.rng() * 40 });
  }
  for (const b of g.bubbles) { b.y -= b.v * dt; b.x += Math.sin(g.time * 3 + b.y * 0.05) * 14 * dt; }
  g.bubbles = g.bubbles.filter((b) => b.y > WATER_Y + 8);

  // ambient fish shadows cruising their depths
  for (const a of g.ambient) {
    a.x += a.dir * a.speed * dt;
    a.flap += dt * (5 + a.speed * 0.05);
    if (a.x < 270) { a.x = 270; a.dir = 1; }
    if (a.x > PANEL_X - 40) { a.x = PANEL_X - 40; a.dir = -1; }
  }

  switch (g.phase) {
    case 'idle':
      g.rodAngle += (-0.62 - g.rodAngle) * dt * 4;
      g.rodBend += (0 - g.rodBend) * dt * 4;
      break;

    case 'charge':
      g.charge += g.chargeDir * dt * 0.85;
      if (g.charge >= 1) { g.charge = 1; g.chargeDir = -1; }
      if (g.charge <= 0) { g.charge = 0; g.chargeDir = 1; }
      g.rodAngle = -0.62 - g.charge * 0.55;
      g.rodBend = g.charge * 0.3;
      break;

    case 'cast': {
      const f = g.bobberFlight;
      f.t += dt / f.dur;
      const t = Math.min(1, f.t);
      const x = f.fromX + (f.toX - f.fromX) * t;
      const y = f.fromY + (f.toY - f.fromY) * t - Math.sin(t * Math.PI) * 130;
      g.bobber = { x, y, dip: 0 };
      g.lineTo = { x, y };
      g.tension = 0.08;
      g.rodAngle += (-0.45 - g.rodAngle) * dt * 5;
      if (t >= 1) {
        g.phase = 'wait';
        g.bobber = { x: f.toX, y: WATER_Y + 4, dip: 0 };
        splash(g, f.toX, WATER_Y + 4, 14);
        sfx.splash(0.8);
        scheduleBite(g);
      }
      break;
    }

    case 'wait': {
      const b = g.bobber;
      b.y = WATER_Y + 4 + Math.sin(g.time * 2.2) * 2.4;
      b.dip = Math.max(0, b.dip - dt * 3);
      g.lineTo = { x: b.x, y: b.y - 14 };
      g.tension = 0.06;
      g.rodBend += (0.06 - g.rodBend) * dt * 3;
      g.biteIn -= dt;
      g.nextNibble -= dt;
      if (g.nextNibble <= 0 && g.nibblesLeft > 0 && g.biteIn > 0.5) {
        g.nibblesLeft -= 1;
        g.nextNibble = 0.5 + g.rng() * 1.1;
        b.dip = 0.8;
        g.rings.push({ x: b.x, y: WATER_Y + 8, r: 6, life: 0.7 });
        sfx.nibble();
      }
      if (g.biteIn <= 0) {
        g.phase = 'bite';
        g.biteWindow = 0.85;
        b.dip = 1.6;
        splash(g, b.x, WATER_Y + 4, 12);
        sfx.bite();
      }
      break;
    }

    case 'bite': {
      const b = g.bobber;
      b.y = WATER_Y + 9 + Math.sin(g.time * 18) * 2;
      b.dip = 1.6;
      g.lineTo = { x: b.x, y: b.y - 14 };
      g.tension = 0.3;
      g.rodBend = 0.4;
      g.biteWindow -= dt;
      if (g.biteWindow <= 0) {
        g.combo = 0;
        setBanner(g, 'It slipped the hook… watch for the !', '#ffb59a');
        endCast(g);
      }
      break;
    }

    case 'fight': {
      const f = g.fight;
      const stats = gearStats(g.owned);
      f.flap += dt * (7 + f.species.temper * 7);
      f.surgeIn -= dt;
      if (f.surgeIn <= 0) {
        f.surge = 0.65 + g.rng() * 0.75;         // a run: tension spikes if you hold
        f.surgeIn = 1.1 + g.rng() * 1.7;
        if (g.rng() < 0.3) f.jump = 1;           // sometimes it leaps, glorious and slack
        sfx.splash(1.1);
      }
      f.surge = Math.max(0, f.surge - dt * 0.9);
      f.jump = Math.max(0, f.jump - dt * 1.5);

      const reeling = g.input.hold;
      g.reeling = reeling;
      const fishPull = f.species.temper * (0.34 + f.surge * 0.85) * (0.55 + f.stamina * 0.45);
      if (reeling) {
        // tension climbs at a readable pace; stronger line climbs slower
        g.tension += (0.30 + fishPull * 0.34) * dt * (1.3 - stats.strength * 0.55);
        f.stamina -= dt * (0.16 + (g.tension > 0.45 && g.tension < 0.85 ? 0.17 : 0));
        f.x -= dt * (46 + (1 - f.stamina) * 60);
        if (g.rng() < dt * 22) sfx.reelClick();
        if (g.tension > 0.8 && g.rng() < dt * 3) sfx.strain();
      } else {
        g.tension -= dt * 0.85;
        f.stamina += dt * 0.045;                 // resting fish recovers a little
        f.x += dt * (26 + f.surge * 95);
      }
      g.tension = Math.max(0.04, g.tension);
      f.stamina = Math.min(1, f.stamina);
      f.x = Math.max(PIER_X + 105, Math.min(PANEL_X - 60, f.x));
      const targetY = WATER_Y + 90 + f.species.depth * 250 - (1 - f.stamina) * 70;
      f.y += (targetY - f.y) * dt * 1.6;
      g.rodBend = Math.min(1, g.tension * 1.05);
      g.rodAngle = -0.55 - g.tension * 0.25;
      g.lineTo = { x: f.x + 34, y: f.y - jumpHeight(f) };
      if (f.jump > 0.55 && g.rng() < dt * 26) splash(g, f.x, WATER_Y + 4, 3);

      if (g.tension >= f.snapAt + 0.14) {
        loseFish(g, `Line snapped! The ${f.species.name} is gone.`);
      } else if (f.stamina <= 0 || f.x <= PIER_X + 112) {
        landCatch(g);
      } else if (f.x >= PANEL_X - 66 && !reeling && f.surge > 0.4) {
        loseFish(g, `The ${f.species.name} shook free in the kelp.`);
      }
      break;
    }
  }
}

export function jumpHeight(f) {
  return f.jump > 0 ? Math.sin(Math.min(1, f.jump) * Math.PI) * (f.y - WATER_Y + 66) : 0;
}
