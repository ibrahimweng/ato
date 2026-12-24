// The car's media. In the middle of the page: the 3D model, on the page itself, no box.
// Beside it: the capturer's real photos, one at a time with the next ones peeking in,
// then the walk-around video. Thumbnails under them. Tap a photo to see it full screen.

import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, animate, motion, useMotionValue } from 'motion/react';
import { ChevronLeft, ChevronRight, Minus, Play, Plus, X } from 'lucide-react';
import { photoUrl, type Finding, type Lot, type Photo, type PhotoGroup } from '../data/types';
import { land } from '../lib/flight';
import { useSize } from '../lib/hooks';
import { sfx } from '../lib/sound';
import { EASE, glide, softSpring } from './Bits';
import { PhotoPins, PinCard, PinDetached, type PinApi } from './Pins';

const Splat = lazy(() => import('./Splat'));

/* ---------- the 3D car ---------- */

export function Car3D({ lot, api, visible }: { lot: Lot; api: PinApi; visible: boolean }) {
  const [mount, setMount] = useState(false);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  // three.js is large: load it a moment after the page settles.
  useEffect(() => { const t = setTimeout(() => setMount(true), 350); return () => clearTimeout(t); }, []);
  // Only the BMW has its own model so far. The others show it as a sample, without pins.
  const own = !!lot.has3d;
  return (
    <div className="car3d" aria-label={own ? `3D model of the ${lot.year} ${lot.make} ${lot.model}. Drag to turn it.` : 'Sample 3D model. Drag to turn it.'}>
      <img className={`car3d-poster ${ready ? 'gone' : ''}`} src="/lot/bmw-3d.webp" alt="" draggable={false} />
      {mount && (
        <Suspense fallback={null}>
          <Splat live={visible} pins={own} api={api} onReady={onReady} note={own ? undefined : 'Sample 3D model · drag to turn'} />
        </Suspense>
      )}
    </div>
  );
}

/* ---------- the photos, then the video ---------- */

export type Slide =
  | { kind: 'photo'; label: string; photo: Photo }
  | { kind: 'video'; label: string; src: string; poster: string };

export function slidesFor(l: Lot): Slide[] {
  const s: Slide[] = [];
  const order: PhotoGroup[] = ['outside', 'damage', 'inside', 'underside'];
  for (const g of order) for (const p of l.photos.filter((x) => x.group === g)) s.push({ kind: 'photo', label: p.label, photo: p });
  if (l.video) s.push({ kind: 'video', label: 'Walk-around video', ...l.video });
  return s;
}

/** The photo that shows a finding, or -1. */
export function slideForFinding(l: Lot, f: Finding) {
  return slidesFor(l).findIndex((s) => s.kind === 'photo' && s.photo.id === f.photo);
}

const thumbOf = (s: Slide) => (s.kind === 'photo' ? photoUrl(s.photo, 's') : s.poster);

type Props = {
  lot: Lot;
  index: number;
  onIndex: (i: number) => void;
  api: PinApi;
  /** False once the photos are scrolled out of view: their pin card closes. */
  visible: boolean;
};

