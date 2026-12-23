// The top bar: the logo, the cars you're watching, a quiet wallet that drops down, and replay.

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowDownLeft, ArrowUpRight, Bookmark, ChevronDown, RotateCcw, ShieldCheck, Wallet, X } from 'lucide-react';
import { WALLET, WALLET_HISTORY } from '../data/people';
import { available, heldTotal, useAuction } from '../lib/auction';
import { ago } from '../lib/hooks';
import { buyingPower, usd } from '../lib/money';
import { onLink, useRoute } from '../lib/router';
import { sfx } from '../lib/sound';
import { Rolling, softSpring } from './Bits';

export function Logo() {
  return (
    <span className="logo" aria-label="Ato">
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
        <circle cx="11" cy="11" r="10.5" fill="var(--ink)" />
        <path d="M6.5 14.5 L11 6 L15.5 14.5" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      ato
    </span>
  );
}

function WalletMenu() {
  const s = useAuction();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const held = heldTotal(s);
  const free = available(s);
  const live = [...s.ledger].reverse();

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('pointerdown', away);
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('pointerdown', away); window.removeEventListener('keydown', key); };
  }, [open]);

  return (
    <div className="wallet" ref={ref}>
      <button type="button" className={`wallet-btn ${open ? 'on' : ''}`} onClick={() => { sfx.tap(); setOpen((v) => !v); }} aria-expanded={open} aria-haspopup="dialog">
        <Wallet size={15} aria-hidden />
        <Rolling value={free} className="wallet-amt" />
        {held > 0 && <span className="wallet-held-dot" aria-label="Some money is held for a bid" />}
        <ChevronDown size={14} className={`chev ${open ? 'flip' : ''}`} aria-hidden />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            className="wallet-pop"
            role="dialog"
            aria-label="Wallet"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4, transition: { duration: 0.16 } }}
            transition={softSpring}
          >
            <div className="wallet-top">
              <span className="eyebrow">Available</span>
              <button type="button" className="icon-btn ghost" onClick={() => setOpen(false)} aria-label="Close"><X size={15} /></button>
            </div>
            <Rolling value={free} className="amount-lg" />
            <dl className="wallet-lines">
              <div><dt>Held for your bids</dt><dd>{usd(held)}</dd></div>
              <div><dt>You can bid up to</dt><dd>{usd(buyingPower(free))}</dd></div>
            </dl>
            <span className="eyebrow wallet-recent">Recent</span>
            <ul className="wallet-list">
              <AnimatePresence initial={false}>
                {live.map((e) => (
                  <motion.li key={e.id} layout="position" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={softSpring}>
                    <span className={`tx-mark ${e.amount < 0 ? 'out' : 'in'}`} aria-hidden>{e.amount < 0 ? <ArrowUpRight size={13} /> : <ArrowDownLeft size={13} />}</span>
                    <span className="tx-main"><strong>{e.label}</strong><small>{e.sub}</small></span>
                    <span className="tx-side"><strong className={e.amount > 0 ? 'good' : ''}>{e.amount > 0 ? '+' : '−'}{usd(Math.abs(e.amount))}</strong><small>{ago(e.at, s.now)}</small></span>
                  </motion.li>
                ))}
              </AnimatePresence>
              {WALLET_HISTORY.map((e) => (
                <li key={e.id}>
                  <span className={`tx-mark ${e.amount < 0 ? 'out' : 'in'}`} aria-hidden>{e.amount < 0 ? <ArrowUpRight size={13} /> : <ArrowDownLeft size={13} />}</span>
                  <span className="tx-main"><strong>{e.label}</strong><small>{e.sub}</small></span>
                  <span className="tx-side"><strong className={e.amount > 0 ? 'good' : ''}>{e.amount > 0 ? '+' : '−'}{usd(Math.abs(e.amount))}</strong><small>{e.ago}</small></span>
                </li>
              ))}
            </ul>
            <p className="wallet-trust"><ShieldCheck size={14} aria-hidden /> Ato holds 10% of a bid. It comes back the moment you’re outbid. Wallet {usd(WALLET)}.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function TopBar({ onReplay, onWatching }: { onReplay: () => void; onWatching: () => void }) {
  const [scrolled, setScrolled] = useState(false);
  const route = useRoute();
  const watch = useAuction().watch.length;
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 4);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <header className={`topbar ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="topbar-inner">
        <a href="/" className="logo-link" onClick={(e) => onLink(e, '/')}><Logo /></a>
        {route.name === 'capture' ? (
          <div className="top-actions">
            <span className="top-mode">Capture</span>
            <a href="/" className="btn btn-quiet btn-sm" onClick={(e) => onLink(e, '/')}>Back to the cars</a>
          </div>
        ) : (
          <div className="top-actions">
            <button type="button" className="watch-btn" onClick={() => { sfx.tap(); onWatching(); }} aria-label={`Watching ${watch} cars`}>
              <Bookmark size={15} aria-hidden /><span className="watch-label">Watching</span>
              <AnimatePresence initial={false}>{watch > 0 && <motion.span key="n" className="watch-n" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} transition={softSpring}>{watch}</motion.span>}</AnimatePresence>
            </button>
            <WalletMenu />
            <button type="button" className="icon-btn" onClick={() => { sfx.tap(); onReplay(); }} aria-label="Start the demo again" title="Start the demo again">
              <RotateCcw size={16} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
