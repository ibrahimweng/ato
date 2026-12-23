import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { Check, ChevronLeft, ChevronRight, Eye, EyeOff, Maximize2, Play, X } from 'lucide-react';
import { MEDIA, type Media, type Pin } from '../data/lot';
import { sfx } from '../lib/sound';

/** Damage pins are numbered across the whole listing so the list and the photos agree. */
export const DAMAGE_NO = new Map<string, number>();
MEDIA.forEach((m) => m.kind === 'photo' && m.pins.forEach((p) => p.tone === 'damage' && DAMAGE_NO.set(p.id, DAMAGE_NO.size + 1)));

const spring = { type: 'spring', stiffness: 380, damping: 36 } as const;

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current);
    setW(ref.current.getBoundingClientRect().width);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

function Pins({ pins, open, onOpen, show }: { pins: Pin[]; open: string | null; onOpen: (id: string | null) => void; show: boolean }) {
  return (
    <AnimatePresence>
      {show && pins.map((p, i) => {
        const isOpen = open === p.id;
        const above = p.y > 52;
        const align = p.x < 28 ? 'left' : p.x > 72 ? 'right' : 'center';
        return (
          <motion.div
            key={p.id}
            className={`pin-wrap ${isOpen ? 'is-open' : ''}`}
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ ...spring, delay: 0.05 * i }}
          >
            <motion.button
              type="button"
              className={`pin pin-${p.tone}`}
              aria-label={`${p.tone === 'damage' ? 'Damage' : 'Checked'}: ${p.title}`}
              aria-expanded={isOpen}
              whileTap={{ scale: 0.85 }}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); sfx.tap(); onOpen(isOpen ? null : p.id); }}
            >
              {p.tone === 'damage' ? DAMAGE_NO.get(p.id) : <Check size={14} strokeWidth={3.2} />}
            </motion.button>
            <AnimatePresence>
              {isOpen && (
                <motion.div
                  className={`pin-card ${above ? 'above' : 'below'} align-${align} tone-${p.tone}`}
                  initial={{ opacity: 0, scale: 0.85, y: above ? 8 : -8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={spring}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <strong>{p.title}</strong>
                  <span>{p.note}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </AnimatePresence>
  );
}

function Slide({ m, active, pin, onPin, showPins, big }: { m: Media; active: boolean; pin: string | null; onPin: (id: string | null) => void; showPins: boolean; big?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (active) void v.play().catch(() => {}); else v.pause();
  }, [active]);
  if (m.kind === 'video') {
    return (
      <div className="slide-media">
        <video ref={video} src={m.src} poster={m.poster} muted loop playsInline preload={active ? 'auto' : 'none'} controls={big} aria-label={m.alt} />
        {!big && <span className="video-chip"><Play size={12} fill="currentColor" /> {m.label} · {m.length}</span>}
      </div>
    );
  }
  return (
    <div className="slide-media">
      <img src={big ? m.src : m.small} srcSet={`${m.small} 640w, ${m.src} 1024w`} sizes={big ? '100vw' : '(min-width: 960px) 720px, 100vw'} alt={m.alt} draggable={false} loading={m.id === 'front' ? 'eager' : 'lazy'} />
      <Pins pins={m.pins} open={pin} onOpen={onPin} show={showPins} />
    </div>
  );
}

type GalleryProps = {
  index: number;
  onIndex: (i: number) => void;
  pin: string | null;
  onPin: (id: string | null) => void;
  onExpand: () => void;
};

export const Gallery = memo(function Gallery({ index, onIndex, pin, onPin, onExpand }: GalleryProps) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [showPins, setShowPins] = useState(true);
  const n = MEDIA.length;
  const go = (i: number) => { const next = Math.max(0, Math.min(n - 1, i)); if (next !== index) { sfx.tap(); onPin(null); } onIndex(next); };
  const dragEnd = (_: unknown, info: PanInfo) => {
    const swipe = Math.abs(info.offset.x) > w * 0.18 || Math.abs(info.velocity.x) > 400;
    if (swipe) go(index + (info.offset.x < 0 ? 1 : -1));
  };
  const current = MEDIA[index];
  const damageHere = current.kind === 'photo' ? current.pins.filter((p) => p.tone === 'damage').length : 0;

  return (
    <section className="gallery" aria-label="Photos and video of the car">
      <div className="stage" ref={ref} onClick={() => onPin(null)}>
        <motion.div
          className="track"
          drag={w ? 'x' : false}
          dragConstraints={{ left: -(n - 1) * w, right: 0 }}
          dragElastic={0.14}
          dragMomentum={false}
          onDragEnd={dragEnd}
          animate={{ x: -index * w }}
          transition={spring}
        >
          {MEDIA.map((m, i) => (
            <div key={m.id} className="slide" style={{ width: w || '100%' }} aria-hidden={i !== index}>
              <Slide m={m} active={i === index} pin={pin} onPin={onPin} showPins={showPins} />
            </div>
          ))}
        </motion.div>

        <div className="stage-top">
          <AnimatePresence mode="popLayout">
            <motion.span key={current.id} className="chip chip-ink" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {current.label}{damageHere ? ` · ${damageHere} damage spot${damageHere > 1 ? 's' : ''}` : ''}
            </motion.span>
          </AnimatePresence>
          <div className="stage-actions">
            {current.kind === 'photo' && (
              <motion.button type="button" className="round-btn" whileTap={{ scale: 0.88 }} onClick={(e) => { e.stopPropagation(); sfx.tap(); setShowPins((s) => !s); }} aria-pressed={showPins} aria-label={showPins ? 'Hide damage pins' : 'Show damage pins'}>
                {showPins ? <EyeOff size={18} /> : <Eye size={18} />}
                <span className="round-btn-text">{showPins ? 'Hide pins' : 'Show pins'}</span>
              </motion.button>
            )}
            <motion.button type="button" className="round-btn icon-only" whileTap={{ scale: 0.88 }} onClick={(e) => { e.stopPropagation(); sfx.tap(); onExpand(); }} aria-label="Open full screen">
              <Maximize2 size={18} />
            </motion.button>
          </div>
        </div>

        <button type="button" className="nav-btn prev" onClick={(e) => { e.stopPropagation(); go(index - 1); }} disabled={index === 0} aria-label="Previous photo"><ChevronLeft size={22} /></button>
        <button type="button" className="nav-btn next" onClick={(e) => { e.stopPropagation(); go(index + 1); }} disabled={index === n - 1} aria-label="Next photo"><ChevronRight size={22} /></button>

        <div className="dots" aria-hidden>
          {MEDIA.map((m, i) => (
            <motion.span key={m.id} className="dot" animate={{ width: i === index ? 22 : 7, opacity: i === index ? 1 : 0.55 }} transition={spring} />
          ))}
        </div>
      </div>

      <div className="thumbs" role="tablist" aria-label="Choose a photo">
        {MEDIA.map((m, i) => (
          <motion.button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={m.label}
            className={`thumb ${i === index ? 'is-active' : ''}`}
            whileTap={{ scale: 0.92 }}
            whileHover={{ y: -2 }}
            onClick={() => go(i)}
          >
            <img src={m.thumb} alt="" />
            {m.kind === 'video' && <span className="thumb-play"><Play size={12} fill="currentColor" /></span>}
            {i === index && <motion.span layoutId="thumb-ring" className="thumb-ring" transition={spring} />}
          </motion.button>
        ))}
      </div>
    </section>
  );
});

export function Lightbox({ start, onClose }: { start: number; onClose: (index: number) => void }) {
  const [index, setIndex] = useState(start);
  const [pin, setPin] = useState<string | null>(null);
  const n = MEDIA.length;
  const go = (i: number) => { if (i < 0 || i >= n) return; sfx.tap(); setPin(null); setIndex(i); };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose(index);
      if (e.key === 'ArrowRight') go(index + 1);
      if (e.key === 'ArrowLeft') go(index - 1);
    };
    window.addEventListener('keydown', key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', key); document.body.style.overflow = prev; };
  });
  const m = MEDIA[index];
  return (
    <motion.div className="lightbox" role="dialog" aria-modal="true" aria-label="Photos, full screen" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setPin(null)}>
      <div className="lightbox-top">
        <span className="chip chip-light">{index + 1} / {n} · {m.label}</span>
        <motion.button type="button" className="round-btn icon-only light" whileTap={{ scale: 0.88 }} onClick={() => onClose(index)} aria-label="Close"><X size={20} /></motion.button>
      </div>
      <motion.div
        className="lightbox-stage"
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.5}
        onDragEnd={(_, info) => { if (Math.abs(info.offset.x) > 80) go(index + (info.offset.x < 0 ? 1 : -1)); }}
      >
        <motion.div key={m.id} className="lightbox-frame" initial={{ opacity: 0, scale: 0.88 }} animate={{ opacity: 1, scale: 1 }} transition={spring}>
          <Slide m={m} active pin={pin} onPin={setPin} showPins big />
        </motion.div>
      </motion.div>
      <p className="lightbox-caption">{m.alt}</p>
      <button type="button" className="nav-btn prev light" onClick={(e) => { e.stopPropagation(); go(index - 1); }} disabled={index === 0} aria-label="Previous"><ChevronLeft size={24} /></button>
      <button type="button" className="nav-btn next light" onClick={(e) => { e.stopPropagation(); go(index + 1); }} disabled={index === n - 1} aria-label="Next"><ChevronRight size={24} /></button>
    </motion.div>
  );
}
