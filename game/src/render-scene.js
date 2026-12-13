// Painting Emberfin Cove: layered sky and water, silhouetted hills, the
// lantern pier, fish that look like their species, and the dockside ledger
// panel that shows what the day was worth. Everything is canvas paths —
// no images, so the screenshots are the game's own render.

import { RARITY } from './fish-species.js';
import { SPOTS, skyAt, clockLabel } from './world.js';
import { GEAR } from './gear-shop.js';

export const W = 1280;
export const H = 720;
export const WATER_Y = 330;      // surface line
export const PIER_X = 150;       // where the angler stands
export const PANEL_X = 958;      // ledger panel left edge

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function seeded(n) { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }

export function drawSky(ctx, g) {
  const sky = skyAt(g.hour);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(1, sky.horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y);

  // stars fade in with night
  if (sky.night > 0.15) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 130; i++) {
      const x = seeded(i) * W, y = seeded(i + 500) * (WATER_Y - 60);
      const tw = 0.5 + 0.5 * Math.sin(g.time * 2 + i * 1.7);
      ctx.globalAlpha = sky.night * (0.25 + 0.65 * tw) * (1 - y / WATER_Y);
      ctx.fillRect(x, y, seeded(i + 9) > 0.85 ? 2.4 : 1.4, 1.4);
    }
    ctx.globalAlpha = 1;
  }

  // sun by day, moon by night, both riding the same arc
  const arc = ((g.hour - 6) / 12) * Math.PI;
  const dayX = 180 + (W - 360) * Math.min(1, Math.max(0, (g.hour - 6) / 12));
  const sunY = WATER_Y - 40 - Math.sin(Math.max(0, Math.min(Math.PI, arc))) * 210;
  if (sky.ambient > 0.45) {
    const glow = ctx.createRadialGradient(dayX, sunY, 4, dayX, sunY, 150);
    glow.addColorStop(0, sky.glow);
    glow.addColorStop(0.25, sky.glow + 'aa');
    glow.addColorStop(1, sky.glow + '00');
    ctx.fillStyle = glow;
    ctx.fillRect(dayX - 160, sunY - 160, 320, 320);
    ctx.fillStyle = '#fff7e0';
    ctx.beginPath(); ctx.arc(dayX, sunY, 30, 0, Math.PI * 2); ctx.fill();
    g.sunX = dayX;
  } else {
    const mx = 980, my = 92;
    const glow = ctx.createRadialGradient(mx, my, 4, mx, my, 120);
    glow.addColorStop(0, '#dfe9ffcc'); glow.addColorStop(1, '#dfe9ff00');
    ctx.fillStyle = glow; ctx.fillRect(mx - 130, my - 130, 260, 260);
    ctx.fillStyle = '#eef3ff';
    ctx.beginPath(); ctx.arc(mx, my, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sky.top;
    ctx.beginPath(); ctx.arc(mx + 13, my - 6, 22, 0, Math.PI * 2); ctx.fill();
    g.sunX = mx;
  }

  // drifting cloud silhouettes
  ctx.fillStyle = `rgba(255,255,255,${0.10 + sky.ambient * 0.14})`;
  for (let i = 0; i < 6; i++) {
    const cx = ((seeded(i + 31) * 1500 + g.time * (4 + i)) % 1500) - 120;
    const cy = 46 + seeded(i + 77) * 130;
    const s = 0.7 + seeded(i + 3) * 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44 * s, cy + 5 * s, 52 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 48 * s, cy + 6 * s, 46 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // far and near hill silhouettes with pine teeth
  const spot = SPOTS[g.spot];
  hillBand(ctx, spot.hillFar, WATER_Y - 96, 46, 7, g.time * 0.4);
  hillBand(ctx, spot.hills, WATER_Y - 38, 34, 13, 0);
}

function hillBand(ctx, color, baseY, amp, seed, drift) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 16) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + seed)) * amp - Math.sin(x * 0.011 + seed * 2) * amp * 0.35;
    ctx.lineTo(x, y);
    // pine teeth
    if ((x / 16 + seed) % 3 === 0) {
      ctx.lineTo(x + 5, y - 13 - seeded(x + seed) * 12);
      ctx.lineTo(x + 10, y);
    }
  }
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
}

