// audio.js — every sound in the game is synthesized with WebAudio.
// No audio files ship with the game: a cannon is a burst of filtered
// noise under a low thump, a coin is two bright sines, the sea is a
// slow filtered swell. Sounds only start after the player's first
// key or click, as browsers require.
let ctx = null;
let muted = false;
let seaNodes = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    startSeaSwell();
  } catch {
    ctx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function startSeaSwell() {
  if (!ctx || seaNodes) return;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320;
  const gain = ctx.createGain();
  gain.gain.value = 0.035;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain);
  lfoGain.connect(gain.gain);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start();
  lfo.start();
  seaNodes = { src, lfo };
}

function noiseBurst(duration, filterFreq, volume) {
  if (!ctx || muted) return;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start();
}

function tone(freq, duration, type, volume, when = 0) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.value = freq;
  const gain = ctx.createGain();
  const t0 = ctx.currentTime + when;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

export function playCannon() {
  noiseBurst(0.5, 900, 0.5);
  tone(68, 0.45, 'sine', 0.55);
  tone(52, 0.6, 'triangle', 0.3, 0.02);
}

export function playSplash() {
  noiseBurst(0.35, 1400, 0.22);
}

export function playHit() {
  noiseBurst(0.22, 500, 0.4);
  tone(120, 0.18, 'square', 0.12);
}

export function playCoin() {
  tone(1320, 0.12, 'sine', 0.2);
  tone(1760, 0.22, 'sine', 0.2, 0.09);
}

export function playCreak() {
  tone(95, 0.5, 'sawtooth', 0.05);
  tone(140, 0.4, 'sawtooth', 0.04, 0.12);
}

export function playHorn() {
  tone(220, 0.5, 'triangle', 0.2);
  tone(277, 0.5, 'triangle', 0.2, 0.05);
  tone(330, 0.8, 'triangle', 0.22, 0.1);
}

export function playFanfare() {
  const notes = [523, 659, 784, 1047];
  notes.forEach((n, i) => tone(n, 0.5, 'triangle', 0.22, i * 0.14));
  tone(1319, 0.9, 'sine', 0.2, 0.6);
}
