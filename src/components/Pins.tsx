// Damage pins and the small card that opens when you point at one.
// On a laptop the card opens on hover; on a phone, on tap. Tapping keeps it open.

import { useCallback, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ShieldCheck } from 'lucide-react';
import { FINDINGS, LABOR_RATE, findingById } from '../data/lot';
import { usd } from '../lib/money';
import { sfx } from '../lib/sound';
import { SeverityDot, softSpring } from './Bits';

export type PinApi = {
  active: string | null;
  hover: string | null;
  onPin: (id: string | null) => void;
  onHover: (id: string | null) => void;
};

/** Hover with a short grace period, so moving from the dot into its card doesn't close it. */
export function usePins() {
  const [active, setActive] = useState<string | null>(null);
  const [hover, setHoverNow] = useState<string | null>(null);
  const t = useRef<number | undefined>(undefined);
  const onHover = useCallback((id: string | null) => {
    window.clearTimeout(t.current);
    if (id) setHoverNow(id);
    else t.current = window.setTimeout(() => setHoverNow(null), 140);
  }, []);
  const onPin = useCallback((id: string | null) => setActive(id), []);
  return { active, hover, onPin, onHover } satisfies PinApi;
}

export function PinPop({ id }: { id: string }) {
  const f = findingById(id);
  if (!f) return null;
  const labor = Math.round(f.hours * LABOR_RATE);
  return (
    <motion.div
      className="pin-pop"
      role="tooltip"
      initial={{ opacity: 0, y: 6, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 4, scale: 0.98, transition: { duration: 0.12 } }}
      transition={softSpring}
    >
      <div className="pin-pop-head">
        <SeverityDot severity={f.severity} no={f.no} size="sm" />
        <strong>{f.title}</strong>
      </div>
      <span className="pin-pop-part">{f.severity !== 'ok' ? `${f.action} · ` : ''}{f.part}</span>
      <p>{f.note}</p>
      {f.severity !== 'ok' ? (
        <dl className="pin-pop-costs">
          <div><dt>Parts</dt><dd>{f.parts ? usd(f.parts) : '—'}</dd></div>
          <div><dt>Labor</dt><dd>{f.hours} h</dd></div>
          <div className="total"><dt>To fix</dt><dd>{usd(f.parts + labor)}</dd></div>
        </dl>
      ) : (
        <p className="pin-ok"><ShieldCheck size={13} /> Checked at capture. No work needed.</p>
      )}
    </motion.div>
  );
}

/** One dot plus its card. `h` and `v` say which way the card opens, away from the edges. */
export function PinDot({ id, api, h, v, style, refFn }: { id: string; api: PinApi; h: 'l' | 'r' | 'c'; v: 't' | 'b'; style?: React.CSSProperties; refFn?: (n: HTMLDivElement | null) => void }) {
  const f = findingById(id);
  if (!f) return null;
  const open = api.active === id || api.hover === id;
  return (
    <div className={`pin-wrap ${open ? 'is-open' : ''}`} style={style} data-h={h} data-v={v} ref={refFn}>
      <button
        type="button"
        className={`pin ${api.active === id ? 'on' : ''}`}
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') api.onHover(id); }}
        onPointerLeave={(e) => { if (e.pointerType === 'mouse') api.onHover(null); }}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => { e.stopPropagation(); sfx.tap(); api.onPin(api.active === id ? null : id); }}
        aria-label={`${f.no}. ${f.title}`}
        aria-expanded={open}
      >
        <SeverityDot severity={f.severity} no={f.no} />
      </button>
      <div className="pin-pop-slot" onPointerEnter={(e) => { if (e.pointerType === 'mouse') api.onHover(id); }} onPointerLeave={(e) => { if (e.pointerType === 'mouse') api.onHover(null); }}>
        <AnimatePresence>{open && <PinPop key={id} id={id} />}</AnimatePresence>
      </div>
    </div>
  );
}

/** Pins on a flat photo, placed by percent. On a phone the card is short, so pin cards always open downward. */
export function PhotoPins({ pins, api }: { pins: Record<string, [number, number]>; api: PinApi }) {
  const narrow = typeof window !== 'undefined' && window.matchMedia('(max-width: 760px)').matches;
  return (
    <div className="pins">
      {FINDINGS.filter((f) => pins[f.id]).map((f) => {
        const [x, y] = pins[f.id];
        return <PinDot key={f.id} id={f.id} api={api} h={narrow ? (x < 36 ? 'l' : x > 64 ? 'r' : 'c') : x > 56 ? 'r' : 'l'} v={narrow || y < 46 ? 'b' : 't'} style={{ left: `${x}%`, top: `${y}%` }} />;
      })}
    </div>
  );
}