export function drawWater(ctx, g) {
  const spot = SPOTS[g.spot];
  const sky = skyAt(g.hour);
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, spot.water[0]);
  grad.addColorStop(0.45, spot.water[1]);
  grad.addColorStop(1, spot.water[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // god-ray shafts slanting into the deep
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const x = 260 + i * 190 + Math.sin(g.time * 0.3 + i * 2.1) * 26;
    const ray = ctx.createLinearGradient(x, WATER_Y, x + 130, H);
    ray.addColorStop(0, `rgba(255,225,170,${0.10 * sky.ambient + 0.02})`);
    ray.addColorStop(1, 'rgba(255,225,170,0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 62, WATER_Y);
    ctx.lineTo(x + 210, H); ctx.lineTo(x + 90, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // sun/moon glitter path on the surface
  const gx = g.sunX ?? 640;
  for (let i = 0; i < 90; i++) {
    const y = WATER_Y + 4 + seeded(i + 900) * 150;
    const spread = 26 + (y - WATER_Y) * 0.85;
    const x = gx + (seeded(i + 300) - 0.5) * 2 * spread + Math.sin(g.time * 2.4 + i) * 7;
    const len = 8 + seeded(i + 40) * 30 * (1 - (y - WATER_Y) / 220);
    ctx.strokeStyle = `rgba(255,230,180,${0.10 + 0.30 * sky.ambient * (1 - (y - WATER_Y) / 190)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
  }

  // moving wavelets
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 9; row++) {
    const y = WATER_Y + 14 + row * 40;
    ctx.strokeStyle = `rgba(210,245,245,${0.16 - row * 0.013})`;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 14) {
      const yy = y + Math.sin(x * 0.02 + g.time * (1.1 + row * 0.12) + row * 2.4) * (2.2 + row * 0.35);
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // kelp and reeds in the shallows
  drawKelp(ctx, g);
  // rising bubbles and drifting motes
  ctx.fillStyle = 'rgba(220,250,255,0.5)';
  for (const b of g.bubbles) {
    ctx.globalAlpha = Math.max(0, 0.55 - b.r * 0.05);
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawKelp(ctx, g) {
  for (let i = 0; i < 26; i++) {
    const x = 330 + seeded(i + 61) * 880;
    const hgt = 60 + seeded(i + 17) * (g.spot === 1 ? 230 : 120);
    const sway = Math.sin(g.time * 0.9 + i * 1.3) * 13;
    ctx.strokeStyle = g.spot === 1 ? 'rgba(46,140,96,0.55)' : 'rgba(52,130,110,0.4)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway * 0.4, H - hgt * 0.55, x + sway, H - hgt);
    ctx.stroke();
    ctx.fillStyle = 'rgba(90,190,130,0.5)';
    ctx.beginPath();
    ctx.ellipse(x + sway, H - hgt, 6, 13, sway * 0.02, 0, Math.PI * 2);
    ctx.fill();
  }
}

// A fish that looks like its species: body plan, fins, stripes, glow.
export function drawFish(ctx, s, x, y, len, dir, flap, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const hgt = len * (s.shape === 'deep' ? 0.52 : s.shape === 'broad' ? 0.46 : s.shape === 'eel' ? 0.16 : 0.34);
  const bend = Math.sin(flap) * len * 0.07;

  if (s.glow) {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, len * 0.95);
    glow.addColorStop(0, s.glow + '55');
    glow.addColorStop(1, s.glow + '00');
    ctx.fillStyle = glow;
    ctx.fillRect(-len, -len * 0.7, len * 2, len * 1.4);
  }

  // tail fin, sweeping with the flap
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, bend * 0.4);
  ctx.lineTo(-len * 0.72, -hgt * 0.62 + bend);
  ctx.lineTo(-len * 0.64, bend * 0.8);
  ctx.lineTo(-len * 0.72, hgt * 0.62 + bend);
  ctx.closePath(); ctx.fill();
  // dorsal fin
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.05, -hgt * 0.95, len * 0.24, -hgt * 0.4);
  ctx.closePath(); ctx.fill();

  // body
  const bodyGrad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  bodyGrad.addColorStop(0, s.body);
  bodyGrad.addColorStop(0.72, s.body);
  bodyGrad.addColorStop(1, s.belly);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.22, -hgt * 0.58, -len * 0.16, -hgt * 0.4);
  ctx.quadraticCurveTo(-len * 0.44, -hgt * 0.2 + bend * 0.4, -len * 0.46, bend * 0.4);
  ctx.quadraticCurveTo(-len * 0.44, hgt * 0.24 + bend * 0.4, -len * 0.14, hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.24, hgt * 0.56, len * 0.5, 0);
  ctx.fill();

  ctx.save();
  ctx.clip();
  if (s.stripes) {
    ctx.fillStyle = 'rgba(60,36,8,0.35)';
    for (let i = 0; i < s.stripes; i++) {
      const sx = len * (0.28 - i * 0.17);
      ctx.fillRect(sx, -hgt * 0.6, len * 0.055, hgt * 1.2);
    }
  }
  if (s.spots) {
    ctx.fillStyle = 'rgba(240,250,210,0.55)';
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.arc(len * (0.36 - seeded(i + 5) * 0.75), (seeded(i + 55) - 0.5) * hgt * 0.8, len * 0.022, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (s.patches) {
    ctx.fillStyle = s.patches;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(len * (0.3 - i * 0.2), (seeded(i + 21) - 0.5) * hgt * 0.55, len * 0.11, hgt * 0.3, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (s.plates) {
    ctx.strokeStyle = 'rgba(20,26,34,0.45)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(len * (0.3 - i * 0.16), 0, hgt * 0.42, -1.1, 1.1);
      ctx.stroke();
    }
  }
  // scale sheen
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.ellipse(len * 0.08, -hgt * 0.22, len * 0.34, hgt * 0.2, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // pectoral fin, gill, eye, mouth
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.16, hgt * 0.14);
  ctx.quadraticCurveTo(len * 0.02, hgt * 0.52, -len * 0.1, hgt * 0.3);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(len * 0.26, 0, hgt * 0.4, -1.15, 1.15); ctx.stroke();
  ctx.fillStyle = '#10151c';
  ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.13, Math.max(2.2, len * 0.032), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(len * 0.37, -hgt * 0.16, Math.max(0.9, len * 0.012), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.arc(len * 0.47, hgt * 0.06, len * 0.045, 0.4, 2.4); ctx.stroke();

  if (s.whiskers) {
    ctx.strokeStyle = s.belly;
    ctx.lineWidth = 2.4;
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, hgt * 0.1 * sgn);
      ctx.quadraticCurveTo(len * 0.66, hgt * 0.34 * sgn, len * 0.6, hgt * 0.62 * sgn);
      ctx.stroke();
    }
  }
  if (s.lure) {
    ctx.strokeStyle = s.body;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(len * 0.34, -hgt * 0.34);
    ctx.quadraticCurveTo(len * 0.5, -hgt * 0.95, len * 0.68, -hgt * 0.72);
    ctx.stroke();
    const lamp = ctx.createRadialGradient(len * 0.68, -hgt * 0.72, 1, len * 0.68, -hgt * 0.72, 26);
    lamp.addColorStop(0, '#c8fff2'); lamp.addColorStop(1, '#7ffbe800');
    ctx.fillStyle = lamp;
    ctx.fillRect(len * 0.68 - 28, -hgt * 0.72 - 28, 56, 56);
    ctx.fillStyle = '#d8fff6';
    ctx.beginPath(); ctx.arc(len * 0.68, -hgt * 0.72, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// The pier, lanterns and the angler with a bending rod.
export function drawPierAndAngler(ctx, g) {
  const sky = skyAt(g.hour);
  // pier deck and posts
  ctx.fillStyle = '#4a3423';
  ctx.fillRect(0, WATER_Y - 14, PIER_X + 66, 13);
  ctx.fillStyle = '#5d422c';
  for (let x = 4; x < PIER_X + 60; x += 26) ctx.fillRect(x, WATER_Y - 14, 22, 4);
  ctx.fillStyle = '#3a281a';
  for (const x of [18, 84, 150, 202]) ctx.fillRect(x, WATER_Y - 2, 11, 118);
  // reflections of the posts
  ctx.fillStyle = 'rgba(30,20,12,0.35)';
  for (const x of [18, 84, 150, 202]) ctx.fillRect(x - 3, WATER_Y + 6, 17, 92);

  // lantern posts with warm halos (stronger at night)
  for (const lx of [44, 196]) {
    ctx.strokeStyle = '#2c1e12';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(lx, WATER_Y - 12); ctx.lineTo(lx, WATER_Y - 96); ctx.stroke();
    const flicker = 0.9 + 0.1 * Math.sin(g.time * 9 + lx);
    const halo = ctx.createRadialGradient(lx, WATER_Y - 104, 2, lx, WATER_Y - 104, 74 * flicker);
    halo.addColorStop(0, `rgba(255,190,100,${0.55 + sky.night * 0.35})`);
    halo.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(lx - 80, WATER_Y - 184, 160, 160);
    ctx.fillStyle = '#ffd9a0';
    rr(ctx, lx - 8, WATER_Y - 116, 16, 22, 4); ctx.fill();
    ctx.fillStyle = '#2c1e12';
    ctx.fillRect(lx - 11, WATER_Y - 120, 22, 5);
    // lantern light spilling on the water
    ctx.fillStyle = `rgba(255,180,90,${0.10 + sky.night * 0.16})`;
    ctx.beginPath();
    ctx.ellipse(lx + 8, WATER_Y + 26, 46, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // tackle crate and bucket of the day's catch beside the angler
  ctx.fillStyle = '#6e4f30';
  ctx.fillRect(52, WATER_Y - 40, 44, 26);
  ctx.strokeStyle = '#4a3423'; ctx.lineWidth = 2;
  ctx.strokeRect(52, WATER_Y - 40, 44, 26);
  ctx.beginPath(); ctx.moveTo(52, WATER_Y - 27); ctx.lineTo(96, WATER_Y - 27); ctx.stroke();
  ctx.fillStyle = '#7d8a94';
  ctx.beginPath();
  ctx.moveTo(104, WATER_Y - 38); ctx.lineTo(132, WATER_Y - 38);
  ctx.lineTo(128, WATER_Y - 14); ctx.lineTo(108, WATER_Y - 14);
  ctx.closePath(); ctx.fill();
  if (g.catchCount > 0) {
    ctx.strokeStyle = '#c9d6dd'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(118, WATER_Y - 38);
    ctx.quadraticCurveTo(128, WATER_Y - 56, 140, WATER_Y - 50);
    ctx.stroke();
  }

  // angler silhouette with hat, rod bending under load
  const ax = PIER_X, ay = WATER_Y - 14;
  const lean = g.rodBend * 0.14;
  ctx.strokeStyle = '#1d2733';
  ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax - 13, ay); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax + 15, ay); ctx.stroke();
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(ax, ay - 50);
  ctx.lineTo(ax + 6 + lean * 40, ay - 96);
  ctx.stroke();
  // head + wide hat
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath(); ctx.arc(ax + 9 + lean * 40, ay - 108, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c98f3d';
  ctx.beginPath(); ctx.ellipse(ax + 9 + lean * 40, ay - 114, 23, 6, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(ax + 9 + lean * 40, ay - 119, 12, 8, 0, Math.PI, 0); ctx.fill();
  // arms to the rod grip
  const gripX = ax + 34 + lean * 30, gripY = ay - 84;
  ctx.strokeStyle = '#24313f';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(ax + 6 + lean * 40, ay - 92); ctx.lineTo(gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 6 + lean * 40, ay - 88); ctx.lineTo(gripX - 12, gripY + 9); ctx.stroke();

  // rod: a quadratic whose tip is pulled toward the fish by rodBend
  const rodLen = 205;
  const baseAng = g.rodAngle;
  const tipX = gripX + Math.cos(baseAng) * rodLen - g.rodBend * 58;
  const tipY = gripY + Math.sin(baseAng) * rodLen + g.rodBend * 66;
  const midX = gripX + Math.cos(baseAng) * rodLen * 0.55;
  const midY = gripY + Math.sin(baseAng) * rodLen * 0.55 + g.rodBend * 18;
  ctx.strokeStyle = '#7a4a26';
  ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(gripX - 16, gripY + 11); ctx.quadraticCurveTo(midX, midY, tipX, tipY); ctx.stroke();
  ctx.strokeStyle = '#a8733f';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(midX, midY); ctx.quadraticCurveTo((midX + tipX) / 2, (midY + tipY) / 2 + g.rodBend * 8, tipX, tipY); ctx.stroke();
  g.rodTip = { x: tipX, y: tipY };
  // reel
  ctx.fillStyle = '#39434e';
  ctx.beginPath(); ctx.arc(gripX - 4, gripY + 13, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9d6dd'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(gripX - 4, gripY + 13, 5.5, g.time * (g.reeling ? 14 : 0), g.time * (g.reeling ? 14 : 0) + 4.4); ctx.stroke();
}

// Line from rod tip to bobber/fish, sagging when slack, singing when tight.
export function drawLine(ctx, g) {
  if (!g.lineTo) return;
  const tip = g.rodTip ?? { x: PIER_X + 200, y: WATER_Y - 220 };
  const sag = (1 - g.tension) * 46 + 6;
  const mx = (tip.x + g.lineTo.x) / 2;
  const my = Math.max(tip.y, g.lineTo.y) + sag;
  ctx.strokeStyle = g.tension > 0.82 ? 'rgba(255,120,90,0.95)' : 'rgba(240,248,255,0.85)';
  ctx.lineWidth = g.tension > 0.82 ? 2.2 : 1.5;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(mx, my, g.lineTo.x, g.lineTo.y);
  ctx.stroke();
}

export function drawBobber(ctx, x, y, dip) {
  ctx.save();
  ctx.translate(x, y + dip * 7);
  ctx.fillStyle = '#e84a3c';
  ctx.beginPath(); ctx.arc(0, 0, 8, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#f6f2e8';
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = '#8a2c20'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -19); ctx.stroke();
  ctx.fillStyle = '#ffd23c';
  ctx.beginPath(); ctx.arc(0, -20, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // ripple rings
  ctx.strokeStyle = 'rgba(220,245,250,0.4)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.ellipse(x, y + 5, 15 + i * 13 + dip * 9, 4 + i * 3.4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawSplashes(ctx, g) {
  for (const p of g.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const ring of g.rings) {
    ctx.strokeStyle = `rgba(225,248,252,${Math.max(0, ring.life) * 0.7})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(ring.x, ring.y, ring.r, ring.r * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// ---- HUD: title, counters, meters, ledger panel, cards ----

function chip(ctx, x, y, text, color = '#ffe9c4') {
  ctx.font = '600 19px Georgia, serif';
  const w = ctx.measureText(text).width + 30;
  ctx.fillStyle = 'rgba(8,22,32,0.72)';
  rr(ctx, x, y, w, 36, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,140,0.45)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 15, y + 19);
  return w;
}

export function drawHud(ctx, g) {
  // title plaque
  ctx.fillStyle = 'rgba(8,22,32,0.66)';
  rr(ctx, 18, 16, 348, 74, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,140,0.5)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '700 34px Georgia, serif';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('EMBERFIN COVE', 36, 52);
  ctx.fillStyle = '#a8ccd4';
  ctx.font = 'italic 16.5px Georgia, serif';
  ctx.fillText(`${SPOTS[g.spot].name} · ${clockLabel(g.hour)} · ${g.weather.name}`, 37, 76);

  // counters: the catch is counted, the day is worth coins
  let x = 18;
  x += chip(ctx, x, 102, `Caught today: ${g.catchCount}`) + 10;
  x += chip(ctx, x, 102, `🪙 ${g.coins} coins`) + 10;
  if (g.combo >= 2) chip(ctx, x, 102, `Combo ×${g.combo}`, '#ffb03c');

  drawLedger(ctx, g);
  if (g.phase === 'charge') drawCastMeter(ctx, g);
  if (g.phase === 'fight') drawTensionMeter(ctx, g);
  if (g.phase === 'bite') drawBiteMark(ctx, g);
  if (g.banner) drawBanner(ctx, g);
  if (g.panel === 'shop') drawShop(ctx, g);
  if (g.panel === 'collection') drawCollection(ctx, g);
  if (g.catchCard) drawCatchCard(ctx, g);
}

// The dockside ledger: today's log and what the day was worth.
function drawLedger(ctx, g) {
  const x = PANEL_X, y = 16, w = W - PANEL_X - 16, h = 402;
  ctx.fillStyle = 'rgba(10,26,38,0.82)';
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,140,0.55)'; ctx.lineWidth = 1.8; ctx.stroke();

  ctx.fillStyle = '#ffd9a0';
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText('Dockside ledger', x + 18, y + 34);
  ctx.fillStyle = '#8fb6bf';
  ctx.font = 'italic 14.5px Georgia, serif';
  ctx.fillText('what the day was worth', x + 18, y + 56);

  ctx.strokeStyle = 'rgba(255,205,140,0.3)';
  ctx.beginPath(); ctx.moveTo(x + 16, y + 68); ctx.lineTo(x + w - 16, y + 68); ctx.stroke();

  let ly = y + 94;
  if (g.log.length === 0) {
    ctx.fillStyle = '#9fc3c9';
    ctx.font = 'italic 16px Georgia, serif';
    ctx.fillText('No catches yet — cast out!', x + 18, ly);
    ly += 28;
  }
  for (const entry of g.log.slice(-7)) {
    const r = RARITY[entry.species.rarity];
    drawFish(ctx, entry.species, x + 46, ly - 6, 42, 1, 1.2);
    ctx.fillStyle = r.color;
    ctx.font = '600 16.5px Georgia, serif';
    ctx.fillText(entry.species.name, x + 74, ly);
    ctx.fillStyle = '#cfe3e8';
    ctx.font = '15px Georgia, serif';
    ctx.fillText(`${entry.kg.toFixed(1)} kg`, x + 74, ly + 19);
    ctx.fillStyle = '#ffd9a0';
    ctx.font = '700 16.5px Georgia, serif';
    const price = `+${entry.price} 🪙`;
    ctx.fillText(price, x + w - 16 - ctx.measureText(price).width, ly + 4);
    ly += 40;
  }

  const totalY = y + h - 58;
  ctx.strokeStyle = 'rgba(255,205,140,0.3)';
  ctx.beginPath(); ctx.moveTo(x + 16, totalY - 16); ctx.lineTo(x + w - 16, totalY - 16); ctx.stroke();
  ctx.fillStyle = '#a8ccd4';
  ctx.font = '16px Georgia, serif';
  ctx.fillText(`Day's catch value`, x + 18, totalY + 8);
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '700 23px Georgia, serif';
  const total = `${g.dayValue} 🪙`;
  ctx.fillText(total, x + w - 16 - ctx.measureText(total).width, totalY + 10);
  ctx.fillStyle = '#8fb6bf';
  ctx.font = 'italic 13.5px Georgia, serif';
  ctx.fillText(`B shop · C collection · spots 1/2/3`, x + 18, y + h - 14);
}

function drawCastMeter(ctx, g) {
  const x = 330, y = H - 64, w = 420, h = 24;
  ctx.fillStyle = 'rgba(8,22,32,0.78)';
  rr(ctx, x - 14, y - 38, w + 28, 76, 12); ctx.fill();
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '700 17px Georgia, serif';
  ctx.fillText('CAST POWER — release to throw!', x, y - 14);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#3fae7a'); grad.addColorStop(0.65, '#ffd23c'); grad.addColorStop(1, '#ff7a3c');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  rr(ctx, x, y, w, h, 9); ctx.fill();
  ctx.fillStyle = grad;
  rr(ctx, x, y, Math.max(12, w * g.charge), h, 9); ctx.fill();
  // depth readout: farther cast = deeper water = stranger fish
  ctx.fillStyle = '#cfe3e8';
  ctx.font = '15px Georgia, serif';
  const depthWord = g.charge < 0.35 ? 'shallows' : g.charge < 0.7 ? 'drop-off' : 'deep channel';
  ctx.fillText(`landing: ${depthWord}`, x + w - 150, y - 14);
}

function drawTensionMeter(ctx, g) {
  const x = 330, y = H - 86, w = 420, h = 24;
  ctx.fillStyle = 'rgba(8,22,32,0.82)';
  rr(ctx, x - 14, y - 66, w + 28, 104, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,150,90,0.6)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '700 18px Georgia, serif';
  const f = g.fight;
  ctx.fillText(`${f.species.name} on the line!  ${f.kg.toFixed(1)} kg`, x, y - 40);
  // fish stamina
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  rr(ctx, x, y - 30, w, 9, 5); ctx.fill();
  ctx.fillStyle = '#6fc3ff';
  rr(ctx, x, y - 30, Math.max(4, w * f.stamina), 9, 5); ctx.fill();
  // tension bar with safe / danger zones
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#3fae7a'); grad.addColorStop(0.55, '#a8d94e');
  grad.addColorStop(0.78, '#ffd23c'); grad.addColorStop(0.92, '#ff7a3c'); grad.addColorStop(1, '#e83c2c');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  rr(ctx, x, y, w, h, 9); ctx.fill();
  ctx.fillStyle = grad;
  rr(ctx, x, y, Math.max(10, w * Math.min(1, g.tension)), h, 9); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
  const snapX = x + w * Math.min(1, f.snapAt);
  ctx.beginPath(); ctx.moveTo(snapX, y - 4); ctx.lineTo(snapX, y + h + 4); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText('SNAP', snapX - 17, y + h + 19);
  ctx.fillStyle = g.tension > 0.8 ? '#ff9a7a' : '#cfe3e8';
  ctx.font = 'italic 15.5px Georgia, serif';
  ctx.fillText(g.tension > 0.8 ? 'ease off — the line is singing!' : 'hold to reel · let it run when it surges', x, y + h + 19);
}

function drawBiteMark(ctx, g) {
  const b = g.bobber;
  const pop = 1 + Math.sin(g.time * 16) * 0.12;
  ctx.save();
  ctx.translate(b.x, b.y - 74);
  ctx.scale(pop, pop);
  ctx.fillStyle = '#ffd23c';
  ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b97a1e'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#7a3c08';
  ctx.font = '900 38px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', 0, 14);
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText('BITE! Click to hook!', b.x - 88, b.y - 116);
}

function drawBanner(ctx, g) {
  ctx.save();
  ctx.globalAlpha = Math.min(1, g.banner.life);
  ctx.font = '700 30px Georgia, serif';
  const w = ctx.measureText(g.banner.text).width + 56;
  const x = (PANEL_X - w) / 2 + 10, y = 158;
  ctx.fillStyle = 'rgba(8,22,32,0.8)';
  rr(ctx, x, y, w, 54, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,140,0.65)'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = g.banner.color ?? '#ffd9a0';
  ctx.textAlign = 'center';
  ctx.fillText(g.banner.text, x + w / 2, y + 37);
  ctx.restore();
  ctx.textAlign = 'left';
}

function drawCatchCard(ctx, g) {
  const c = g.catchCard;
  const r = RARITY[c.species.rarity];
  const w = 430, h = 252, x = (PANEL_X - w) / 2 + 8, y = 196;
  const pop = Math.min(1, c.age * 5);
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(0.85 + 0.15 * pop, 0.85 + 0.15 * pop);
  ctx.translate(-w / 2, -h / 2);
  ctx.fillStyle = 'rgba(9,26,40,0.94)';
  rr(ctx, 0, 0, w, h, 18); ctx.fill();
  ctx.strokeStyle = r.color; ctx.lineWidth = 3; ctx.stroke();
  // rarity rays behind the fish
  ctx.save();
  rr(ctx, 0, 0, w, h, 18); ctx.clip();
  ctx.fillStyle = r.color + '22';
  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.translate(w / 2, 104);
    ctx.rotate((i / 12) * Math.PI * 2 + g.time * 0.25);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(300, -26); ctx.lineTo(300, 26); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  drawFish(ctx, c.species, w / 2, 100, 196, 1, g.time * 6);
  ctx.textAlign = 'center';
  ctx.fillStyle = r.color;
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText(`✦ ${r.name.toUpperCase()} CATCH ✦`, w / 2, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 33px Georgia, serif';
  ctx.fillText(c.species.name, w / 2, 196);
  ctx.fillStyle = '#cfe3e8';
  ctx.font = '19px Georgia, serif';
  ctx.fillText(`${c.kg.toFixed(2)} kg   ·   sold for ${c.price} 🪙${c.isRecord ? '   ·   ★ new record!' : ''}`, w / 2, 226);
  ctx.restore();
  ctx.textAlign = 'left';
}

function drawShop(ctx, g) {
  const w = 560, h = 470, x = (PANEL_X - w) / 2 + 8, y = 118;
  ctx.fillStyle = 'rgba(9,26,40,0.95)';
  rr(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,140,0.7)'; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '700 28px Georgia, serif';
  ctx.fillText('Dockside shop', x + 28, y + 46);
  ctx.font = '700 20px Georgia, serif';
  const purse = `${g.coins} 🪙`;
  ctx.fillText(purse, x + w - 28 - ctx.measureText(purse).width, y + 46);
  ctx.fillStyle = '#8fb6bf';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('gear changes the cast, the fight and the luck — click to buy, B to close', x + 28, y + 72);

  g.shopButtons = [];
  let ly = y + 98;
  for (const track of GEAR) {
    const ownedTier = track.tiers[g.owned[track.key]];
    const next = track.tiers[g.owned[track.key] + 1];
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    rr(ctx, x + 22, ly, w - 44, 92, 12); ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.font = '700 15px Georgia, serif';
    ctx.fillText(track.icon.toUpperCase(), x + 40, ly + 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 21px Georgia, serif';
    ctx.fillText(ownedTier.name, x + 40, ly + 60);
    ctx.fillStyle = '#a8ccd4';
    ctx.font = 'italic 15px Georgia, serif';
    ctx.fillText(ownedTier.note, x + 196, ly + 60);
    // tier pips
    for (let i = 0; i < track.tiers.length; i++) {
      ctx.fillStyle = i <= g.owned[track.key] ? '#ffd23c' : 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.arc(x + 46 + i * 20, ly + 78, 5.5, 0, Math.PI * 2); ctx.fill();
    }
    if (next) {
      const afford = g.coins >= next.cost;
      ctx.fillStyle = afford ? '#2e7d4f' : 'rgba(255,255,255,0.12)';
      rr(ctx, x + w - 196, ly + 20, 152, 52, 11); ctx.fill();
      ctx.strokeStyle = afford ? '#7fe0a8' : 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = afford ? '#eafff2' : '#8fa5ad';
      ctx.font = '700 16.5px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(next.name, x + w - 120, ly + 42);
      ctx.font = '700 15px Georgia, serif';
      ctx.fillText(`${next.cost} 🪙`, x + w - 120, ly + 62);
      ctx.textAlign = 'left';
      g.shopButtons.push({ key: track.key, x: x + w - 196, y: ly + 20, w: 152, h: 52 });
    } else {
      ctx.fillStyle = '#ffd23c';
      ctx.font = '700 17px Georgia, serif';
      ctx.fillText('★ BEST', x + w - 120, ly + 52);
    }
    ly += 106;
  }
  // spot unlocks
  ctx.fillStyle = '#a8ccd4';
  ctx.font = 'italic 15.5px Georgia, serif';
  const locked = SPOTS.filter((s) => !g.unlocked.includes(s.id));
  ctx.fillText(locked.length
    ? locked.map((s) => `${s.name} unlocks at ${s.unlock} 🪙 earned`).join('   ·   ')
    : 'All three spots open — press 1 / 2 / 3 to travel.', x + 28, y + h - 22);
}

function drawCollection(ctx, g) {
  const w = 640, h = 470, x = (PANEL_X - w) / 2 + 8, y = 118;
  ctx.fillStyle = 'rgba(9,26,40,0.95)';
  rr(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,140,0.7)'; ctx.lineWidth = 2.2; ctx.stroke();
  const found = Object.keys(g.collection).length;
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '700 28px Georgia, serif';
  ctx.fillText(`Collection  ${found} / 12 species`, x + 28, y + 46);
  ctx.fillStyle = '#8fb6bf';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('every species keeps its heaviest catch — C to close', x + 28, y + 72);

  const cols = 3, cellW = (w - 56) / cols, cellH = 86;
  g.allSpecies.forEach((s, i) => {
    const cx = x + 28 + (i % cols) * cellW;
    const cy = y + 90 + Math.floor(i / cols) * cellH;
    const rec = g.collection[s.id];
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    rr(ctx, cx + 4, cy, cellW - 8, cellH - 10, 11); ctx.fill();
    if (rec) {
      drawFish(ctx, s, cx + cellW / 2, cy + 30, 96, 1, 1.4);
      ctx.fillStyle = RARITY[s.rarity].color;
      ctx.font = '600 14.5px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.name, cx + cellW / 2, cy + 58);
      ctx.fillStyle = '#a8ccd4';
      ctx.font = '13px Georgia, serif';
      ctx.fillText(`best ${rec.kg.toFixed(1)} kg · ×${rec.count}`, cx + cellW / 2, cy + 74);
    } else {
      ctx.globalAlpha = 0.32;
      drawFish(ctx, { ...s, body: '#5a6a74', belly: '#5a6a74', fin: '#46525c', glow: null, patches: null }, cx + cellW / 2, cy + 30, 96, 1, 1.4);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#7d99a3';
      ctx.font = 'italic 14.5px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('??? not yet caught', cx + cellW / 2, cy + 62);
    }
    ctx.textAlign = 'left';
  });
}
