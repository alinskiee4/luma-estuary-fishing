// audio.js — every sound is synthesised in the browser: water, cast, bite,
// reel clicks and a small catch chime. No audio files, no network.

let ctx = null;
let master = null;
let enabled = true;
let ambienceNodes = null;

export function setSoundEnabled(on) {
  enabled = on;
  if (master) master.gain.value = on ? 0.9 : 0;
  return enabled;
}
export function soundEnabled() { return enabled; }

function ensureContext() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = enabled ? 0.9 : 0;
  master.connect(ctx.destination);
  return ctx;
}

// Gentle looping water: filtered noise breathing in slow swells.
export function startAmbience() {
  if (!ensureContext() || ambienceNodes) return;
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass"; filter.frequency.value = 520;
  const gain = ctx.createGain(); gain.gain.value = 0.055;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(); lfo.start();
  ambienceNodes = { src, lfo };
}

function tone(freq, { type = "sine", dur = 0.18, gain = 0.16, slideTo = null, delay = 0 } = {}) {
  if (!ensureContext()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ dur = 0.25, gain = 0.2, freq = 900, q = 0.8, delay = 0 } = {}) {
  if (!ensureContext()) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass"; filter.frequency.value = freq; filter.Q.value = q;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(t0);
}

export const sfx = {
  cast() { noiseBurst({ dur: 0.4, gain: 0.1, freq: 1600, q: 0.5 }); },
  splash(big = false) {
    noiseBurst({ dur: big ? 0.55 : 0.3, gain: big ? 0.3 : 0.16, freq: big ? 620 : 840 });
    tone(big ? 180 : 240, { type: "sine", dur: 0.22, gain: 0.08, slideTo: 90 });
  },
  nibble() { tone(660, { type: "triangle", dur: 0.07, gain: 0.06 }); },
  bite() {
    tone(880, { type: "triangle", dur: 0.12, gain: 0.18 });
    tone(1174, { type: "triangle", dur: 0.16, gain: 0.18, delay: 0.09 });
    noiseBurst({ dur: 0.3, gain: 0.2, freq: 700 });
  },
  reelClick() { noiseBurst({ dur: 0.03, gain: 0.05, freq: 2400, q: 2 }); },
  strain() { tone(140, { type: "sawtooth", dur: 0.14, gain: 0.045, slideTo: 190 }); },
  snap() {
    noiseBurst({ dur: 0.12, gain: 0.25, freq: 3000, q: 1 });
    tone(520, { type: "triangle", dur: 0.3, gain: 0.12, slideTo: 130 });
  },
  catchJingle(rare = false) {
    const notes = rare ? [523, 659, 784, 1046, 1318] : [523, 659, 784];
    notes.forEach((n, i) => tone(n, { type: "triangle", dur: 0.34, gain: 0.15, delay: i * 0.11 }));
    noiseBurst({ dur: 0.5, gain: 0.18, freq: 560, delay: 0.02 });
  },
  perfect() {
    [880, 1174, 1568].forEach((n, i) =>
      tone(n, { type: "triangle", dur: 0.3, gain: 0.16, delay: i * 0.07 }));
  },
  coin() {
    tone(988, { type: "square", dur: 0.07, gain: 0.05 });
    tone(1318, { type: "square", dur: 0.16, gain: 0.05, delay: 0.06 });
  },
  denied() { tone(196, { type: "triangle", dur: 0.2, gain: 0.1, slideTo: 147 }); },
};
