// Bidding. On a laptop: one row right under the car (price, clock, Place a bid) that
// grows into the bid editor in place. On a phone: a slim bar stuck to the bottom that
// does the same.

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, Minus, Plus, ShieldCheck, X } from 'lucide-react';
import { lotBySlug } from '../data/lots';
import type { Lot } from '../data/types';
import { available, dismiss, getAuction, placeBid, standingOf, useAuction, useLive, useNow, type Notice, type PlaceResult } from '../lib/auction';
import { buyingPower, fees, holdFor, increment, nextBid, total, usd } from '../lib/money';
import { navigate, useRoute } from '../lib/router';
import { sfx } from '../lib/sound';
import { Countdown, Rolling, StandingLine, glide, softSpring, spring } from './Bits';
import { openWallet } from './Chrome';
import { openOrder } from '../lib/sheets';
import { withAccount } from '../lib/account';
import { LatestBid } from './Ticker';

/* ---------- "open the editor for this car": from alerts, anywhere ---------- */

type Intent = { slug: string; amount: number; n: number } | null;
let intent: Intent = null;
const intentSubs = new Set<() => void>();
export function openBid(slug: string, amount: number) {
  intent = { slug, amount, n: (intent?.n ?? 0) + 1 };
  intentSubs.forEach((f) => f());
}
const useIntent = () => useSyncExternalStore((f) => { intentSubs.add(f); return () => { intentSubs.delete(f); }; }, () => intent);
const clearIntent = () => { intent = null; };

/* ---------- hold to confirm ---------- */

// Streaks that shoot out of both ends when a bid goes in: quick, eased, then gone.
const STREAKS = [
  { side: 'r', y: '22%', len: 54, d: 0 }, { side: 'r', y: '50%', len: 78, d: 30, dark: true }, { side: 'r', y: '76%', len: 46, d: 60 },
  { side: 'l', y: '30%', len: 50, d: 20 }, { side: 'l', y: '58%', len: 70, d: 50, dark: true }, { side: 'l', y: '82%', len: 40, d: 80 },
];

/**
 * Press and hold to confirm. Solar fills the button from the left; when it is full,
 * onDone runs right away. If it returns true, the button bursts (a pop, a sheen and
 * streaks), and onAfter runs once the burst has played.
 */
