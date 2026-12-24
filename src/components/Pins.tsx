// Damage pins and the small card that opens when you point at one.
// On a laptop the card opens on hover; on a phone, on tap. Tapping keeps it open.

import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ShieldCheck } from 'lucide-react';
import { LABOR_RATE, type Photo } from '../data/types';
import { findingIn, useLot } from '../lib/lot';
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
  const f = findingIn(useLot(), id);
  if (!f) return null;
  const labor = Math.round(f.hours * LABOR_RATE);
  return (
    <motion.div
      className="pin-pop"
      role="tooltip"
      initial={{ opacity: 0, y: 6, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 4, scale: 0.98, transition: { duration: 0.16 } }}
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

/** True where the photo is too small for a card beside the dot: the card then shows under the photo. */
export const PinDetached = createContext(false);

/** One dot plus its card. `h` and `v` say which way the card opens, away from the edges. */
export function PinDot({ id, api, h, v, style, refFn }: { id: string; api: PinApi; h: 'l' | 'r' | 'c'; v: 't' | 'b'; style?: React.CSSProperties; refFn?: (n: HTMLDivElement | null) => void }) {
  const f = findingIn(useLot(), id);
  const detached = useContext(PinDetached);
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
      {!detached && (
        <div className="pin-pop-slot" onPointerEnter={(e) => { if (e.pointerType === 'mouse') api.onHover(id); }} onPointerLeave={(e) => { if (e.pointerType === 'mouse') api.onHover(null); }}>
          <AnimatePresence>{open && <PinPop key={id} id={id} />}</AnimatePresence>
        </div>
      )}
    </div>
  );
}

/** Where a point of the photo lands in its box, for `cover` or `contain`. Null when it is cropped away. */
export function placeOnBox(photo: Photo, box: { w: number; h: number }, fit: 'cover' | 'contain', [x, y]: [number, number]) {
  const s = fit === 'cover' ? Math.max(box.w / photo.w, box.h / photo.h) : Math.min(box.w / photo.w, box.h / photo.h);
  const dw = photo.w * s;
  const dh = photo.h * s;
  const px = (box.w - dw) / 2 + (x / 100) * dw;
  const py = (box.h - dh) / 2 + (y / 100) * dh;
  if (px < 10 || py < 10 || px > box.w - 10 || py > box.h - 10) return null;
  return [px, py] as const;
}

/** Pins on a photo shown in a box of the given size. */
export function PhotoPins({ photo, box, fit, api, hidden }: { photo: Photo; box: { w: number; h: number }; fit: 'cover' | 'contain'; api: PinApi; hidden?: boolean }) {
  const lot = useLot();
  if (!photo.pins || !box.w) return null;
  const narrow = box.w < 520;
  return (
    <div className={`pins ${hidden ? 'is-hidden' : ''}`}>
      {lot.findings.filter((f) => photo.pins![f.id]).map((f) => {
        const at = placeOnBox(photo, box, fit, photo.pins![f.id]);
        if (!at) return null;
        const [x, y] = at;
        const h = narrow ? (x < box.w * 0.36 ? 'l' : x > box.w * 0.64 ? 'r' : 'c') : x > box.w * 0.56 ? 'r' : 'l';
        const v = narrow || y < box.h * 0.46 ? 'b' : 't';
        return <PinDot key={f.id} id={f.id} api={api} h={h} v={v} style={{ left: x, top: y }} />;
      })}
    </div>
  );
}

/** The card for the chosen (or pointed-at) pin, shown under a small photo. Tap it to close. */
export function PinCard({ api, show }: { api: PinApi; show: boolean }) {
  const id = api.active ?? api.hover;
  return (
    <div className="pin-card-anchor">
      <AnimatePresence>
        {show && id && (
          <motion.div
            key={id}
            className="pin-card"
            onClick={() => api.onPin(null)}
            onPointerEnter={(e) => { if (e.pointerType === 'mouse') api.onHover(id); }}
            onPointerLeave={(e) => { if (e.pointerType === 'mouse') api.onHover(null); }}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6, transition: { duration: 0.18 } }}
            transition={softSpring}
          >
            <PinPop id={id} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
