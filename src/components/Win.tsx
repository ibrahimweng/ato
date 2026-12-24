// You won. The screen goes dark, a solar glow runs out along its rounded edges with a slight
// ripple that settles, small glowing dots drift up, and an orb turns into a check.
// Then the price, and one clear next step: pay into escrow.

import { useEffect, useMemo, useRef } from 'react';
import { motion } from 'motion/react';
import { Lock } from 'lucide-react';
import { lotBySlug } from '../data/lots';
import { lotName, photoUrl } from '../data/types';
import { available, canPay, leftToPay, payEscrow, useAuction } from '../lib/auction';
import { total, usd } from '../lib/money';
import { openOrder } from '../lib/sheets';
import { EASE, EASE_OUT } from './Bits';
import { openWallet } from './Chrome';
import { Sticker } from './Stickers';

const rise = (d: number) => ({ initial: { opacity: 0, y: 14, filter: 'blur(6px)' }, animate: { opacity: 1, y: 0, filter: 'blur(0px)' }, transition: { duration: 0.8, ease: EASE_OUT, delay: d } });

export function WinScreen({ slug, onClose }: { slug: string; onClose: () => void }) {
  const st = useAuction();
  const lot = lotBySlug(slug)!;
  const l = st.lots[slug];
  const left = leftToPay(st, slug);
  const can = canPay(st, slug);
  const short = Math.max(0, left - available(st));
  const all = total(l.current);

  // The ripple: the glow comes out warped and settles flat over 1.8 seconds.
  const warp = useRef<SVGFEDisplacementMapElement>(null);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { warp.current?.setAttribute('scale', '0'); return; }
    let raf = 0;
    const t0 = performance.now();
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / 1800);
      warp.current?.setAttribute('scale', String(64 * Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);

  // Glowing dots, each with its own size, lane, speed and drift.
  const dots = useMemo(() => Array.from({ length: 26 }, (_, i) => {
    const r = (n: number) => { const x = Math.sin((i + 1) * 9301 + n * 49297) * 233280; return x - Math.floor(x); };
    return { x: `${4 + r(1) * 92}%`, s: `${2 + r(2) * 5}px`, d: `${8 + r(3) * 9}s`, dl: `${-r(4) * 14}s`, dx: `${(r(5) - 0.5) * 80}px`, o: (0.35 + r(6) * 0.6).toFixed(2), soft: r(7) > 0.6 };
  }), []);

  const pay = () => {
    if (payEscrow(slug)) { onClose(); setTimeout(() => openOrder(slug), 260); }
  };

  return (
    <motion.div className="win" role="dialog" aria-modal="true" aria-labelledby="win-h" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.45, ease: EASE } }} transition={{ duration: 0.6, ease: EASE_OUT }}>
      <svg className="win-defs" width="0" height="0" aria-hidden>
        <filter id="win-warp" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.008 0.016" numOctaves="2" seed="11" />
          <feDisplacementMap ref={warp} in="SourceGraphic" scale="64" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div className="win-glow" aria-hidden>
        <i className="edge" />
        <i className="run" />
        <i className="floor" />
      </div>
      <div className="win-dots" aria-hidden>
        {dots.map((d, i) => <i key={i} className={d.soft ? 'soft' : ''} style={{ '--x': d.x, '--s': d.s, '--d': d.d, '--dl': d.dl, '--dx': d.dx, '--o': d.o } as React.CSSProperties} />)}
      </div>

      <div className="win-body">
        <motion.div className="win-orb" initial={{ scale: 0.3, opacity: 0, filter: 'blur(14px)' }} animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }} transition={{ duration: 0.9, ease: EASE_OUT, delay: 0.25 }}>
          <svg viewBox="0 0 48 48" width="42" height="42" aria-hidden>
            <motion.path d="M13 24.5 L21 32 L35 16" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.55, ease: EASE, delay: 0.95 }} />
          </svg>
        </motion.div>
        <motion.span className="win-eyebrow" {...rise(1.05)}>Lot {lot.number} · Sold to you</motion.span>
        <motion.h2 id="win-h" {...rise(1.15)}>It’s yours.</motion.h2>
        <motion.div className="win-car" {...rise(1.25)}>
          <img src={photoUrl(lot.photos[0], 's')} alt="" />
          <span><strong>{lotName(lot)}</strong><small>{usd(l.current)} · {l.bids.length} bids · {lot.city}, {lot.state}</small></span>
        </motion.div>

        <motion.dl className="win-sum" {...rise(1.35)}>
          <div><dt>Total with fees</dt><dd>{usd(all)}</dd></div>
          {l.you.held > 0 && <div><dt>Already held from your wallet</dt><dd>−{usd(l.you.held)}</dd></div>}
          <div className="sum"><dt>Left to pay</dt><dd>{usd(left)}</dd></div>
        </motion.dl>

        <motion.div className="win-actions" {...rise(1.45)}>
          {can ? (
            <button type="button" className="btn btn-solar btn-lg" onClick={pay}>Pay {usd(left)} into escrow</button>
          ) : (
            <button type="button" className="btn btn-solar btn-lg" onClick={() => { onClose(); setTimeout(() => openWallet('in', short), 300); }}>Add {usd(short)} to pay</button>
          )}
          <button type="button" className="btn btn-dark btn-lg" onClick={onClose}>Later</button>
        </motion.div>
        <motion.p className="win-note" {...rise(1.55)}>
          <Lock size={13} aria-hidden /> Your money waits in escrow on Solana. The seller is paid only once the car is with you. Pay within 2 days.
        </motion.p>
      </div>

      <motion.div className="win-sticker a" initial={{ opacity: 0, scale: 0.4, rotate: -30 }} animate={{ opacity: 1, scale: 1, rotate: -10 }} transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 1.7 }} aria-hidden>
        <Sticker name="fix" size={132} />
      </motion.div>
      <motion.div className="win-sticker b" initial={{ opacity: 0, scale: 0.4, rotate: 24 }} animate={{ opacity: 1, scale: 1, rotate: 7 }} transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 1.9 }} aria-hidden>
        <Sticker name="beaten" size={190} />
      </motion.div>
    </motion.div>
  );
}