export function HoldButton({ label, onDone, onAfter, disabled, ms = 650 }: { label: string; onDone: () => boolean; onAfter?: () => void; disabled?: boolean; ms?: number }) {
  const [p, setP] = useState(0);
  const [burst, setBurst] = useState(0);
  const raf = useRef(0);
  const start = useRef(0);
  const lastTick = useRef(0);
  const done = useRef(false);
  const after = useRef<number | undefined>(undefined);

  const stop = () => {
    cancelAnimationFrame(raf.current);
    if (done.current) return;
    // Let go early: the fill drains back smoothly instead of vanishing.
    const from = performance.now();
    const p0 = pRef.current;
    const drain = () => {
      const k = Math.max(0, p0 * (1 - (performance.now() - from) / 220));
      setP(k);
      if (k > 0) raf.current = requestAnimationFrame(drain);
    };
    raf.current = requestAnimationFrame(drain);
  };
  const pRef = useRef(0);
  pRef.current = p;
  const begin = () => {
    if (disabled || done.current) return;
    cancelAnimationFrame(raf.current);
    start.current = performance.now() - pRef.current * ms;
    lastTick.current = pRef.current;
    // The clock, not the frame time: a slow frame jumps ahead instead of stalling.
    const step = () => {
      const k = Math.max(0, Math.min(1, (performance.now() - start.current) / ms));
      setP(k);
      if (k - lastTick.current > 0.24) { lastTick.current = k; sfx.holdTick(k); }
      if (k >= 1) {
        done.current = true;
        if (onDone()) {
          setBurst((n) => n + 1);
          after.current = window.setTimeout(() => { onAfter?.(); done.current = false; setP(0); setBurst(0); }, 560);
        } else { done.current = false; setTimeout(() => setP(0), 300); }
        return;
      }
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  };
  useEffect(() => () => { cancelAnimationFrame(raf.current); clearTimeout(after.current); }, []);

  return (
    <div className={`hold-wrap ${burst ? 'is-burst' : ''}`}>
      {burst > 0 && (
        <span className="hold-burst" key={burst} aria-hidden>
          <b />
          {STREAKS.map((x, i) => <i key={i} className={`${x.side}${x.dark ? ' dark' : ''}`} style={{ ['--y' as string]: x.y, ['--len' as string]: `${x.len}px`, ['--d' as string]: `${x.d}ms` }} />)}
        </span>
      )}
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
        style={{ ['--p' as string]: burst ? 1 : p }}
      >
        {/* The same words on both layers, so the solar fill reads as one label changing colour. */}
        <span className="btn-label">{burst ? <><Check size={18} /> Bid in</> : p > 0 ? 'Keep holding…' : label}</span>
        <span className="hold-fill" aria-hidden><span className="btn-label">{burst ? <><Check size={18} /> Bid in</> : p > 0 ? 'Keep holding…' : label}</span></span>
      </button>
    </div>
  );
}

/* ---------- the editor ---------- */

type Draft = { amount: number; mode: 'once' | 'max' };

function BidEditor({ slug, initial, onPlaced }: { slug: string; initial: Draft; onPlaced: () => void }) {
  const l = useLive(slug);
  const s = useAuction();
  const leading = l.leader === 'you';
  const min = nextBid(l.current);
  const [mode, setMode] = useState<'once' | 'max'>(initial.mode);
  const [amount, setAmount] = useState(Math.max(min, initial.amount));
  const [moved, setMoved] = useState(false);
  const [showFees, setShowFees] = useState(false);
  const [problem, setProblem] = useState<null | { kind: PlaceResult; at: number }>(null);
  // What you could bid with your wallet, counting what is already held on this car.
  const power = buyingPower(available(s) + l.you.held);

  // If someone bids while you're choosing, keep your amount valid and say so.
  useEffect(() => {
    if (amount < min) { setAmount(min); setMoved(true); const t = setTimeout(() => setMoved(false), 2600); return () => clearTimeout(t); }
  }, [min, amount]);

  const step = increment(amount);
  const over = amount > power;
  const quick = [{ l: `Next ${usd(min)}`, v: min }, { l: '+$500', v: amount + 500 }, { l: '+$1,000', v: amount + 1000 }];

  return (
    <motion.div className="editor" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: { ...softSpring, delay: 0.12 } }} exit={{ opacity: 0, transition: { duration: 0.14 } }}>
      <div className="stepper">
        <button type="button" className="step-btn" onClick={() => { sfx.tap(); setAmount((a) => Math.max(min, a - increment(a - 1))); }} disabled={amount <= min} aria-label={`Lower by ${usd(step)}`}><Minus size={18} /></button>
        <div className="step-value">
          <span className="eyebrow">{mode === 'max' ? 'Your max' : 'Your bid'}</span>
          <Rolling value={amount} className="amount-lg" />
          <AnimatePresence>{moved && <motion.span className="step-note" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={spring}>Price moved, updated</motion.span>}</AnimatePresence>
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
            {mode === m && <motion.span layoutId={`bid-mode-${slug}`} className="seg-pill" transition={spring} />}
            <span>{m === 'once' ? 'Bid this amount' : 'Set a max'}</span>
          </button>
        ))}
      </div>
      <p className="hint">{mode === 'max' ? 'Ato bids for you, one step at a time, only as high as it needs to.' : leading ? 'You’re ahead. This raises your bid.' : 'One bid at this price. You can raise it any time.'}</p>

      <div className="editor-lines">
        <button type="button" className="line line-btn" onClick={() => setShowFees((v) => !v)} aria-expanded={showFees}>
          <span>You pay, with fees</span>
          <strong>{usd(total(amount))} <ChevronDown size={14} className={`chev ${showFees ? 'flip' : ''}`} /></strong>
        </button>
        <AnimatePresence initial={false}>
          {showFees && (
            <motion.ul className="fee-list" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={softSpring}>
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
        ? <p className="hint bad">That’s more than your wallet covers ({usd(power)}). <button type="button" className="link-btn" onClick={() => openWallet('in')}>Add money</button> to go higher.</p>
        : <>
          <AnimatePresence>
            {problem && (
              <motion.p key={problem.at} className="hint missed" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={softSpring}>
                {problem.kind === 'late' ? `Someone bid ${usd(getAuction().lots[slug].current)} first. Nothing was placed. Hold again to bid ${usd(amount)}.`
                  : problem.kind === 'funds' ? 'Your wallet is holding money for other bids. Lower this bid or add money.'
                    : 'This auction has closed.'}
              </motion.p>
            )}
          </AnimatePresence>
          <HoldButton label={mode === 'max' ? `Hold to set max ${usd(amount)}` : `Hold to bid ${usd(amount)}`} onAfter={onPlaced} onDone={() => {
            const r = placeBid(slug, amount, mode);
            if (r === 'ok') return true;
            setProblem({ kind: r, at: Date.now() }); sfx.outbid();
            return false;
          }} />
        </>}
    </motion.div>
  );
}

