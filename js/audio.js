import { store } from './storage.js';

let ctx = null;
let masterGain = null;
let musicGain = null;
let musicTimer = null;
let musicStep = 0;

const SCALES = {
  default: { wave: 'sine', click: 660, good: 880, bad: 180, win: [523, 659, 784, 1046], lose: [392, 330, 262] },
  retro: { wave: 'square', click: 440, good: 660, bad: 130, win: [440, 523, 659, 880], lose: [330, 262, 196] },
  soft: { wave: 'triangle', click: 520, good: 700, bad: 200, win: [494, 587, 740], lose: [349, 294] },
};

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return ctx; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = ctx.createGain();
    masterGain.gain.value = getVolume();
    masterGain.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.35;
    musicGain.connect(masterGain);
  } catch (e) { ctx = null; }
  return ctx;
}

function getVolume() { return store.get('set_volume', 0.6); }
function sfxOn() { return store.get('set_sfx', true); }
function musicOn() { return store.get('set_music', false); }
function scheme() { return SCALES[store.get('set_scheme', 'default')] || SCALES.default; }

export function setVolume(v) { store.set('set_volume', v); if (masterGain) masterGain.gain.value = v; }

function tone(freq, dur = 0.12, type = null, gainVal = 0.5, when = 0, dest = null) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type || scheme().wave;
  osc.frequency.value = freq;
  const t0 = ctx.currentTime + when;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(gainVal, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(dest || masterGain);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
  return osc;
}

export const sfx = {
  click() { if (ctx && sfxOn()) tone(scheme().click, 0.07, null, 0.3); },
  good() { if (ctx && sfxOn()) { tone(scheme().good, 0.1, null, 0.4); tone(scheme().good * 1.5, 0.12, null, 0.3, 0.08); } },
  bad() { if (ctx && sfxOn()) tone(scheme().bad, 0.22, 'sawtooth', 0.35); },
  beep(freq) { if (ctx && sfxOn()) tone(freq, 0.28, null, 0.45); },
  win() { if (ctx && sfxOn()) scheme().win.forEach((f, i) => tone(f, 0.16, null, 0.45, i * 0.12)); },
  lose() { if (ctx && sfxOn()) scheme().lose.forEach((f, i) => tone(f, 0.22, 'sawtooth', 0.3, i * 0.15)); },
  levelup() { if (ctx && sfxOn()) [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.14, null, 0.4, i * 0.09)); },
  bounce() { if (ctx && sfxOn()) tone(320, 0.05, 'square', 0.25); },
  brick() { if (ctx && sfxOn()) tone(520 + Math.random() * 200, 0.05, 'square', 0.25); },
  point() { if (ctx && sfxOn()) tone(760, 0.08, null, 0.35); },
};

const MUSIC_PATTERNS = {
  'neon-dark': { notes: [262, 330, 392, 330, 349, 440, 392, 330, 262, 392, 440, 523], wave: 'triangle', bpm: 320 },
  'cyberpunk': { notes: [220, 262, 330, 262, 294, 349, 330, 262, 220, 330, 349, 440], wave: 'sawtooth', bpm: 280 },
  'arcade-classic': { notes: [330, 392, 494, 392, 440, 523, 494, 392, 330, 494, 523, 659], wave: 'square', bpm: 250 },
  'white-clean': { notes: [294, 370, 440, 370, 349, 440, 494, 440, 294, 440, 494, 587], wave: 'sine', bpm: 400 },
};

function musicForTheme() {
  const th = document.documentElement.dataset.theme || 'neon-dark';
  return MUSIC_PATTERNS[th] || MUSIC_PATTERNS['neon-dark'];
}

export function startMusic() {
  ensureAudio();
  if (!ctx || musicTimer || !musicOn()) return;
  const pat = musicForTheme();
  musicTimer = setInterval(() => {
    const f = pat.notes[musicStep % pat.notes.length];
    tone(f, 0.4, pat.wave, 0.5, 0, musicGain);
    if (musicStep % 4 === 0) tone(f / 2, 0.5, 'sine', 0.4, 0, musicGain);
    musicStep++;
  }, pat.bpm);
}
export function stopMusic() { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } }
export function refreshMusic() { if (musicOn()) startMusic(); else stopMusic(); }
