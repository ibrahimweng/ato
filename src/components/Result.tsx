import { useEffect } from 'react';
import { motion } from 'motion/react';
import { Check, RotateCcw, Truck, Wallet } from 'lucide-react';
import { LOT, rival } from '../data/lot';
import { useAuction } from '../lib/auction';
import { celebrate } from '../lib/confetti';
import { fees, total, usd } from '../lib/money';
import { sfx } from '../lib/sound';
import { toast } from './Chrome';

/** Three business days from now, for the payment deadline. */
function payBy() {
  const d = new Date();
  let left = 3;
  while (left > 0) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) left--; }
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

const pop = { type: 'spring', stiffness: 380, damping: 24 } as const;

export function Result({ onReplay }: { onReplay: () => void }) {
  const a = useAuction();
  const won = a.phase === 'won';
  useEffect(() => { if (won) celebrate(); }, [won]);
  const price = a.current;
  const due = total(price) - a.you.held;
  const winner = a.leader && a.leader !== 'you' ? rival(a.leader) : null;

  const stamp = (
    <div className="result-photo">
      <img src="/car/side-640.jpg" alt="" />
      <motion.div className={`stamp ${won ? 'stamp-won' : 'stamp-lost'}`} initial={{ scale: 2.4, rotate: -30, opacity: 0 }} animate={{ scale: 1, rotate: -9, opacity: 1 }} transition={{ type: 'spring', stiffness: 520, damping: 13, delay: 0.3 }}>
        {won ? 'Sold!' : 'So close!'}
      </motion.div>
    </div>
  );

  return (
    <motion.div className={`result ${won ? 'is-won' : 'is-lost'}`} role="dialog" aria-modal="true" aria-labelledby="result-title" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className={`result-card ${won ? 'is-wide' : ''}`} initial={{ y: 80, scale: 0.9, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ ...pop, delay: 0.05 }}>
        {won ? (
          <>
            <div className="result-intro">
              {stamp}
              <h2 id="result-title">It's yours!</h2>
              <p className="result-lead">You won the {LOT.title} for <b>{usd(price)}</b>.</p>
            </div>
            <div className="result-details">
              <ul className="fee-list static receipt">
                <li><span>Winning bid</span><b>{usd(price)}</b></li>
                {fees(price).map((f) => <li key={f.label}><span>{f.label}</span><b>{usd(f.amount)}</b></li>)}
                <li className="receipt-credit"><span><Wallet size={14} /> Your hold goes toward it</span><b>−{usd(a.you.held)}</b></li>
                <li className="fee-sum"><span>Left to pay</span><b>{usd(due)}</b></li>
              </ul>
              <div className="deadline">Pay by <b>{payBy()}, 5:00 PM</b>. After that, the hold is kept as a late fee.</div>
              <ol className="steps">
                <li><span>1</span>Pay online with a card or bank transfer</li>
                <li><span>2</span>Get your gate pass by email</li>
                <li><span>3</span><Truck size={15} /> Pick it up in {LOT.yard}, or ship it from $480</li>
              </ol>
              <div className="result-actions">
                <motion.button type="button" className="btn btn-primary" whileTap={{ scale: 0.95 }} onClick={() => { sfx.tap(); toast('No real payments in this prototype'); }}>Pay {usd(due)}</motion.button>
                <motion.button type="button" className="btn btn-secondary" whileTap={{ scale: 0.95 }} onClick={() => { sfx.tap(); onReplay(); }}><RotateCcw size={16} /> Replay</motion.button>
              </div>
            </div>
          </>
        ) : (
          <>
            {stamp}
            <h2 id="result-title">{a.you.bids > 0 ? 'Someone beat you to it' : 'This one got away'}</h2>
            <p className="result-lead">{winner ? `${winner.name} from ${winner.city}` : 'Another bidder'} won it for <b>{usd(price)}</b>.</p>
            {a.released && a.released.amount > 0 && (
              <motion.div className="released-big" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...pop, delay: 0.45 }}>
                <span className="released-icon"><Check size={18} strokeWidth={3} /></span>
                <span>Your <b>{usd(a.released.amount)}</b> hold is back in your wallet. You paid nothing.</span>
              </motion.div>
            )}
            <p className="muted">{a.you.bids > 0 ? <>Next time, try <b>Set a max</b> and Ato will keep bidding for you, only as much as it takes.</> : <>Next time, tap <b>Bid</b> before the clock runs out. A late bid resets it to 20 seconds.</>}</p>
            <div className="result-actions">
              <motion.button type="button" className="btn btn-primary" whileTap={{ scale: 0.95 }} onClick={() => { sfx.tap(); onReplay(); }}><RotateCcw size={16} /> Try again</motion.button>
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}
