// Live bids. Always moving: times count up, new bids slide in, the watcher count drifts.
// Beside the car on a laptop, every bid in a column that scrolls on its own; one line in the
// buy bar on a phone.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUp, Eye, X } from 'lucide-react';
import { rival } from '../data/people';
import { useLive, useNow, type Bid } from '../lib/auction';
import { ago } from '../lib/hooks';
import { usd } from '../lib/money';
import { sfx } from '../lib/sound';
import { Avatar, EASE, Rolling, softSpring } from './Bits';

const plain = (n: number) => String(n);
const who = (b: Bid) => (b.by === 'you' ? (b.auto ? 'You · auto' : 'You') : rival(b.by).name);

function Row({ b, top, now, still = false }: { b: Bid; top: boolean; now: number; still?: boolean }) {
  // A new bid first opens its own space, pushing the others down, then fades in: rows never overlap.
  // Still: the list is scrolled, so a new bid lands out of sight and nothing moves.
  return (
    <motion.li
      className={`${b.by === 'you' ? 'mine' : ''} ${top ? 'top' : ''}`}
      initial={still ? false : { opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0, transition: { duration: 0.42, ease: EASE } }}
      transition={{ height: OPEN, opacity: { duration: 0.34, ease: EASE, delay: 0.18 } }}
    >
      <div className="t-row">
        {!still && <i className="t-flash" aria-hidden />}
        <Avatar by={b.by} size={24} />
        <span className="t-who">{who(b)}</span>
        <span className="t-when">{ago(b.at, now)}</span>
        <span className="t-amt">{usd(b.amount)}</span>
      </div>
    </motion.li>
  );
}
const OPEN = { duration: 0.42, ease: EASE };

export function LiveBids({ slug, onAll, rows = 3, scroll = false, watch }: { slug: string; onAll: () => void; rows?: number; scroll?: boolean; watch?: { on: boolean; toggle: () => void } }) {
  const l = useLive(slug);
  const now = useNow();
  const list = [...l.bids].reverse();
  const bidders = new Set(l.bids.map((b) => b.by)).size;
  const shown = scroll ? list : list.slice(0, rows);

  // Scrolling the list: it never moves under you. A new bid while you're down the list keeps your
  // place and shows a pill; tap it to glide back up to the newest.
  const box = useRef<HTMLUListElement>(null);
  const [fresh, setFresh] = useState(0);
  const [atTop, setAtTop] = useState(true);
  const count = list.length;
  const seen = useRef(count);
  const homing = useRef(false);
  // Whatever grows above the place you're reading (a new bid, one still opening) moves the list
  // down by exactly that much before the frame is drawn, so what you read stays put.
  const keep = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    const el = box.current;
    const added = count - seen.current;
    seen.current = count;
    if (!el || !scroll) return;
    keep.current();
    if (added > 0 && el.scrollTop > 4 && !homing.current) setFresh((n) => n + added);
  }, [count, scroll]);
  useEffect(() => {
    const el = box.current;
    if (!el || !scroll) return;
    const sizes = new WeakMap<Element, number>();
    keep.current = () => {
      const hold = el.scrollTop > 4 && !homing.current;
      const origin = el.getBoundingClientRect().top - el.scrollTop;
      let shift = 0;
      for (const li of el.children) {
        const h = (li as HTMLElement).offsetHeight;
        const was = sizes.get(li) ?? 0;
        sizes.set(li, h);
        if (hold && h !== was && li.getBoundingClientRect().top - origin < el.scrollTop) shift += h - was;
      }
      if (shift) el.scrollTop += shift;
    };
    keep.current();
    const onScroll = () => {
      const top = el.scrollTop <= 4;
      setAtTop(top);
      if (top) { setFresh(0); homing.current = false; }
    };
    // Your own scrolling takes over from a glide to the top.
    const takeOver = () => { homing.current = false; };
    const ro = new ResizeObserver(() => keep.current());
    const rows = () => { for (const li of el.children) ro.observe(li, { box: 'border-box' }); };
    rows();
    const mo = new MutationObserver(rows);
    mo.observe(el, { childList: true });
    el.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('wheel', takeOver, { passive: true });
    el.addEventListener('touchstart', takeOver, { passive: true });
    return () => { keep.current = () => {}; ro.disconnect(); mo.disconnect(); el.removeEventListener('scroll', onScroll); el.removeEventListener('wheel', takeOver); el.removeEventListener('touchstart', takeOver); };
  }, [scroll]);
  const toTop = () => { sfx.tap(); homing.current = true; box.current?.scrollTo({ top: 0, behavior: 'smooth' }); setFresh(0); };

  return (
    <section className={`live-bids ${scroll ? 'is-scroll' : ''}`} aria-label="Live bids">
      <div className="ticker-head">
        <span className="live"><i aria-hidden />{l.phase === 'live' ? 'Live' : 'Closed'}</span>
        {watch ? (
          // Tap "watching" to watch this car too: the eye fills and the count takes you in.
          <span className="ticker-meta">
            {bidders} bidders ·
            <button type="button" className={`watch-toggle ${watch.on ? 'on' : ''}`} onClick={watch.toggle} aria-pressed={watch.on} title={watch.on ? 'You’re watching this car' : 'Watch this car'}>
              <Eye size={12} aria-hidden /> <Rolling value={l.watching + (watch.on ? 1 : 0)} format={plain} /> watching
            </button>
          </span>
        ) : (
          <span className="ticker-meta">{bidders} bidders · <Eye size={12} aria-hidden /> <Rolling value={l.watching} format={plain} /> watching</span>
        )}
      </div>
      <div className="ticker-wrap">
        <ul className="ticker-list" aria-live="polite" ref={box} tabIndex={scroll ? 0 : undefined} aria-label={scroll ? `All ${count} bids` : undefined}>
          <AnimatePresence initial={false}>
            {shown.map((b, i) => <Row key={b.id} b={b} top={i === 0} now={now} still={scroll && !atTop} />)}
          </AnimatePresence>
        </ul>
        <AnimatePresence>
          {scroll && fresh > 0 && (
            <motion.button
              type="button"
              className="new-bids"
              onClick={toTop}
              initial={{ opacity: 0, y: -8, x: '-50%' }}
              animate={{ opacity: 1, y: 0, x: '-50%' }}
              exit={{ opacity: 0, y: -6, x: '-50%', transition: { duration: 0.18 } }}
              transition={softSpring}
            >
              <ArrowUp size={13} aria-hidden /> {fresh} new {fresh === 1 ? 'bid' : 'bids'}
            </motion.button>
          )}
        </AnimatePresence>
      </div>
      {!scroll && list.length > rows && <button type="button" className="link-btn ticker-all" onClick={onAll}>All {list.length} bids</button>}
    </section>
  );
}

