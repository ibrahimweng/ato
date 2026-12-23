// The car's media: the 3D model first (when Ato has one), then the capturer's photos,
// then the video. One centred photo; the ones before and after sit beside it, soft and
// blurred, fading out before the edge of the page so you can see there is more.
// Thumbnails below, grouped. Tap to see it full screen.

import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Box, ChevronLeft, ChevronRight, Maximize2, Minus, Plus, X } from 'lucide-react';
import { POSTER, spinSrc } from '../data/bmw';
import { photoUrl, type Finding, type Lot, type Photo, type PhotoGroup } from '../data/types';
import { land } from '../lib/flight';
import { useSize } from '../lib/hooks';
import { sfx } from '../lib/sound';
import { EASE, glide, softSpring, spring } from './Bits';
import { PhotoPins, PinCard, PinDetached, type PinApi } from './Pins';

const Splat = lazy(() => import('./Splat'));

export type Slide =
  | { kind: '3d'; label: string }
  | { kind: 'photo'; label: string; photo: Photo }
  | { kind: 'video'; label: string; src: string; poster: string };

export function slidesFor(l: Lot): Slide[] {
  const s: Slide[] = [];
  if (l.has3d) s.push({ kind: '3d', label: '3D model' });
  const order: PhotoGroup[] = ['outside', 'damage', 'inside', 'underside'];
  for (const g of order) for (const p of l.photos.filter((x) => x.group === g)) s.push({ kind: 'photo', label: p.label, photo: p });
  if (l.video) s.push({ kind: 'video', label: 'Walk-around video', ...l.video });
  return s;
}

/** Where to look for a finding: its photo, or the 3D model. */
export function slideForFinding(l: Lot, f: Finding) {
  const slides = slidesFor(l);
  const i = slides.findIndex((s) => s.kind === 'photo' && s.photo.id === f.photo);
  return i >= 0 ? i : 0;
}

const GROUP_LABEL: Record<PhotoGroup | '3d' | 'video', string> = { '3d': '3D', outside: 'Outside', damage: 'Damage', inside: 'Inside', underside: 'Underside', video: 'Video' };
const groupOf = (s: Slide) => (s.kind === 'photo' ? s.photo.group : s.kind);
const thumbOf = (s: Slide) => (s.kind === 'photo' ? photoUrl(s.photo, 's') : s.kind === '3d' ? spinSrc(POSTER) : s.poster);

/* ---------- one slide ---------- */

function ThreeD({ live, api, showPins }: { live: boolean; api: PinApi; showPins: boolean }) {
  const [mount, setMount] = useState(false);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const noop = useCallback(() => {}, []);
  // three.js is large: load it a moment after the page settles.
  useEffect(() => { const t = setTimeout(() => setMount(true), 450); return () => clearTimeout(t); }, []);
  return (
    <div className="slide-3d">
      <img className={`slide-poster ${ready ? 'gone' : ''}`} src={spinSrc(POSTER)} alt="" draggable={false} />
      {mount && (
        <Suspense fallback={null}>
          <Splat live={live} showPins={showPins} api={api} onWheelPass={noop} onReady={onReady} />
        </Suspense>
      )}
    </div>
  );
}

function PhotoSlide({ photo, center, api, showPins }: { photo: Photo; center: boolean; api: PinApi; showPins: boolean }) {
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const size = useSize(box);
  return (
    <div className="slide-photo" ref={setBox}>
      <img src={photoUrl(photo, center ? 'l' : 'm')} srcSet={`${photoUrl(photo, 'm')} 640w, ${photoUrl(photo)} ${photo.w}w`} sizes="(max-width: 760px) 92vw, 640px" alt={photo.label} draggable={false} />
      {center && <PhotoPins photo={photo} box={size} fit="cover" api={api} hidden={!showPins} />}
    </div>
  );
}

/* ---------- the gallery ---------- */

type Props = {
  lot: Lot;
  index: number;
  onIndex: (i: number) => void;
  api: PinApi;
  showPins: boolean;
  onTogglePins: () => void;
  /** False once the gallery is scrolled out of view: pins hide, 3D rests. */
  visible: boolean;
};

