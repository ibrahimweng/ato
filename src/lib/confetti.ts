import confetti from 'canvas-confetti';

const COLORS = ['#FF5A1F', '#7A5CFF', '#FFD43B', '#3DDC84', '#FF4D8D'];
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A small burst from an element, for a successful bid. */
export function popFrom(el: Element | null) {
  if (!el || calm()) return;
  const r = el.getBoundingClientRect();
  confetti({
    particleCount: 40, spread: 70, startVelocity: 32, gravity: 1.1, scalar: 0.9, ticks: 120,
    origin: { x: (r.left + r.width / 2) / window.innerWidth, y: (r.top + r.height / 2) / window.innerHeight },
    colors: COLORS, disableForReducedMotion: true, zIndex: 80,
  });
}

/** The big one, for winning. */
export function celebrate() {
  if (calm()) return;
  const fire = (x: number, angle: number) =>
    confetti({ particleCount: 90, angle, spread: 75, startVelocity: 55, origin: { x, y: 0.75 }, colors: COLORS, zIndex: 80, disableForReducedMotion: true });
  fire(0.1, 60);
  fire(0.9, 120);
  setTimeout(() => confetti({ particleCount: 120, spread: 120, startVelocity: 40, origin: { x: 0.5, y: 0.35 }, colors: COLORS, zIndex: 80, shapes: ['circle', 'square'], disableForReducedMotion: true }), 350);
}
