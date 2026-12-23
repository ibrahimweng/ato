// When an auction you bid on closes: a calm "It's yours", or a short "Sold to someone else".

import { motion } from 'motion/react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { lotBySlug } from '../data/lots';
import { rival } from '../data/people';
import { lotName, photoUrl } from '../data/types';
import { useLive } from '../lib/auction';
import { fees, total, usd } from '../lib/money';
import { EASE, softSpring } from './Bits';

export function Result({ slug, onReplay, onClose, onBrowse }: { slug: string; onReplay: () => void; onClose: () => void; onBrowse: () => void }) {
  const lot = lotBySlug(slug)!;
  const s = useLive(slug);
  const won = s.phase === 'won';
  const winner = won ? 'you' : s.leader ?? 'r5512';
  const hold = s.you.held;
  const name = lotName(lot);

  return (
    <motion.div className="result-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={softSpring}>
      <motion.div className={`result card ${won ? 'won' : 'lost'}`} role="dialog" aria-modal="true" aria-labelledby="result-h" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} transition={{ ...softSpring, delay: 0.05 }}>
        <div className="result-hero">
          <img src={photoUrl(lot.photos[0], 'm')} alt="" />
          <span className="result-mark" aria-hidden>
            {won ? (
              <svg viewBox="0 0 48 48" width="48" height="48"><circle cx="24" cy="24" r="22" /><motion.path d="M14 24.5 L21 31 L34 17" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.35, duration: 0.5, ease: EASE }} /></svg>
            ) : (
              <svg viewBox="0 0 48 48" width="48" height="48"><circle cx="24" cy="24" r="22" /><path d="M16 24 H32" /></svg>
            )}
          </span>
        </div>

        <div className="result-body">
          <span className="eyebrow">Lot {lot.number} · {won ? 'Sold to you' : 'Auction closed'}</span>
          <h2 id="result-h">{won ? 'It’s yours.' : `Sold for ${usd(s.current)}`}</h2>
          <p className="result-sub">
            {won
              ? `The ${name} for ${usd(s.current)}, after ${s.bids.length} bids. Time to get to work.`
              : `${rival(winner).name} took the ${name}. Your hold is back in your wallet. There are more cars live right now.`}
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
                <li><strong>Collect in {lot.city}</strong><span>{lot.runs === 'Runs and drives' ? 'Drive it or trailer it' : 'Bring a tow truck or trailer'}</span></li>
                <li><strong>Title in the mail</strong><span>{lot.title} title within 10 days</span></li>
              </ol>
            </>
          )}

          <div className="result-actions">
            {won ? <button type="button" className="btn btn-primary" onClick={onClose}>Done</button>
              : <button type="button" className="btn btn-primary" onClick={onBrowse}>See live cars <ArrowRight size={15} /></button>}
            <button type="button" className="btn btn-quiet" onClick={onReplay}><RotateCcw size={15} /> Run the demo again</button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
