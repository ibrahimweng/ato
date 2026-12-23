// Quiet tactile feedback. Every sound is a short, soft click, like a good
// mouse button: you notice it when you look for it, never otherwise.
// Made with the Web Audio API, so there are no files to load.

let ctx: AudioContext | null = null;
let out: GainNode | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    out = ctx.createGain();
    out.gain.value = 0.32;
    // A gentle low-pass takes the sharp edge off every click.
    const soft = ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 5200;
    out.connect(soft).connect(ctx.destination);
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

/** A very short, band-limited noise tick with a hint of body underneath. */
function tick(at = 0, level = 0.12, pitch = 1) {
  const a = audio();
  if (!a || !out) return;
  const t = a.currentTime + at;
  const len = Math.floor(a.sampleRate * 0.006);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
  const src = a.createBufferSource();
  src.buffer = buf;
  const band = a.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 2600 * pitch;
  band.Q.value = 0.9;
  const g = a.createGain();
  g.gain.value = level;
  src.connect(band).connect(g).connect(out);
  src.start(t);

  // The "body": a tiny low thump, like the plastic of a button.
  const o = a.createOscillator();
  const og = a.createGain();
  o.frequency.setValueAtTime(190 * pitch, t);
  o.frequency.exponentialRampToValueAtTime(120 * pitch, t + 0.03);
  og.gain.setValueAtTime(0.0001, t);
  og.gain.exponentialRampToValueAtTime(level * 0.55, t + 0.002);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
  o.connect(og).connect(out);
  o.start(t);
  o.stop(t + 0.05);
}

function buzz(ms: number | number[]) {
  try { navigator.vibrate?.(ms); } catch { /* not supported */ }
}

export const sfx = {
  /** Buttons, tabs and toggles. */
  tap() { tick(0, 0.07, 1.1); },
  /** While you hold the bid button: faint ticks that rise a little. */
  holdTick(progress: number) { tick(0, 0.035 + progress * 0.03, 0.9 + progress * 0.5); },
  /** Your bid went in: one firm, soft click. */
  bid() { tick(0, 0.16, 0.85); buzz(8); },
  /** Someone countered: two quiet taps. */
  outbid() { tick(0, 0.11, 1); tick(0.09, 0.09, 0.9); buzz([10, 40, 10]); },
  /** Ato bid for you: a single light tap. */
  auto() { tick(0, 0.08, 1.15); buzz(6); },
  /** A notice arriving. */
  notify() { tick(0, 0.07, 1.2); },
  /** You won: three soft taps that rise. */
  win() { tick(0, 0.1, 0.9); tick(0.11, 0.11, 1.05); tick(0.22, 0.13, 1.25); buzz([12, 50, 12, 50, 24]); },
  /** The auction ended without you. */
  lost() { tick(0, 0.08, 0.8); },
  /** Capture mode: the shutter. */
  shutter() { tick(0, 0.05, 1.4); },
};