export function Photos({ lot, index, onIndex, api, visible }: Props) {
  const slides = slidesFor(lot);
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const { w } = useSize(stage);
  // Dragging moves the whole track with the finger, 1:1, without re-rendering anything.
  const [dragging, setDragging] = useState(false);
  const dragX = useMotionValue(0);
  const start = useRef<{ x: number; y: number; id: number; locked: boolean | null; trail: { x: number; t: number }[] } | null>(null);
  const [viewer, setViewer] = useState<number | null>(null);
  const centerRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const [flight, setFlight] = useState(() => land(lot.slug));
  const [landed, setLanded] = useState(false);
  const flyRef = useRef<HTMLImageElement>(null);

  // A ring: after the last photo (and the video) comes the first again, and before the first,
  // the last. So there is always one peeking in on each side, and dragging either way works.
  const n = slides.length;
  const go = useCallback((i: number) => {
    const k = ((i % n) + n) % n;
    if (k !== index) { sfx.tap(); onIndex(k); }
    api.onPin(null);
  }, [n, index, onIndex, api]);

  // The chosen thumbnail stays in view.
  useEffect(() => {
    // Only the thumbnail row scrolls, never the page.
    const rail = railRef.current;
    const el = rail?.children[index] as HTMLElement | undefined;
    if (!rail || !el) return;
    const left = el.getBoundingClientRect().left - rail.getBoundingClientRect().left + rail.scrollLeft;
    if (left < rail.scrollLeft) rail.scrollTo({ left: left - 8, behavior: 'smooth' });
    else if (left + el.offsetWidth > rail.scrollLeft + rail.clientWidth) rail.scrollTo({ left: left + el.offsetWidth - rail.clientWidth + 8, behavior: 'smooth' });
  }, [index]);

  // The card's photo, from the list of cars, flies to the first photo, then hands over.
  // It runs on a fixed clock and reads the photo's real place every frame, so whatever settles
  // underneath (the scroll to the top, fonts, the layout) it never stalls, jumps or overshoots.
  const ready = w > 0;
  useLayoutEffect(() => {
    const img = flyRef.current;
    if (!flight || !ready || !img) return;
    const from = flight.rect;
    let raf = 0;
    let stopped = false;
    const place = (p: number) => {
      const r = centerRef.current?.getBoundingClientRect();
      if (!r) return;
      const mix = (x: number, y: number) => x + (y - x) * p;
      img.style.left = `${mix(from.left, r.left)}px`;
      img.style.top = `${mix(from.top, r.top)}px`;
      img.style.width = `${mix(from.width, r.width)}px`;
      img.style.height = `${mix(from.height, r.height)}px`;
      img.style.borderRadius = `${mix(16, 20)}px`;
      img.style.boxShadow = `0 ${mix(24, 0)}px ${mix(60, 0)}px ${mix(-24, 0)}px rgba(23, 23, 23, ${mix(0.4, 0)})`;
    };
    // Once there it stays pinned to the photo while it fades.
    const pin = () => { place(1); if (!stopped) raf = requestAnimationFrame(pin); };
    const fadeOut = () => {
      setLanded(true);
      pin();
      animate(img, { opacity: 0 }, { duration: 0.32, ease: EASE }).then(() => { stopped = true; setFlight(null); });
    };
    // Hand over only once the photo underneath has loaded, so it never blinks.
    const touchDown = () => {
      pin();
      const under = centerRef.current?.querySelector('img');
      if (!under || (under.complete && under.naturalWidth > 0)) { fadeOut(); return; }
      let done = false;
      const go = () => { if (!done) { done = true; fadeOut(); } };
      under.addEventListener('load', go, { once: true });
      under.addEventListener('error', go, { once: true });
      setTimeout(go, 1200);
    };
    place(0);
    const fly = animate(0, 1, { duration: 0.66, ease: EASE, onUpdate: place, onComplete: touchDown });
    return () => { stopped = true; fly.stop(); cancelAnimationFrame(raf); };
  }, [flight, ready]);

  // Until the stage has been measured, place the slides without animating.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!w || settled) return;
    const r = requestAnimationFrame(() => setSettled(true));
    return () => cancelAnimationFrame(r);
  }, [w, settled]);

  // One photo in the middle; the next ones sit beside it, small and soft, cut by the edge.
  // How wide the middle photo is comes from the stylesheet (--s), so each screen size sets it.
  // So does the gap between photos, as a share of the stage's width.
  const [S, setS] = useState(0.76);
  const [G, setG] = useState(0.028);
  useLayoutEffect(() => {
    if (!stage) return;
    const css = getComputedStyle(stage);
    const v = parseFloat(css.getPropertyValue('--s'));
    const g = parseFloat(css.getPropertyValue('--gap'));
    if (v > 0) setS(v / 100);
    if (g > 0) setG(g / 100);
  }, [stage, w]);
  const SIDE = 0.88;
  const step = S * w * (1 + SIDE) / 2 + G * w;
  /** Where slide i sits from the middle one, the short way round the ring. */
  const place = (i: number) => { let d = (((i - index) % n) + n) % n; if (d > n / 2) d -= n; return d; };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
  };
  const down = (e: React.PointerEvent) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('.pin-wrap, button, video')) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId, locked: null, trail: [{ x: e.clientX, t: e.timeStamp }] };
  };
  const move = (e: React.PointerEvent) => {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (s.locked === null && Math.abs(dx) + Math.abs(dy) > 5) {
      // A mouse drag is always for the photos; a finger may be scrolling the page.
      s.locked = e.pointerType === 'mouse' || Math.abs(dx) > Math.abs(dy);
      if (s.locked) { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); setDragging(true); }
    }
    if (s.locked) {
      s.trail.push({ x: e.clientX, t: e.timeStamp });
      if (s.trail.length > 6) s.trail.shift();
      // Past one photo it gets heavier, so it never runs away.
      const lim = step;
      dragX.set(Math.abs(dx) <= lim ? dx : Math.sign(dx) * (lim + (Math.abs(dx) - lim) * 0.25));
    }
  };
  const up = (e: React.PointerEvent) => {
    const s = start.current;
    start.current = null;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    if (s.locked) {
      setDragging(false);
      // A quick flick counts as much as a long drag.
      const first = s.trail[0];
      const dt = Math.max(1, e.timeStamp - first.t);
      const v = (e.clientX - first.x) / dt;
      const moveTo = Math.abs(dx) > Math.min(56, step * 0.22) || (Math.abs(v) > 0.25 && Math.abs(dx) > 10) ? (dx < 0 ? 1 : -1) : 0;
      // The slides glide to their new places while the track glides back from where the finger
      // let go, on the same curve: one smooth move, no jump.
      if (moveTo) go(index + moveTo);
      animate(dragX, 0, glide);
    } else if (slides[index].kind === 'photo' && (e.target as HTMLElement).closest('.slide-center')) { sfx.tap(); setViewer(index); }
  };

  const cur = slides[index];

  return (
    <section className="photos" aria-roledescription="carousel" aria-label={`Photos of the ${lot.year} ${lot.make} ${lot.model}`}>
      <PinDetached.Provider value>
        <div
          className={`ph-stage ${dragging ? 'is-dragging' : ''}`}
          ref={setStage}
          tabIndex={0}
          onKeyDown={onKey}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => { start.current = null; setDragging(false); animate(dragX, 0, glide); }}
        >
          <motion.div className="ph-track" style={{ x: dragX, visibility: w ? 'visible' : 'hidden' }}>
            {slides.map((s, i) => {
              const d = place(i);
              if (Math.abs(d) > 2) return null;
              const center = d === 0;
              const k = Math.abs(d);
              return (
                <motion.div
                  key={i}
                  ref={center ? centerRef : undefined}
                  className={`ph-slide ${center ? 'slide-center' : 'slide-side'}`}
                  initial={false}
                  animate={{ x: d * step, scale: center ? 1 : SIDE, opacity: center ? (flight && !landed ? 0 : 1) : k === 1 ? 0.62 : 0, filter: center ? 'blur(0px)' : 'blur(1.5px)' }}
                  transition={!settled || (center && flight) ? { duration: 0 } : glide}
                  style={{ zIndex: 10 - k }}
                  onClick={!center ? () => go(i) : undefined}
                  aria-hidden={!center}
                >
                  {s.kind === 'photo' && <PhotoSlide photo={s.photo} center={center} api={api} visible={visible} />}
                  {s.kind === 'video' && <VideoSlide src={s.src} poster={s.poster} center={center} />}
                </motion.div>
              );
            })}
          </motion.div>
          <span className="glass-note ph-count" aria-live="polite">{cur.kind === 'video' ? 'Video' : `${index + 1} / ${slides.length - (lot.video ? 1 : 0)}`}</span>
          <button type="button" className="ph-arrow prev" onClick={() => go(index - 1)} aria-label="Previous photo"><ChevronLeft size={16} /></button>
          <button type="button" className="ph-arrow next" onClick={() => go(index + 1)} aria-label="Next photo"><ChevronRight size={16} /></button>
        </div>
      </PinDetached.Provider>
      <PinCard api={api} show={visible && viewer === null} />

      <div className="ph-rail" ref={railRef} role="tablist" aria-label="All photos">
        {slides.map((s, i) => (
          <button key={i} type="button" role="tab" aria-selected={i === index} className={`rail-thumb ${i === index ? 'on' : ''}`} onClick={() => go(i)} aria-label={s.label}>
            <img src={thumbOf(s)} alt="" loading="lazy" draggable={false} />
            {s.kind === 'video' && <span className="rail-play" aria-hidden><Play size={11} /></span>}
          </button>
        ))}
      </div>

      <AnimatePresence>
        {viewer !== null && <Viewer lot={lot} slides={slides} start={viewer} onClose={(i) => { setViewer(null); if (i !== null) onIndex(i); }} api={api} />}
      </AnimatePresence>

      {flight && createPortal(
        <img
          ref={flyRef}
          className="flight"
          src={flight.src}
          alt=""
          style={{ left: flight.rect.left, top: flight.rect.top, width: flight.rect.width, height: flight.rect.height, borderRadius: 16 }}
        />,
        document.body,
      )}
    </section>
  );
}

function PhotoSlide({ photo, center, api, visible }: { photo: Photo; center: boolean; api: PinApi; visible: boolean }) {
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const size = useSize(box);
  return (
    <div className="ph-photo" ref={setBox}>
      <img src={photoUrl(photo, 'm')} srcSet={`${photoUrl(photo, 'm')} 640w, ${photoUrl(photo)} ${photo.w}w`} sizes="(max-width: 760px) 80vw, 22vw" alt={photo.label} draggable={false} />
      {center && <PhotoPins photo={photo} box={size} fit="cover" api={api} hidden={!visible} />}
    </div>
  );
}

function VideoSlide({ src, poster, center }: { src: string; poster: string; center: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => { if (!center) { ref.current?.pause(); setOn(false); } }, [center]);
  return (
    <div className="ph-photo">
      <video ref={ref} className="ph-video" src={src} poster={poster} controls={on} playsInline muted preload="none" onEnded={() => setOn(false)} />
      {center && !on && (
        <button type="button" className="ph-play" onClick={() => { sfx.tap(); setOn(true); void ref.current?.play(); }} aria-label="Play the walk-around video">
          <Play size={18} />
        </button>
      )}
    </div>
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
