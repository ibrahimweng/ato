import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, ShieldCheck, X } from 'lucide-react';
import { FINDINGS, LABOR_RATE, LOT, PHOTOS, SPIN, findingById, photoPinsFor, photoSrc, spinSrc, type PhotoId } from '../data/lot';
import { usd } from '../lib/money';
import { sfx } from '../lib/sound';
import { SeverityDot, spring } from './Bits';

const Splat = lazy(() => import('./Splat'));

export type Tab = 'photos' | 'spin' | '3d' | 'video';
const TABS: { id: Tab; label: string }[] = [
  { id: 'photos', label: 'Photos' },
  { id: 'spin', label: '360°' },
  { id: '3d', label: '3D' },
  { id: 'video', label: 'Video' },
];

type Props = {
  tab: Tab; onTab: (t: Tab) => void;
  photo: PhotoId; onPhoto: (p: PhotoId) => void;
  pin: string | null; onPin: (id: string | null) => void;
};

/** The card for one damage pin: what it is, and what it costs to put right. */
export function PinCard({ id, onClose }: { id: string; onClose: () => void }) {
  const f = findingById(id);
  if (!f) return null;
  const labor = Math.round(f.hours * LABOR_RATE);
  return (
    <motion.div className="pin-card" key={id} initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.98 }} transition={spring} role="dialog" aria-label={f.title}>
      <div className="pin-card-head">
        <SeverityDot severity={f.severity} no={f.no} />
        <div>
          <strong>{f.title}</strong>
          <span>{f.part}</span>
        </div>
        <button type="button" className="icon-btn ghost" onClick={onClose} aria-label="Close"><X size={15} /></button>
      </div>
      <p>{f.note}</p>
      {f.severity !== 'ok' ? (
        <dl className="pin-costs">
          <div><dt>Fix</dt><dd>{f.action}</dd></div>
          <div><dt>Parts</dt><dd>{f.parts ? usd(f.parts) : '—'}</dd></div>
          <div><dt>Labor</dt><dd>{f.hours} h</dd></div>
          <div><dt>Cost</dt><dd><strong>{usd(f.parts + labor)}</strong></dd></div>
        </dl>
      ) : (
        <p className="pin-ok"><ShieldCheck size={14} /> Checked at capture. No work needed.</p>
      )}
    </motion.div>
  );
}

function Pins({ positions, active, onPin }: { positions: Record<string, [number, number, number]>; active: string | null; onPin: (id: string) => void }) {
  return (
    <div className="pins">
      {FINDINGS.map((f) => {
        const p = positions[f.id];
        if (!p || !p[2]) return null;
        return (
          <button key={f.id} type="button" className={`pin ${active === f.id ? 'on' : ''}`} style={{ left: `${p[0]}%`, top: `${p[1]}%` }} onClick={(e) => { e.stopPropagation(); sfx.tap(); onPin(f.id); }} aria-label={`${f.no}. ${f.title}`}>
            <SeverityDot severity={f.severity} no={f.no} />
          </button>
        );
      })}
    </div>
  );
}

function PhotoView({ photo, onPhoto, pin, onPin, showPins }: { photo: PhotoId; onPhoto: (p: PhotoId) => void; pin: string | null; onPin: (id: string) => void; showPins: boolean }) {
  const idx = PHOTOS.findIndex((p) => p.id === photo);
  const go = (d: number) => { sfx.tap(); onPhoto(PHOTOS[(idx + d + PHOTOS.length) % PHOTOS.length].id); };
  const down = useRef<{ x: number; y: number } | null>(null);
  return (
    <div
      className="photo-view"
      onPointerDown={(e) => { down.current = { x: e.clientX, y: e.clientY }; }}
      onPointerUp={(e) => {
        const d = down.current; down.current = null;
        if (d && Math.abs(e.clientX - d.x) > 48 && Math.abs(e.clientX - d.x) > Math.abs(e.clientY - d.y)) go(e.clientX < d.x ? 1 : -1);
      }}
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div key={photo} className="photo-frame" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.28 }}>
          <img src={photoSrc(photo)} alt={PHOTOS[idx].label} draggable={false} />
          {showPins && <Pins positions={photoPinsFor(photo)} active={pin} onPin={onPin} />}
        </motion.div>
      </AnimatePresence>
      <button type="button" className="nav-arrow left" onClick={() => go(-1)} aria-label="Previous photo"><ChevronLeft size={20} /></button>
      <button type="button" className="nav-arrow right" onClick={() => go(1)} aria-label="Next photo"><ChevronRight size={20} /></button>
    </div>
  );
}

