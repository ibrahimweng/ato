// The hero: one curved, looping ring. The 3D car first, then the capturer's photos,
// then the video when there is one. The card in the middle is flat and sharp; the ones
// beside it turn toward you, soften and fade, so you can tell there is more to see.

import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useMotionValueEvent, useTransform, type MotionValue } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { LOT, PHOTOS, SPIN, photoById, photoSrc, spinSrc, type PhotoId } from '../data/lot';
import { sfx } from '../lib/sound';
import { spring } from './Bits';
import { PhotoPins, type PinApi } from './Pins';

const Splat = lazy(() => import('./Splat'));

export type Slide = { kind: '3d' } | { kind: 'photo'; id: PhotoId } | { kind: 'video' };
export const SLIDES: Slide[] = [
  { kind: '3d' },
  ...PHOTOS.map((p) => ({ kind: 'photo' as const, id: p.id })),
  ...(LOT.video ? [{ kind: 'video' as const }] : []),
];
export const slideFor = (photo?: PhotoId) => (photo ? SLIDES.findIndex((s) => s.kind === 'photo' && s.id === photo) : 0);

const N = SLIDES.length;
const mod = (i: number) => ((i % N) + N) % N;
/** How far card i is from the middle, the short way round. */
const offset = (i: number, p: number) => {
  let d = (i - p) % N;
  if (d > N / 2) d -= N;
  if (d < -N / 2) d += N;
  return d;
};
// The poster for the 3D card while the model loads: the frame nearest the model's opening angle.
const POSTER = SPIN.reduce((best, f, i) => (Math.abs(f.az - 140) < Math.abs(SPIN[best].az - 140) ? i : best), 0);
const glideTo = { type: 'spring' as const, stiffness: 150, damping: 24, mass: 1 };

type Geom = { cw: number; ch: number; step: number; deg: number; R: number; persp: number };
function geom(w: number): Geom {
  const phone = w < 640;
  const cw = phone ? Math.round(w * 0.8) : Math.round(Math.min(700, Math.max(420, w * 0.47)));
  return {
    cw,
    ch: Math.round(cw / 1.5),
    step: Math.round(cw * (phone ? 0.95 : 0.98)),
    deg: phone ? 26 : 22,
    R: phone ? 240 : 520,
    persp: phone ? 760 : 1400,
  };
}

function Card({ i, pos, g, center, onGo, onTapCenter, children }: { i: number; pos: MotionValue<number>; g: Geom; center: boolean; onGo: (i: number) => void; onTapCenter: () => void; children: React.ReactNode }) {
  const transform = useTransform(pos, (p) => {
    const d = offset(i, p);
    const a = Math.min(Math.abs(d), 3);
    const deg = Math.max(-66, Math.min(66, d * g.deg));
    const z = g.R * (1 - Math.cos((a * g.deg * Math.PI) / 180));
    return `perspective(${g.persp}px) translate3d(${(d * g.step).toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${(-deg).toFixed(2)}deg)`;
  });
  // The middle card is sharp. Its neighbours soften and fade, so they hint without competing.
  const opacity = useTransform(pos, (p) => {
    const a = Math.abs(offset(i, p));
    if (a <= 0.35) return 1;
    if (a <= 1) return 1 - ((a - 0.35) / 0.65) * 0.42;
    return Math.max(0, 0.58 * (1 - (a - 1) / 0.8));
  });
  const filter = useTransform(pos, (p) => {
    const a = Math.abs(offset(i, p));
    return a > 0.4 ? `blur(${Math.min(5, (a - 0.4) * 3.2).toFixed(2)}px) saturate(${Math.max(0.6, 1 - (a - 0.4) * 0.6).toFixed(2)})` : 'none';
  });
  const zIndex = useTransform(pos, (p) => 40 - Math.round(Math.abs(offset(i, p)) * 10));
  return (
    <motion.div
      className={`ring-card ${center ? 'is-center' : 'is-side'}`}
      style={{ width: g.cw, height: g.ch, marginLeft: -g.cw / 2, transform, opacity, filter, zIndex }}
      onClick={() => { if (center) onTapCenter(); else onGo(i); }}
      aria-hidden={!center}
    >
      {children}
    </motion.div>
  );
}

