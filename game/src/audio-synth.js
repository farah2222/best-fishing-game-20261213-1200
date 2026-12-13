// audio-synth.js — all sound is synthesized with WebAudio: water, birds,
// cast whoosh, bobber plop, nibble ticks, the bite chime, reel clicks,
// splashes, line snap and the catch fanfare. No audio files, no network.

let ctx = null;
let master = null;
let muted = false;
let ambientOn = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startAmbient();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, filterFreq, delay = 0, sweepTo = null) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.Q.value = 0.9;
  filter.frequency.setValueAtTime(filterFreq, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

// Gentle looping water: filtered noise breathing on a slow LFO, plus
// occasional synthesized bird chirps scheduled from the game loop.
function startAmbient() {
  if (!ctx || ambientOn) return;
  ambientOn = true;
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { last = last * 0.97 + (Math.random() * 2 - 1) * 0.05; data[i] = last; }
  const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 520;
  const gain = ctx.createGain(); gain.gain.value = 0.16;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.06;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start(); lfo.start();
}

export function birdChirp() {
  const base = 2200 + Math.random() * 900;
  tone(base, 0.09, 'sine', 0.05, base * 1.35);
  tone(base * 1.12, 0.12, 'sine', 0.045, base * 0.82, 0.13);
}

export const sfx = {
  cast() { noiseBurst(0.38, 0.22, 900, 0, 2600); },
  plop() { tone(420, 0.16, 'sine', 0.22, 120); noiseBurst(0.12, 0.1, 700); },
  nibble() { tone(1150, 0.05, 'triangle', 0.08); },
  bite() { tone(880, 0.14, 'triangle', 0.26); tone(1318, 0.22, 'triangle', 0.26, null, 0.1); },
  strike() { noiseBurst(0.2, 0.2, 1400, 0, 3200); tone(660, 0.12, 'triangle', 0.16, 990); },
  reelClick() { tone(1900, 0.03, 'square', 0.035); },
  splash(big = false) { noiseBurst(big ? 0.5 : 0.28, big ? 0.3 : 0.16, 900, 0, 350); },
  snap() { tone(1500, 0.1, 'sawtooth', 0.18, 180); noiseBurst(0.16, 0.2, 2400); },
  escape() { tone(520, 0.3, 'sine', 0.16, 210); },
  coin() { tone(1568, 0.09, 'triangle', 0.16); tone(2093, 0.18, 'triangle', 0.16, null, 0.07); },
  buy() { tone(1046, 0.1, 'triangle', 0.18); tone(1568, 0.16, 'triangle', 0.18, null, 0.09); },
  denied() { tone(196, 0.18, 'square', 0.08, 147); },
  quest() { [784, 988, 1175].forEach((f, i) => tone(f, 0.18, 'triangle', 0.18, null, i * 0.1)); },
  fanfare(rarity = 1) {
    const notes = [523, 659, 784, 1046, 1318];
    notes.slice(0, 3 + Math.min(2, rarity)).forEach((f, i) => tone(f, 0.3, 'triangle', 0.2, null, i * 0.11));
    noiseBurst(0.45, 0.14, 800, 0, 300);
  },
  dayEnd() { [659, 587, 523, 392].forEach((f, i) => tone(f, 0.42, 'sine', 0.18, null, i * 0.24)); },
};