/** Shared state for the panel and the bar: is the editor open, did a bid just go in. */
function useBidding(lot: Lot) {
  const l = useLive(lot.slug);
  const standing = standingOf(l);
  const [editor, setEditor] = useState<Draft | null>(null);
  const [placed, setPlaced] = useState(false);
  const live = l.phase === 'live';
  const want = useIntent();
  const open = (amount = nextBid(l.current)) => { sfx.tap(); withAccount('bid', lot.slug, () => setEditor({ amount, mode: l.leader === 'you' ? 'max' : 'once' })); };
  const close = () => { sfx.tap(); setEditor(null); };
  const done = () => { setEditor(null); setPlaced(true); setTimeout(() => setPlaced(false), 1600); };

  useEffect(() => { if (!live) setEditor(null); }, [live]);
  useEffect(() => {
    if (want && want.slug === lot.slug && live) { setEditor({ amount: want.amount, mode: 'once' }); clearIntent(); }
  }, [want, lot.slug, live]);
  useEffect(() => {
    if (!editor) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setEditor(null); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [editor]);

  const cta = placed ? 'done' : standing;
  const ctaLabel = placed ? <><Check size={18} /> Bid placed</> : standing === 'winning' ? 'Raise my max' : standing === 'outbid' ? `Bid ${usd(nextBid(l.current))}` : 'Place a bid';
  const closedLabel = l.phase === 'won' ? 'You won this car' : 'Auction closed';
  // After a win the button follows the car home: pay, track, confirm, review.
  const order = useAuction().orders[lot.slug];
  const orderLabel = !order ? null : ({
    unpaid: 'Pay into escrow', escrow: 'Track your car', pickup: 'Track your car', transit: 'Track your car',
    delivered: 'Check it, pay the seller', released: 'Leave a review', reviewed: 'See the trip',
  } as const)[order.stage];
  return { l, standing, editor, open, close, done, placed, live, cta, ctaLabel, closedLabel, order, orderLabel, slug: lot.slug };
}

function Cta({ b, className }: { b: ReturnType<typeof useBidding>; className: string }) {
  if (b.order && b.orderLabel) {
    const pay = b.order.stage === 'unpaid' || b.order.stage === 'delivered';
    return (
      <motion.button type="button" className={`btn ${pay ? 'btn-solar' : 'btn-primary'} btn-lg ${className}`} onClick={() => { sfx.tap(); openOrder(b.slug); }} whileTap={{ scale: 0.98 }}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={b.orderLabel} className="btn-label" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={spring}>{b.orderLabel}</motion.span>
        </AnimatePresence>
      </motion.button>
    );
  }
  return (
    <motion.button type="button" className={`btn btn-primary btn-lg ${className} ${b.placed ? 'is-done' : ''}`} onClick={() => b.open()} whileTap={{ scale: 0.98 }} disabled={!b.live}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={b.live ? b.cta : 'closed'} className="btn-label" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={spring}>
          {b.live ? b.ctaLabel : b.closedLabel}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}

/* ---------- laptop: the row along the bottom of the car ---------- */

export function BidRow({ lot }: { lot: Lot }) {
  const b = useBidding(lot);
  const now = useNow();
  const { l } = b;
  // The row keeps its place at the bottom of the car. Opening the editor grows it upward,
  // over the car, so nothing else on the page moves.
  const ref = useRef<HTMLElement>(null);
  const [closedH, setClosedH] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || b.editor) return;
    const measure = () => { if (!el.classList.contains('is-open')) setClosedH(el.offsetHeight); };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [b.editor]);

  return (
    <div className="bid-dock" style={{ height: closedH ?? undefined }}>
    <motion.section ref={ref} layout className={`bid-row is-${b.standing} ${b.editor ? 'is-open' : ''}`} transition={glide} style={{ borderRadius: 28 }} aria-label="Bid on this car">
      <motion.div layout="position" transition={glide} className="bid-row-main">
        <div className="bid-price">
          <StandingLine standing={b.standing} bids={l.you.bids} won={l.phase === 'won'} />
          <Rolling value={l.current} className="amount-xl" />
          <span className="bar-sub">{l.phase === 'live' ? 'Current bid' : l.phase === 'won' ? 'Your winning bid' : 'Sold'} · {l.bids.length} bids{l.you.max && l.leader === 'you' ? ` · your max ${usd(l.you.max)}` : ''}</span>
        </div>
        <Countdown endAt={l.endAt} now={now} extendedAt={l.extendedAt} closed={l.phase !== 'live'} />
        <div className="bid-act">
          {b.editor ? (
            <div className="bid-ed-head">
              <span className="eyebrow">Next bid at least {usd(nextBid(l.current))}</span>
              <button type="button" className="icon-btn" onClick={b.close} aria-label="Close"><X size={16} /></button>
            </div>
          ) : (
            <>
              <Cta b={b} className="row-cta" />
              <p className="row-trust"><ShieldCheck size={14} aria-hidden /> {b.order ? 'Your money waits in escrow on Solana until the car is with you.' : 'Verified capture. Ato holds 10% of your bid and gives it back the moment you’re outbid.'}</p>
            </>
          )}
        </div>
      </motion.div>
      <AnimatePresence mode="popLayout" initial={false}>
        {b.editor && <BidEditor key="editor" slug={lot.slug} initial={b.editor} onPlaced={b.done} />}
      </AnimatePresence>
    </motion.section>
    </div>
  );
}

