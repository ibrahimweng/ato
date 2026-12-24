// Live bids. Always moving: times count up, new bids slide in, the watcher count drifts.
// Beside the car on a laptop, fading out at the bottom; one line in the buy bar on a phone.

import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Eye, X } from 'lucide-react';
import { rival } from '../data/people';
import { useLive, useNow, type Bid } from '../lib/auction';
import { ago } from '../lib/hooks';
import { usd } from '../lib/money';
import { Avatar, Rolling, softSpring } from './Bits';

const plain = (n: number) => String(n);
const who = (b: Bid) => (b.by === 'you' ? (b.auto ? 'You · auto' : 'You') : rival(b.by).name);

function Row({ b, top, now }: { b: Bid; top: boolean; now: number }) {
  return (
    <motion.li
      layout="position"
      className={`${b.by === 'you' ? 'mine' : ''} ${top ? 'top' : ''}`}
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.18 } }}
      transition={softSpring}
    >
      <Avatar by={b.by} size={24} />
      <span className="t-who">{who(b)}</span>
      <span className="t-when">{ago(b.at, now)}</span>
      <span className="t-amt">{usd(b.amount)}</span>
    </motion.li>
  );
}

export function LiveBids({ slug, onAll, rows = 3 }: { slug: string; onAll: () => void; rows?: number }) {
  const l = useLive(slug);
  const now = useNow();
  const list = [...l.bids].reverse();
  const bidders = new Set(l.bids.map((b) => b.by)).size;
  return (
    <section className="live-bids" aria-label="Live bids">
      <div className="ticker-head">
        <span className="live"><i aria-hidden />{l.phase === 'live' ? 'Live' : 'Closed'}</span>
        <span className="ticker-meta">{bidders} bidders · <Eye size={12} aria-hidden /> <Rolling value={l.watching} format={plain} /> watching</span>
      </div>
      <ul className="ticker-list" aria-live="polite">
        <AnimatePresence initial={false} mode="popLayout">
          {list.slice(0, rows).map((b, i) => <Row key={b.id} b={b} top={i === 0} now={now} />)}
        </AnimatePresence>
      </ul>
      {list.length > rows && <button type="button" className="link-btn ticker-all" onClick={onAll}>All {list.length} bids</button>}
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
