import { motion } from 'motion/react';
import { RotateCcw } from 'lucide-react';
import { LOT, rival, photoSrc } from '../data/lot';
import { useAuction } from '../lib/auction';
import { fees, total, usd } from '../lib/money';
import { spring } from './Bits';

export function Result({ onReplay, onClose }: { onReplay: () => void; onClose: () => void }) {
  const s = useAuction();
  const won = s.phase === 'won';
  const winner = won ? 'you' : s.leader ?? 'bear';
  const hold = s.you.held;

  return (
    <motion.div className="result-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className={`result card ${won ? 'won' : 'lost'}`} role="dialog" aria-modal="true" aria-labelledby="result-h" initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12 }} transition={{ ...spring, delay: 0.05 }}>
        <div className="result-hero">
          <img src={photoSrc('rear34')} alt="" />
          <span className="result-mark" aria-hidden>
            {won ? (
              <svg viewBox="0 0 48 48" width="48" height="48"><circle cx="24" cy="24" r="22" /><motion.path d="M14 24.5 L21 31 L34 17" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.35, duration: 0.45, ease: 'easeOut' }} /></svg>
            ) : (
              <svg viewBox="0 0 48 48" width="48" height="48"><circle cx="24" cy="24" r="22" /><path d="M16 24 H32" /></svg>
            )}
          </span>
        </div>

        <div className="result-body">
          <span className="eyebrow">Lot {LOT.number} · {won ? 'Sold to you' : 'Auction closed'}</span>
          <h2 id="result-h">{won ? 'It’s yours.' : `Sold for ${usd(s.current)}`}</h2>
          <p className="result-sub">
            {won
              ? `The ${LOT.title} for ${usd(s.current)}, after ${s.bids.length} bids. Time to get to work.`
              : `${rival(winner).name} took it.${s.you.bids ? ' Your hold is back in your wallet.' : ''} New cars go live every morning.`}
          </p>

          {won && (
            <>
              <ul className="calc receipt">
                <li><span>Winning bid</span><span>{usd(s.current)}</span></li>
                {fees(s.current).map((f) => <li key={f.label}><span>{f.label}</span><span>{usd(f.amount)}</span></li>)}
                <li className="sum"><span>Total</span><span>{usd(total(s.current))}</span></li>
                {hold > 0 && <li className="muted"><span>Already held from your wallet</span><span>−{usd(hold)}</span></li>}
                {hold > 0 && <li className="sum"><span>Left to pay</span><span>{usd(total(s.current) - hold)}</span></li>}
              </ul>
              <ol className="next">
                <li><strong>Pay by Friday</strong><span>Bank transfer or card, 2 business days</span></li>
                <li><strong>Collect in {LOT.yard.split(',')[0]}</strong><span>Bring a tow truck or trailer</span></li>
                <li><strong>Title in the mail</strong><span>Salvage title within 10 days</span></li>
              </ol>
            </>
          )}

          <div className="result-actions">
            {won && <button type="button" className="btn btn-primary" onClick={onClose}>Done</button>}
            <button type="button" className={`btn ${won ? 'btn-quiet' : 'btn-primary'}`} onClick={onReplay}><RotateCcw size={15} /> Run the demo again</button>
            {!won && <button type="button" className="btn btn-quiet" onClick={onClose}>Back to the car</button>}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
