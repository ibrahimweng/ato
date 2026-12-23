// Bidding: one slim bar stuck to the bottom of the screen with the price, the clock and
// the button side by side. "Place a bid" grows the bar into the editor, in place.

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, Minus, Plus, X } from 'lucide-react';
import { WALLET } from '../data/lot';
import { dismiss, getAuction, placeBid, useAuction, type Notice } from '../lib/auction';
import { buyingPower, fees, holdFor, increment, nextBid, total, usd } from '../lib/money';
import { sfx } from '../lib/sound';
import { Countdown, Rolling, StandingLine, glide, spring, type Standing } from './Bits';
import { LatestBid } from './Ticker';

function useStanding(): Standing {
  const s = useAuction();
  return s.leader === 'you' ? 'winning' : s.you.bids > 0 ? 'outbid' : 'none';
}

/* ---------- hold to confirm ---------- */

export function HoldButton({ label, onDone, disabled, ms = 650 }: { label: string; onDone: () => void; disabled?: boolean; ms?: number }) {
  const [p, setP] = useState(0);
  const raf = useRef(0);
  const start = useRef(0);
  const lastTick = useRef(0);
  const done = useRef(false);

  const stop = () => { cancelAnimationFrame(raf.current); if (!done.current) setP(0); };
  const begin = () => {
    if (disabled) return;
    done.current = false;
    start.current = performance.now();
    lastTick.current = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start.current) / ms);
      setP(k);
      if (k - lastTick.current > 0.24) { lastTick.current = k; sfx.holdTick(k); }
      if (k >= 1) { done.current = true; onDone(); setTimeout(() => setP(0), 400); return; }
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  return (
    <button
      type="button"
      className="btn btn-primary btn-lg btn-hold"
      disabled={disabled}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); begin(); }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); begin(); } }}
      onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') stop(); }}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={`${label}. Press and hold to confirm.`}
    >
      <span className="hold-fill" style={{ transform: `scaleX(${p})` }} aria-hidden />
      <span className="btn-label">{p > 0 && p < 1 ? 'Keep holding…' : label}</span>
    </button>
  );
}

/* ---------- the editor the bar grows into ---------- */

type EditorProps = { initial: { amount: number; mode: 'once' | 'max' }; onPlaced: () => void };

function BidEditor({ initial, onPlaced }: EditorProps) {
  const s = useAuction();
  const leading = s.leader === 'you';
  const min = nextBid(s.current);
  const [mode, setMode] = useState<'once' | 'max'>(initial.mode);
  const [amount, setAmount] = useState(Math.max(min, initial.amount));
  const [moved, setMoved] = useState(false);
  const [showFees, setShowFees] = useState(false);
  const [missed, setMissed] = useState<number | null>(null);
  const power = buyingPower(WALLET);

  // If someone bids while you're choosing, keep your amount valid and say so.
  useEffect(() => {
    if (amount < min) { setAmount(min); setMoved(true); const t = setTimeout(() => setMoved(false), 2600); return () => clearTimeout(t); }
  }, [min, amount]);

  const step = increment(amount);
  const over = amount > power;
  const quick = [{ l: `Next ${usd(min)}`, v: min }, { l: '+$500', v: amount + 500 }, { l: '+$1,000', v: amount + 1000 }];

  return (
    <motion.div className="editor" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { ...spring, delay: 0.06 } }} exit={{ opacity: 0, transition: { duration: 0.1 } }}>
      <div className="stepper">
        <button type="button" className="step-btn" onClick={() => { sfx.tap(); setAmount((a) => Math.max(min, a - increment(a - 1))); }} disabled={amount <= min} aria-label={`Lower by ${usd(step)}`}><Minus size={18} /></button>
        <div className="step-value">
          <span className="eyebrow">{mode === 'max' ? 'Your max' : 'Your bid'}</span>
          <Rolling value={amount} className="amount-lg" />
          <AnimatePresence>{moved && <motion.span className="step-note" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>Price moved, updated</motion.span>}</AnimatePresence>
        </div>
        <button type="button" className="step-btn" onClick={() => { sfx.tap(); setAmount((a) => a + increment(a)); }} aria-label={`Raise by ${usd(step)}`}><Plus size={18} /></button>
      </div>

      <div className="chips" role="group" aria-label="Quick amounts">
        {quick.map((c) => (
          <button key={c.l} type="button" className={`chip ${c.v === amount ? 'on' : ''}`} onClick={() => { sfx.tap(); setAmount(c.v); }}>{c.l}</button>
        ))}
      </div>

      <div className="seg" role="radiogroup" aria-label="Bid type">
        {(['once', 'max'] as const).map((m) => (
          <button key={m} type="button" role="radio" aria-checked={mode === m} className={mode === m ? 'on' : ''} onClick={() => { sfx.tap(); setMode(m); }}>
            {mode === m && <motion.span layoutId="bid-mode-pill" className="seg-pill" transition={spring} />}
            <span>{m === 'once' ? 'Bid this amount' : 'Set a max'}</span>
          </button>
        ))}
      </div>
      <p className="hint">{mode === 'max' ? 'Ato bids for you, one step at a time, only as high as it needs to.' : leading ? 'You’re ahead. This raises your bid.' : 'One bid at this price. You can raise it any time.'}</p>

      <div className="editor-lines">
        <button type="button" className="line line-btn" onClick={() => setShowFees((v) => !v)} aria-expanded={showFees}>
          <span>You pay, with fees</span>
          <strong>{usd(total(amount))} <ChevronDown size={14} className={showFees ? 'flip' : ''} /></strong>
        </button>
        <AnimatePresence initial={false}>
          {showFees && (
            <motion.ul className="fee-list" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring}>
              {fees(amount).map((f) => <li key={f.label}><span>{f.label}<small>{f.hint}</small></span><span>{usd(f.amount)}</span></li>)}
            </motion.ul>
          )}
        </AnimatePresence>
        <div className="line muted">
          <span>Held from your wallet<small>Back the moment you’re outbid</small></span>
          <span>{usd(holdFor(amount))}</span>
        </div>
      </div>

      {over
        ? <p className="hint bad">That’s more than you can bid with your wallet ({usd(power)}). Add money to go higher.</p>
        : <>
          <AnimatePresence>
            {missed !== null && (
              <motion.p className="hint missed" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                Someone bid {usd(missed)} first. Nothing was placed. Hold again to bid {usd(amount)}.
              </motion.p>
            )}
          </AnimatePresence>
          <HoldButton label={mode === 'max' ? `Hold to set max ${usd(amount)}` : `Hold to bid ${usd(amount)}`} onDone={() => {
            if (placeBid(amount, mode)) onPlaced();
            else { setMissed(getAuction().current); sfx.outbid(); }
          }} />
        </>}
    </motion.div>
  );
}