/** The live bids folded into one line, for the buy bar on a phone. Tap for all of them. */
export function LatestBid({ slug, onAll }: { slug: string; onAll: () => void }) {
  const l = useLive(slug);
  const now = useNow();
  const b = l.bids[l.bids.length - 1];
  if (!b) return null;
  return (
    <button type="button" className="latest" onClick={onAll} aria-label="See all bids">
      <span className="live"><i aria-hidden /></span>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={b.id} className="latest-text" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={softSpring}>
          <strong>{who(b)}</strong> bid {usd(b.amount)}
        </motion.span>
      </AnimatePresence>
      <span className="latest-when">{ago(b.at, now)}</span>
    </button>
  );
}

/** Every bid, newest first, in a sheet. */
export function BidHistory({ slug, onClose }: { slug: string; onClose: () => void }) {
  const l = useLive(slug);
  const now = useNow();
  const list = [...l.bids].reverse();
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    document.documentElement.classList.add('lock');
    return () => { window.removeEventListener('keydown', k); document.documentElement.classList.remove('lock'); };
  }, [onClose]);
  return (
    <>
      <motion.div className="scrim" style={{ zIndex: 70 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={softSpring} onClick={onClose} />
      <motion.div className="sheet" role="dialog" aria-modal="true" aria-label="All bids" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 0.5, ease: [0.65, 0, 0.35, 1] }}>
        <div className="sheet-head">
          <div>
            <strong>{list.length} bids</strong>
            <span className="fine">{new Set(l.bids.map((b) => b.by)).size} bidders · {l.watching} watching</span>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        <ul className="ticker-list sheet-list">
          <AnimatePresence initial={false}>
            {list.map((b, i) => <Row key={b.id} b={b} top={i === 0} now={now} />)}
          </AnimatePresence>
        </ul>
      </motion.div>
    </>
  );
}