function ThreeD({ live, showPins, api, onWheelPass }: { live: boolean; showPins: boolean; api: PinApi; onWheelPass: (e: WheelEvent) => void }) {
  const [mount, setMount] = useState(false);
  const [ready, setReady] = useState(false);
  // Let the page paint first, then fetch the model.
  useEffect(() => { const t = window.setTimeout(() => setMount(true), 450); return () => window.clearTimeout(t); }, []);
  const onReady = useCallback(() => setReady(true), []);
  return (
    <div className="card-3d">
      <img className={`card-poster ${ready ? 'gone' : ''}`} src={spinSrc(POSTER)} alt="The 3D model of the car" draggable={false} />
      {mount && (
        <Suspense fallback={<div className="card-chip"><span className="glass-note"><span className="mini-ring" /> Building 3D</span></div>}>
          <Splat live={live} showPins={showPins} api={api} onWheelPass={onWheelPass} onReady={onReady} />
        </Suspense>
      )}
      <span className="card-tag">360° · 3D</span>
    </div>
  );
}

function PhotoCard({ id, center, showPins, api }: { id: PhotoId; center: boolean; showPins: boolean; api: PinApi }) {
  const p = photoById(id);
  return (
    <div className="card-photo">
      <img src={photoSrc(id)} alt={p.label} draggable={false} loading="eager" />
      {center && showPins && <PhotoPins pins={p.pins} api={api} />}
      <div className="card-chip"><span className="glass-note dark">{p.label} <em>· stand-in photo</em></span></div>
    </div>
  );
}

type Props = {
  index: number;
  onIndex: (i: number) => void;
  api: PinApi;
  showPins: boolean;
  onTogglePins: () => void;
  /** False once the hero has scrolled away: pins and cards hide. */
  visible: boolean;
};

