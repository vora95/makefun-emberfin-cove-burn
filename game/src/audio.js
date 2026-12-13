// Tiny WebAudio synth: splashes, reel clicks, the bite bell and a soft
// plucked-string bed. No audio files, everything is oscillators and noise.

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch { ctx = null; }
}

function tone(freq, dur, { type = 'sine', gain = 0.2, slide = 0, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, { gain = 0.25, low = 400, high = 2400, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass';
  filter.frequency.setValueAtTime(high, t0);
  filter.frequency.exponentialRampToValueAtTime(low, t0 + dur);
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  cast() { noiseBurst(0.35, { gain: 0.12, low: 900, high: 3200 }); },
  splash(big = 1) { noiseBurst(0.3 * big, { gain: 0.22 * big, low: 300, high: 1800 }); },
  nibble() { tone(880, 0.08, { gain: 0.06 }); },
  bite() { tone(1320, 0.16, { type: 'triangle', gain: 0.22 }); tone(1760, 0.2, { type: 'triangle', gain: 0.18, delay: 0.09 }); },
  hook() { noiseBurst(0.18, { gain: 0.3, low: 500, high: 2600 }); tone(220, 0.25, { type: 'sawtooth', gain: 0.08, slide: 160 }); },
  reelClick() { tone(2400 + Math.random() * 600, 0.03, { type: 'square', gain: 0.03 }); },
  strain() { tone(90, 0.3, { type: 'sawtooth', gain: 0.05, slide: 40 }); },
  snap() { noiseBurst(0.12, { gain: 0.35, low: 1200, high: 5000 }); tone(1400, 0.3, { gain: 0.12, slide: -1100 }); },
  catchFanfare(rarity) {
    const base = [523, 587, 659, 784, 1047];
    const notes = rarity >= 3 ? base : base.slice(0, 3);
    notes.forEach((f, i) => tone(f, 0.35, { type: 'triangle', gain: 0.16, delay: i * 0.11 }));
    if (rarity >= 4) tone(1568, 0.7, { type: 'triangle', gain: 0.18, delay: 0.55 });
  },
  coin() { tone(1568, 0.1, { type: 'square', gain: 0.05 }); tone(2093, 0.22, { type: 'square', gain: 0.05, delay: 0.07 }); },
  buy() { tone(784, 0.12, { type: 'triangle', gain: 0.14 }); tone(1175, 0.25, { type: 'triangle', gain: 0.14, delay: 0.1 }); },
  pluck(step) {
    const scale = [262, 294, 330, 392, 440, 523, 587];
    tone(scale[step % scale.length], 0.9, { type: 'triangle', gain: 0.045 });
  },
};
