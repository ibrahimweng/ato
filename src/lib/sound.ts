// Small synthesized sounds and vibrations for the key moments.
// No audio files: everything is made with the Web Audio API, so it loads instantly.

type Listener = () => void;

const KEY = 'ato-muted';
let muted = (() => {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
})();
const listeners = new Set<Listener>();

export const isMuted = () => muted;
export const setMuted = (m: boolean) => {
  muted = m;
  try { localStorage.setItem(KEY, m ? '1' : '0'); } catch { /* private mode */ }
  listeners.forEach((l) => l());
};
export const subscribeMuted = (l: Listener) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};

let ctx: AudioContext | null = null;
let master: GainNode | null = null;

function audio(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Browsers only allow sound after a tap, so wake the audio on the first one. */
export function unlockAudio() {
  const once = () => { audio(); window.removeEventListener('pointerdown', once); window.removeEventListener('keydown', once); };
  window.addEventListener('pointerdown', once);
  window.addEventListener('keydown', once);
}

function tone(freq: number, start: number, dur: number, opts: { type?: OscillatorType; gain?: number; to?: number } = {}) {
  const a = audio();
  if (!a || !master) return;
  const t = a.currentTime + start;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = opts.type ?? 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t + dur * 0.8);
  const peak = opts.gain ?? 0.25;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** A very short filtered noise burst: feels like a physical click. */
function click(start = 0, gain = 0.22, hp = 2400) {
  const a = audio();
  if (!a || !master) return;
  const t = a.currentTime + start;
  const len = Math.floor(a.sampleRate * 0.012);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = hp;
  const g = a.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

function buzz(pattern: number | number[]) {
  if (muted) return;
  try { navigator.vibrate?.(pattern); } catch { /* not supported */ }
}

export const sfx = {
  /** Gentle tactile tap for buttons and toggles. */
  tap() { click(0, 0.16, 3000); buzz(6); },
  /** Rising ticks while you hold the bid button. */
  holdTick(progress: number) { click(0, 0.08 + progress * 0.1, 1800 + progress * 2200); buzz(4); },
  /** Your bid went in: a pop and a bright two-note rise. */
  bid() {
    click(0, 0.25, 1500);
    tone(660, 0.01, 0.12, { to: 990, gain: 0.22 });
    tone(1320, 0.1, 0.22, { type: 'triangle', gain: 0.14 });
    buzz([14, 30, 10]);
  },
  /** Someone outbid you: a soft click, then two falling notes. */
  outbid() {
    click(0, 0.2, 2600);
    tone(740, 0.06, 0.16, { type: 'triangle', gain: 0.2 });
    tone(554, 0.22, 0.24, { type: 'triangle', gain: 0.2 });
    buzz([30, 50, 30]);
  },
  /** Ato bid for you: quiet and reassuring. */
  auto() {
    click(0, 0.14, 2600);
    tone(523, 0.04, 0.12, { gain: 0.14 });
    tone(784, 0.14, 0.18, { gain: 0.14 });
    buzz(12);
  },
  /** A notification arriving. */
  notify() { click(0, 0.18, 2800); click(0.07, 0.12, 3400); buzz(8); },
  /** You won: a bright arpeggio with a sparkle on top. */
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.34, { type: 'triangle', gain: 0.2 }));
    tone(1568, 0.38, 0.6, { gain: 0.1 });
    [0.42, 0.5, 0.58, 0.66].forEach((s) => click(s, 0.08, 6000));
    buzz([20, 40, 20, 40, 80]);
  },
  /** The auction ended without you. */
  lost() {
    tone(587, 0, 0.2, { type: 'triangle', gain: 0.16 });
    tone(440, 0.18, 0.36, { type: 'triangle', gain: 0.16 });
    buzz(20);
  },
};
