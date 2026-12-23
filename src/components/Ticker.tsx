// The live bids beside the car. Small, always on screen, always moving:
// times count up every second, new bids slide in, the watcher count drifts.

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Eye } from 'lucide-react';
import { rival } from '../data/lot';
import { useAuction, type Bid } from '../lib/auction';
import { usd } from '../lib/money';
import { Avatar, Rolling, softSpring } from './Bits';

const plain = (n: number) => String(n);

function since(at: number, now: number) {
  const s = Math.max(0, Math.floor((now - at) / 1000));
  if (s < 3) return 'now';
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h`;
}

const who = (b: Bid) => (b.by === 'you' ? (b.auto ? 'You · auto' : 'You') : rival(b.by).name);

export function Ticker() {
  const s = useAuction();
  const [all, setAll] = useState(false);
  const list = [...s.bids].reverse();
  const shown = list.slice(0, all ? 8 : 3);
  const bidders = new Set(s.bids.map((b) => b.by)).size;
  return (
    <aside className="ticker" aria-label="Live bids">
      <div className="ticker-head">
        <span className="live"><i aria-hidden />Live</span>
        <span className="ticker-meta">{s.bids.length} bids · {bidders} bidders</span>
      </div>
      <ul className="ticker-list" aria-live="polite">
        <AnimatePresence initial={false}>
          {shown.map((b, i) => (
            <motion.li
              key={b.id}
              layout="position"
              className={`${b.by === 'you' ? 'mine' : ''} ${i === 0 ? 'top' : ''}`}
              initial={{ opacity: 0, y: -14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              transition={softSpring}
            >
              <Avatar by={b.by} size={22} />
              <span className="t-who">{who(b)}</span>
              <span className="t-when">{since(b.at, s.now)}</span>
              <span className="t-amt">{usd(b.amount)}</span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <div className="ticker-foot">
        <span className="watching"><Eye size={13} aria-hidden /><Rolling value={s.watching} format={plain} /> watching</span>
        {list.length > 3 && <button type="button" className="link-btn" onClick={() => setAll((v) => !v)}>{all ? 'Less' : `All ${list.length}`}</button>}
      </div>
    </aside>
  );
}

/** The ticker folded into one line, for the buy bar on smaller screens. */
export function LatestBid() {
  const s = useAuction();
  const b = s.bids[s.bids.length - 1];
  if (!b) return null;
  return (
    <div className="latest" aria-live="polite">
      <span className="live"><i aria-hidden /></span>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={b.id} className="latest-text" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={softSpring}>
          <strong>{who(b)}</strong> bid {usd(b.amount)}
        </motion.span>
      </AnimatePresence>
      <span className="latest-when">{since(b.at, s.now)}{since(b.at, s.now) === 'now' ? '' : ' ago'}</span>
    </div>
  );
}