export function Ring({ index, onIndex, api, showPins, onTogglePins, visible }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(1200);
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const fit = () => setW(el.clientWidth);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const g = useMemo(() => geom(w), [w]);

  const pos = useMotionValue(index);
  const [focus, setFocus] = useState(index);
  useMotionValueEvent(pos, 'change', (p) => {
    const f = mod(Math.round(p));
    setFocus((v) => (v === f ? v : f));
  });

  const goTo = useCallback((i: number) => {
    const p = pos.get();
    animate(pos, p + offset(i, p), glideTo);
  }, [pos]);
  // You moved the ring: close any open pin card.
  const userGo = useCallback((i: number) => { sfx.tap(); api.onPin(null); goTo(i); }, [api, goTo]);

  const last = useRef(index);
  useEffect(() => { if (focus !== last.current) { last.current = focus; onIndex(focus); } }, [focus, onIndex]);
  useEffect(() => {
    if (index !== last.current) { last.current = index; goTo(index); }
  }, [index, goTo]);

  // ---- dragging ----
  const drag = useRef<{ x: number; y: number; p: number; axis: 'x' | 'y' | null; id: number; lx: number; lt: number; v: number } | null>(null);
  const dragged = useRef(false);
  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('[data-orbit="on"], .pin-wrap, button')) return;
    pos.stop();
    drag.current = { x: e.clientX, y: e.clientY, p: pos.get(), axis: null, id: e.pointerId, lx: e.clientX, lt: performance.now(), v: 0 };
    dragged.current = false;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.axis) {
      if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) { d.axis = 'x'; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); api.onPin(null); }
      else if (Math.abs(dy) > 6) { drag.current = null; return; }
      else return;
    }
    dragged.current = true;
    const now = performance.now();
    const dt = Math.max(1, now - d.lt);
    d.v = 0.8 * ((e.clientX - d.lx) / dt) + 0.2 * d.v;
    d.lx = e.clientX;
    d.lt = now;
    pos.set(d.p - dx / g.step);
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.axis !== 'x' || e.pointerId !== d.id) return;
    const cardsPerMs = -d.v / g.step;
    const raw = pos.get() + cardsPerMs * 220;
    const target = Math.max(d.p - 2, Math.min(d.p + 2, Math.round(raw)));
    animate(pos, target, { ...glideTo, velocity: cardsPerMs * 1000 });
    if (mod(target) !== focus) sfx.tap();
  };

  // ---- sideways scrolling on a trackpad ----
  const wheelEnd = useRef<number | undefined>(undefined);
  const onWheel = useCallback((e: WheelEvent) => {
    if (Math.abs(e.deltaX) < 2 || Math.abs(e.deltaX) < Math.abs(e.deltaY)) return;
    e.preventDefault();
    pos.stop();
    pos.set(pos.get() + e.deltaX / g.step);
    window.clearTimeout(wheelEnd.current);
    wheelEnd.current = window.setTimeout(() => { animate(pos, Math.round(pos.get()), glideTo); }, 120);
  }, [pos, g.step]);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [onWheel]);

  const kind = SLIDES[focus].kind;
  const groups = [
    { key: '3d', label: '360°', to: 0 },
    { key: 'photo', label: `Photos ${PHOTOS.length}`, to: 1 },
    ...(LOT.video ? [{ key: 'video', label: 'Video', to: N - 1 }] : []),
  ];

  return (
    <div className={`ring-zone ${visible ? '' : 'is-away'}`}>
      <div
        ref={wrap}
        className="ring"
        style={{ height: g.ch + 24 }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { drag.current = null; }}
        onClickCapture={(e) => { if (dragged.current) { e.stopPropagation(); dragged.current = false; } }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') { e.preventDefault(); userGo(focus + 1); }
          if (e.key === 'ArrowLeft') { e.preventDefault(); userGo(focus - 1); }
        }}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label={`3D model and ${PHOTOS.length} photos. Use the arrow keys to move.`}
      >
        {SLIDES.map((s, i) => (
          <Card key={i} i={i} pos={pos} g={g} center={i === focus} onGo={userGo} onTapCenter={() => { if (api.active) api.onPin(null); }}>
            {s.kind === '3d' && <ThreeD live={i === focus && visible} showPins={showPins && visible} api={api} onWheelPass={onWheel} />}
            {s.kind === 'photo' && <PhotoCard id={s.id} center={i === focus && visible} showPins={showPins} api={api} />}
            {s.kind === 'video' && LOT.video && <video className="card-video" src={LOT.video.src} poster={LOT.video.poster} controls playsInline muted loop />}
          </Card>
        ))}
      </div>

      <div className="ring-controls" style={{ width: g.cw }}>
        <div className="seg seg-media" role="tablist" aria-label="View">
          {groups.map((x) => {
            const on = kind === x.key;
            return (
              <button key={x.key} type="button" role="tab" aria-selected={on} className={on ? 'on' : ''} onClick={() => { if (!on) userGo(x.to); }}>
                {on && <motion.span layoutId="media-pill" className="seg-pill" transition={spring} />}
                <span>{x.label}</span>
              </button>
            );
          })}
        </div>
        <div className="ring-nav">
          <button type="button" className="icon-btn" onClick={() => userGo(focus - 1)} aria-label="Previous"><ChevronLeft size={17} /></button>
          <span className="ring-count" aria-live="polite">{focus + 1}<i>/</i>{N}</span>
          <button type="button" className="icon-btn" onClick={() => userGo(focus + 1)} aria-label="Next"><ChevronRight size={17} /></button>
        </div>
        <button type="button" className={`toggle ${showPins ? 'on' : ''}`} onClick={() => { sfx.tap(); onTogglePins(); }} aria-pressed={showPins}>
          <i aria-hidden /> Damage
        </button>
      </div>
    </div>
  );
}