export function Gallery({ lot, index, onIndex, api, showPins, onTogglePins, visible }: Props) {
  const slides = slidesFor(lot);
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const { w } = useSize(stage);
  const [drag, setDrag] = useState<number | null>(null);
  const start = useRef<{ x: number; y: number; id: number; locked: boolean | null } | null>(null);
  const [viewer, setViewer] = useState<number | null>(null);
  const centerRef = useRef<HTMLDivElement>(null);
  const [flight, setFlight] = useState(() => land(lot.slug));
  const [landed, setLanded] = useState(false);
  const [target, setTarget] = useState<{ left: number; top: number; width: number; height: number } | null>(null);

  const go = useCallback((i: number) => {
    const n = Math.max(0, Math.min(slides.length - 1, i));
    if (n !== index) { sfx.tap(); onIndex(n); }
    api.onPin(null);
  }, [slides.length, index, onIndex, api]);

  // The card's photo flies to where the first slide sits, then hands over.
  useLayoutEffect(() => {
    if (!flight || !centerRef.current || !w) return;
    const r = centerRef.current.getBoundingClientRect();
    setTarget({ left: r.left, top: r.top, width: r.width, height: r.height });
  }, [flight, w]);

  // Until the stage has been measured, place the slides without animating, so nothing slides in.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!w || settled) return;
    const r = requestAnimationFrame(() => setSettled(true));
    return () => cancelAnimationFrame(r);
  }, [w, settled]);
  const phone = w > 0 && w < 600;
  // The centre slide, and how far the next one sits: far enough to see a sliver of it.
  const S = phone ? 0.84 : 0.74;
  const SIDE = 0.88;
  // Side by side with a small gap: half this slide, half the smaller next one, and 18px.
  const step = phone ? 0.8 * w : S * w * (1 + SIDE) / 2 + 18;
  const dragX = drag ?? 0;

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
  };

  const down = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('.pin-wrap, button')) return;
    // On the 3D model, dragging turns the car instead.
    if (slides[index].kind === '3d' && (e.target as HTMLElement).closest('.slide-center canvas')) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId, locked: null };
  };
  const move = (e: React.PointerEvent) => {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (s.locked === null && Math.abs(dx) + Math.abs(dy) > 8) {
      s.locked = Math.abs(dx) > Math.abs(dy);
      if (s.locked) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    if (s.locked) {
      const edge = (index === 0 && dx > 0) || (index === slides.length - 1 && dx < 0);
      setDrag(edge ? dx * 0.3 : dx);
    }
  };
  const up = (e: React.PointerEvent) => {
    const s = start.current;
    start.current = null;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    setDrag(null);
    if (s.locked && Math.abs(dx) > Math.min(70, w * 0.12)) go(index + (dx < 0 ? 1 : -1));
    else if (s.locked === null && slides[index].kind === 'photo' && !(e.target as HTMLElement).closest('.slide-side')) setViewer(index);
  };

  const groups: { key: string; items: number[] }[] = [];
  slides.forEach((s, i) => {
    const g = groupOf(s);
    const last = groups[groups.length - 1];
    if (last && last.key === g) last.items.push(i); else groups.push({ key: g, items: [i] });
  });

  const cur = slides[index];
  const pinned = cur.kind === 'photo' ? Object.keys(cur.photo.pins ?? {}).length : cur.kind === '3d' ? 1 : 0;

  return (
    <section className="gal" aria-roledescription="carousel" aria-label={`Photos of the ${lot.year} ${lot.make} ${lot.model}`}>
      <PinDetached.Provider value={phone}>
      <div className="gal-bleed">
      <div
        className={`gal-stage ${drag !== null ? 'is-dragging' : ''}`}
        ref={setStage}
        style={{ ['--s' as string]: `${S * 100}%` }}
        tabIndex={0}
        onKeyDown={onKey}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => { start.current = null; setDrag(null); }}
      >
        <div className="gal-track" style={{ visibility: w ? 'visible' : 'hidden' }}>
          {slides.map((s, i) => {
            const d = i - index;
            if (Math.abs(d) > 2) return null;
            const center = d === 0;
            const k = Math.abs(d);
            return (
              <motion.div
                key={i}
                ref={center ? centerRef : undefined}
                className={`gal-slide ${center ? 'slide-center' : 'slide-side'}`}
                initial={false}
                animate={{
                  x: d * step + dragX,
                  scale: center ? 1 : SIDE,
                  opacity: center ? (flight && !landed ? 0 : 1) : k === 1 ? 0.55 : 0,
                  filter: center ? 'blur(0px)' : 'blur(10px)',
                  transitionEnd: center ? { filter: 'none' } : undefined,
                }}
                transition={drag !== null || !settled || (center && flight) ? { duration: 0 } : glide}
                style={{ zIndex: 10 - k }}
                onClick={!center ? () => go(i) : undefined}
                aria-hidden={!center}
              >
                {s.kind === '3d' && <ThreeD live={center && visible} api={api} showPins={showPins} />}
                {s.kind === 'photo' && <PhotoSlide photo={s.photo} center={center} api={api} showPins={showPins && visible} />}
                {s.kind === 'video' && <video className="slide-video" src={s.src} poster={s.poster} controls={center} playsInline muted preload="none" />}
              </motion.div>
            );
          })}
        </div>

        <div className="gal-top">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={index} className="glass-note gal-label" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={spring}>
              {cur.kind === '3d' && <Box size={13} aria-hidden />}{cur.label}
            </motion.span>
          </AnimatePresence>
          <span className="glass-note gal-count">{index + 1}<i>/</i>{slides.length}</span>
        </div>

        {index > 0 && <button type="button" className="gal-arrow prev" onClick={() => go(index - 1)} aria-label="Previous"><ChevronLeft size={18} /></button>}
        {index < slides.length - 1 && <button type="button" className="gal-arrow next" onClick={() => go(index + 1)} aria-label="Next"><ChevronRight size={18} /></button>}

        <div className="gal-bottom">
          {pinned > 0 ? (
            <button type="button" className={`toggle ${showPins ? 'on' : ''}`} onClick={() => { sfx.tap(); onTogglePins(); }} aria-pressed={showPins}>
              <i aria-hidden />Damage
            </button>
          ) : <span />}
          {cur.kind === 'photo' && (
            <button type="button" className="glass-note as-btn gal-expand" onClick={() => { sfx.tap(); setViewer(index); }} aria-label="See full screen"><Maximize2 size={13} /> Full screen</button>
          )}
        </div>
      </div>
      </div>
      </PinDetached.Provider>
      {phone && <PinCard api={api} show={visible && showPins && viewer === null} />}

      <div className="gal-rail" role="tablist" aria-label="All photos">
        {groups.map((g) => (
          <div key={`${g.key}${g.items[0]}`} className="rail-group">
            <span className="rail-label">{GROUP_LABEL[g.key as keyof typeof GROUP_LABEL]}</span>
            <div className="rail-items">
              {g.items.map((i) => (
                <button key={i} type="button" role="tab" aria-selected={i === index} className={`rail-thumb ${i === index ? 'on' : ''}`} onClick={() => go(i)} aria-label={slides[i].label}>
                  <img src={thumbOf(slides[i])} alt="" loading="lazy" draggable={false} />
                  {slides[i].kind === '3d' && <span className="rail-3d">3D</span>}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {viewer !== null && <Viewer lot={lot} slides={slides} start={viewer} onClose={(i) => { setViewer(null); if (i !== null) onIndex(i); }} api={api} />}
      </AnimatePresence>

      {flight && target && createPortal(
        <motion.img
          className="flight"
          src={flight.src}
          alt=""
          initial={{ left: flight.rect.left, top: flight.rect.top, width: flight.rect.width, height: flight.rect.height, borderRadius: 16, opacity: 1 }}
          animate={landed ? { opacity: 0 } : { left: target.left, top: target.top, width: target.width, height: target.height, borderRadius: 18 }}
          transition={landed ? { duration: 0.3, ease: EASE } : { duration: 0.62, ease: EASE }}
          onAnimationComplete={() => (landed ? setFlight(null) : setLanded(true))}
        />,
        document.body,
      )}
    </section>
  );
}

/* ---------- full screen ---------- */

function Viewer({ lot, slides, start, onClose, api }: { lot: Lot; slides: Slide[]; start: number; onClose: (i: number | null) => void; api: PinApi }) {
  const photos = slides.map((s, i) => ({ s, i })).filter((x) => x.s.kind === 'photo') as { s: Extract<Slide, { kind: 'photo' }>; i: number }[];
  const [at, setAt] = useState(Math.max(0, photos.findIndex((p) => p.i === start)));
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [pins, setPins] = useState(true);
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const size = useSize(box);
  const drag = useRef<{ x: number; y: number; px: number; py: number; moved: boolean } | null>(null);
  const photo = photos[at].s.photo;

  const goTo = useCallback((n: number) => {
    const k = (n + photos.length) % photos.length;
    sfx.tap(); setAt(k); setZoom(1); setPan({ x: 0, y: 0 }); api.onPin(null);
  }, [photos.length, api]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose(photos[at].i);
      if (e.key === 'ArrowRight') goTo(at + 1);
      if (e.key === 'ArrowLeft') goTo(at - 1);
    };
    window.addEventListener('keydown', k);
    document.documentElement.classList.add('lock');
    return () => { window.removeEventListener('keydown', k); document.documentElement.classList.remove('lock'); };
  }, [at, goTo, onClose, photos]);

  const clampPan = (x: number, y: number, z = zoom) => {
    const mx = (size.w * (z - 1)) / 2;
    const my = (size.h * (z - 1)) / 2;
    return { x: Math.max(-mx, Math.min(mx, x)), y: Math.max(-my, Math.min(my, y)) };
  };
  const zoomTo = (z: number, cx?: number, cy?: number) => {
    const nz = Math.max(1, Math.min(3, z));
    if (nz === 1) { setZoom(1); setPan({ x: 0, y: 0 }); return; }
    // Zoom toward the point you clicked.
    const ox = cx !== undefined ? (size.w / 2 - cx) * (nz - 1) : pan.x;
    const oy = cy !== undefined ? (size.h / 2 - cy) * (nz - 1) : pan.y;
    setZoom(nz); setPan(clampPan(ox, oy, nz));
  };

  return (
    <motion.div className="viewer" role="dialog" aria-modal="true" aria-label="Photos, full screen" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={softSpring}>
      <div className="viewer-top">
        <span className="viewer-title">{lot.year} {lot.make} {lot.model} · {photo.label}</span>
        <span className="viewer-actions">
          {photo.pins && <button type="button" className={`toggle dark ${pins ? 'on' : ''}`} onClick={() => setPins((v) => !v)} aria-pressed={pins}><i aria-hidden />Damage</button>}
          <button type="button" className="icon-btn dark" onClick={() => zoomTo(zoom - 1)} aria-label="Zoom out" disabled={zoom <= 1}><Minus size={16} /></button>
          <button type="button" className="icon-btn dark" onClick={() => zoomTo(zoom + 1)} aria-label="Zoom in" disabled={zoom >= 3}><Plus size={16} /></button>
          <button type="button" className="icon-btn dark" onClick={() => onClose(photos[at].i)} aria-label="Close"><X size={17} /></button>
        </span>
      </div>

      <PinDetached.Provider value={size.w > 0 && size.w < 520}>
      <div className="viewer-stage">
        <button type="button" className="gal-arrow dark prev" onClick={() => goTo(at - 1)} aria-label="Previous"><ChevronLeft size={20} /></button>
        <div
          className={`viewer-frame ${zoom > 1 ? 'is-zoomed' : ''}`}
          ref={setBox}
          style={{ aspectRatio: `${photo.w} / ${photo.h}` }}
          onPointerDown={(e) => { if ((e.target as HTMLElement).closest('.pin-wrap')) return; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y, moved: false }; }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const dx = e.clientX - d.x;
            const dy = e.clientY - d.y;
            if (Math.abs(dx) + Math.abs(dy) > 6) d.moved = true;
            if (zoom > 1) setPan(clampPan(d.px + dx, d.py + dy));
          }}
          onPointerUp={(e) => {
            const d = drag.current;
            drag.current = null;
            if (!d) return;
            const dx = e.clientX - d.x;
            if (zoom === 1 && d.moved && Math.abs(dx) > 60) goTo(at + (dx < 0 ? 1 : -1));
            else if (!d.moved) {
              const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
              zoomTo(zoom > 1 ? 1 : 2, e.clientX - r.left, e.clientY - r.top);
            }
          }}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={photo.id} className="viewer-img" initial={{ opacity: 0 }} animate={{ opacity: 1, x: pan.x, y: pan.y, scale: zoom }} exit={{ opacity: 0 }} transition={softSpring}>
              <img src={photoUrl(photo)} alt={photo.label} draggable={false} />
              <PhotoPins photo={photo} box={size} fit="contain" api={api} hidden={!pins || zoom > 1} />
            </motion.div>
          </AnimatePresence>
        </div>
        <button type="button" className="gal-arrow dark next" onClick={() => goTo(at + 1)} aria-label="Next"><ChevronRight size={20} /></button>
      </div>
      </PinDetached.Provider>
      {size.w > 0 && size.w < 520 && <PinCard api={api} show={pins && zoom === 1} />}

      <div className="viewer-rail">
        {photos.map((p, k) => (
          <button key={p.s.photo.id} type="button" className={`rail-thumb dark ${k === at ? 'on' : ''}`} onClick={() => goTo(k)} aria-label={p.s.label}>
            <img src={photoUrl(p.s.photo, 's')} alt="" draggable={false} />
          </button>
        ))}
      </div>
      <span className="viewer-count">{at + 1} / {photos.length} · Click to zoom</span>
    </motion.div>
  );
}