/* ---------- phone: the bar at the bottom ---------- */

export function BuyBar({ lot, onAll }: { lot: Lot; onAll: () => void }) {
  const b = useBidding(lot);
  const now = useNow();
  const { l } = b;
  useEffect(() => {
    if (!b.editor) return;
    document.documentElement.classList.add('bar-open');
    return () => document.documentElement.classList.remove('bar-open');
  }, [b.editor]);

  return (
    <>
      <AnimatePresence>
        {b.editor && <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={softSpring} onClick={b.close} />}
      </AnimatePresence>
      <motion.div layout className={`buy-bar is-${b.standing} ${b.editor ? 'is-open' : ''}`} transition={glide} style={{ borderRadius: 24 }} role="region" aria-label="Bid on this car">
        <motion.div layout="position" transition={glide} className="bar-main">
          <div className="bar-price">
            <StandingLine standing={b.standing} bids={l.you.bids} won={l.phase === 'won'} />
            <div className="bar-price-row">
              <Rolling value={l.current} className="amount-md" />
              <span className="bar-sub">{l.bids.length} bids</span>
            </div>
          </div>
          <Countdown endAt={l.endAt} now={now} extendedAt={l.extendedAt} closed={l.phase !== 'live'} />
          {b.editor
            ? <button type="button" className="icon-btn bar-close" onClick={b.close} aria-label="Close"><X size={17} /></button>
            : <Cta b={b} className="bar-cta" />}
        </motion.div>
        {!b.editor && <LatestBid slug={lot.slug} onAll={onAll} />}
        <AnimatePresence mode="popLayout" initial={false}>
          {b.editor && <BidEditor key="editor" slug={lot.slug} initial={b.editor} onPlaced={b.done} />}
        </AnimatePresence>
      </motion.div>
    </>
  );
}

/* ---------- alerts: outbid, auto-bid, clock reset ---------- */

export function Notices() {
  const s = useAuction();
  const route = useRoute();
  const here = route.name === 'lot' ? route.slug : null;
  return (
    <div className="notices" aria-live="assertive">
      <AnimatePresence initial={false}>
        {s.notices.map((n: Notice) => {
          const lot = lotBySlug(n.slug)!;
          const l = s.lots[n.slug];
          const rebid = n.rebid ? Math.max(n.rebid, nextBid(l.current)) : 0;
          return (
            <motion.div key={n.id} layout className={`notice notice-${n.kind}`} initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={softSpring}>
              <span className={`notice-mark mark-${n.kind}`} aria-hidden />
              <div className="notice-text">
                <strong>{n.title}</strong>
                <span>{n.body}</span>
              </div>
              {n.kind === 'order' ? (
                <button type="button" className="btn btn-quiet btn-sm" onClick={() => { dismiss(n.id); openOrder(n.slug); }}>Track</button>
              ) : rebid && l.phase === 'live' ? (
                <button type="button" className="btn btn-primary btn-sm" onClick={() => { dismiss(n.id); if (here !== n.slug) navigate(`/lot/${n.slug}`); setTimeout(() => openBid(n.slug, rebid), here === n.slug ? 0 : 450); }}>Bid {usd(rebid)}</button>
              ) : here !== n.slug ? (
                <button type="button" className="btn btn-quiet btn-sm" onClick={() => { dismiss(n.id); navigate(`/lot/${n.slug}`); }}>View {lot.make}</button>
              ) : (
                <button type="button" className="icon-btn ghost" onClick={() => dismiss(n.id)} aria-label="Dismiss"><X size={15} /></button>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