/* ---------- the bar ---------- */

export function BuyBar({ showLatest }: { showLatest: boolean }) {
  const s = useAuction();
  const standing = useStanding();
  const [editor, setEditor] = useState<null | { amount: number; mode: 'once' | 'max' }>(null);
  const [placed, setPlaced] = useState(false);
  const live = s.phase === 'live';
  const open = () => { sfx.tap(); setEditor({ amount: nextBid(s.current), mode: s.leader === 'you' ? 'max' : 'once' }); };
  const close = () => { sfx.tap(); setEditor(null); };

  useEffect(() => { if (!live) setEditor(null); }, [live]);
  useEffect(() => {
    if (!editor) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setEditor(null); };
    window.addEventListener('keydown', k);
    document.documentElement.classList.add('bar-open');
    return () => { window.removeEventListener('keydown', k); document.documentElement.classList.remove('bar-open'); };
  }, [editor]);

  const cta = placed ? 'done' : standing;
  const ctaLabel = placed ? <><Check size={18} /> Bid placed</> : standing === 'winning' ? 'Raise my max' : standing === 'outbid' ? `Bid ${usd(nextBid(s.current))}` : 'Place a bid';

  return (
    <>
      <AnimatePresence>
        {editor && <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} />}
      </AnimatePresence>
      <motion.div layout className={`buy-bar is-${standing} ${editor ? 'is-open' : ''}`} transition={glide} style={{ borderRadius: 24 }} role="region" aria-label="Bid on this car">
        <motion.div layout="position" transition={glide} className="bar-main">
          <div className="bar-price">
            <StandingLine standing={standing} bids={s.you.bids} />
            <div className="bar-price-row">
              <Rolling value={s.current} className="amount-md" />
              <span className="bar-sub">{s.bids.length} bids{s.you.max && s.leader === 'you' ? ` · your max ${usd(s.you.max)}` : ''}</span>
            </div>
            {showLatest && !editor && <LatestBid />}
          </div>
          <Countdown endAt={s.endAt} now={s.now} extendedAt={s.extendedAt} />
          {editor ? (
            <button type="button" className="icon-btn bar-close" onClick={close} aria-label="Close"><X size={17} /></button>
          ) : (
            <motion.button type="button" className={`btn btn-primary btn-lg bar-cta ${placed ? 'is-done' : ''}`} onClick={open} whileTap={{ scale: 0.97 }} disabled={!live}>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={cta} className="btn-label" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={spring}>
                  {live ? ctaLabel : 'Auction closed'}
                </motion.span>
              </AnimatePresence>
            </motion.button>
          )}
        </motion.div>
        <AnimatePresence mode="popLayout" initial={false}>
          {editor && <BidEditor key="editor" initial={editor} onPlaced={() => { setEditor(null); setPlaced(true); setTimeout(() => setPlaced(false), 1600); }} />}
        </AnimatePresence>
      </motion.div>
    </>
  );
}

/* ---------- notices: outbid, auto-bid, clock reset ---------- */

export function Notices({ onRebid }: { onRebid: (amount: number) => void }) {
  const s = useAuction();
  return (
    <div className="notices" aria-live="assertive">
      <AnimatePresence initial={false}>
        {s.notices.map((n: Notice) => (
          <motion.div key={n.id} layout className={`notice notice-${n.kind}`} initial={{ opacity: 0, y: -16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.98 }} transition={spring}>
            <span className={`notice-mark mark-${n.kind}`} aria-hidden />
            <div className="notice-text"><strong>{n.title}</strong><span>{n.body}</span></div>
            {n.rebid && s.phase === 'live' ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => { onRebid(Math.max(n.rebid!, nextBid(s.current))); dismiss(n.id); }}>Bid {usd(Math.max(n.rebid, nextBid(s.current)))}</button>
            ) : (
              <button type="button" className="icon-btn ghost" onClick={() => dismiss(n.id)} aria-label="Dismiss"><X size={15} /></button>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