function SpinView({ pin, onPin, showPins }: { pin: string | null; onPin: (id: string) => void; showPins: boolean }) {
  const [i, setI] = useState(0);
  const [touched, setTouched] = useState(false);
  const drag = useRef<{ x: number; i: number } | null>(null);
  const n = SPIN.length;

  // A slow quarter turn on open, so people see it moves.
  useEffect(() => {
    if (touched) return;
    let k = 0;
    const t = setInterval(() => { k++; setI((v) => (v + 1) % n); if (k >= 9) clearInterval(t); }, 110);
    return () => clearInterval(t);
  }, [touched, n]);

  return (
    <div
      className="spin-view"
      onPointerDown={(e) => { setTouched(true); drag.current = { x: e.clientX, i }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => {
        const d = drag.current; if (!d) return;
        const step = Math.round((d.x - e.clientX) / 14);
        const next = (((d.i + step) % n) + n) % n;
        if (next !== i) setI(next);
      }}
      onPointerUp={() => { drag.current = null; }}
      onKeyDown={(e) => { if (e.key === 'ArrowLeft') setI((v) => (v + n - 1) % n); if (e.key === 'ArrowRight') setI((v) => (v + 1) % n); }}
      tabIndex={0}
      role="slider"
      aria-label="Turn the car"
      aria-valuemin={0}
      aria-valuemax={n - 1}
      aria-valuenow={i}
    >
      {SPIN.map((_, k) => <img key={k} src={spinSrc(k)} alt="" draggable={false} style={{ opacity: k === i ? 1 : 0 }} loading={k < 12 ? 'eager' : 'lazy'} />)}
      {showPins && <Pins positions={SPIN[i].pins} active={pin} onPin={onPin} />}
      <div className="stage-hint"><span className="glass-note">{touched ? `${Math.round((i / n) * 360)}°` : 'Drag to turn the car'}</span></div>
    </div>
  );
}

export function Media({ tab, onTab, photo, onPhoto, pin, onPin }: Props) {
  const [full, setFull] = useState(false);
  const [showPins, setShowPins] = useState(true);
  useEffect(() => {
    if (!full) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setFull(false); };
    window.addEventListener('keydown', k);
    document.documentElement.classList.add('lock');
    return () => { window.removeEventListener('keydown', k); document.documentElement.classList.remove('lock'); };
  }, [full]);

  const select = (id: string) => onPin(pin === id ? null : id);
  const idx = PHOTOS.findIndex((p) => p.id === photo);

  return (
    <section className={`media ${full ? 'is-full' : ''}`} aria-label="Photos, 360 view, 3D model and video">
      <div className="stage-wrap">
      <div className="stage">
        {tab === 'photos' && <PhotoView photo={photo} onPhoto={onPhoto} pin={pin} onPin={select} showPins={showPins} />}
        {tab === 'spin' && <SpinView pin={pin} onPin={select} showPins={showPins} />}
        {tab === '3d' && (
          <Suspense fallback={<div className="splat-loading"><div className="ring" /><span>Loading the 3D viewer</span></div>}>
            <Splat active={pin} onPin={select} showPins={showPins} />
          </Suspense>
        )}
        {tab === 'video' && (
          <video className="video" src="/lot/walkaround.mp4" poster="/lot/walkaround-poster.webp" controls playsInline muted autoPlay loop />
        )}

        <div className="stage-top">
          <div className="tabs" role="tablist" aria-label="View">
            {TABS.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'on' : ''} onClick={() => { sfx.tap(); onTab(t.id); }}>
                {tab === t.id && <motion.span layoutId="tab-pill" className="tab-pill" transition={spring} />}
                <span>{t.label}</span>
              </button>
            ))}
          </div>
          <div className="stage-tools">
            {tab !== 'video' && (
              <button type="button" className={`glass-btn ${showPins ? 'on' : ''}`} onClick={() => { sfx.tap(); setShowPins((v) => !v); onPin(null); }} aria-pressed={showPins}>
                <span className="dot-mini" aria-hidden /> Damage
              </button>
            )}
            <button type="button" className="glass-btn icon" onClick={() => { sfx.tap(); setFull((v) => !v); }} aria-label={full ? 'Exit full screen' : 'Full screen'}>
              {full ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            </button>
          </div>
        </div>

        {tab === 'photos' && <span className="counter">{idx + 1} / {PHOTOS.length}</span>}
      </div>
        <AnimatePresence>{pin && showPins && tab !== 'video' && <PinCard key={pin} id={pin} onClose={() => onPin(null)} />}</AnimatePresence>
      </div>

      {tab === 'photos' && (
        <div className="thumbs" role="listbox" aria-label="Photos">
          {PHOTOS.map((p) => (
            <button key={p.id} type="button" role="option" aria-selected={p.id === photo} className={p.id === photo ? 'on' : ''} onClick={() => { sfx.tap(); onPhoto(p.id); }}>
              <img src={photoSrc(p.id, true)} alt={p.label} loading="lazy" />
            </button>
          ))}
        </div>
      )}

      <p className="provenance">
        <ShieldCheck size={14} aria-hidden />
        <span><strong>Verified capture</strong> · {LOT.capturePhotos} photos taken on site {LOT.captured} · the 3D model and 360° view are built by Ato from those photos, unedited</span>
      </p>
    </section>
  );
}
