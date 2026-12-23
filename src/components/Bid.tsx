import { forwardRef, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, usePresence, useTransform } from 'motion/react';
import { Bell, Check, ChevronDown, Clock, Hand, Minus, Plus, ShieldCheck, Sparkles, X, Zap } from 'lucide-react';
import { LOT, WALLET, rival } from '../data/lot';
import { dismiss, type Bid, type State, useAuction } from '../lib/auction';
import { ago } from '../lib/hooks';
import { biddingPower, fees, holdFor, increment, nextBid, total, usd } from '../lib/money';
import { sfx } from '../lib/sound';
import { Avatar, Countdown, Rolling, Sticker, type Standing } from './Bits';

const spring = { type: 'spring', stiffness: 420, damping: 32 } as const;

export const standingOf = (a: State): Standing =>
  a.leader === 'you' ? 'winning' : a.you.bids > 0 ? 'outbid' : 'watching';

export type CtaAction = { kind: 'sheet'; mode: 'once' | 'max' } | { kind: 'quick'; amount: number };

function cta(a: State): { label: string; tone: 'primary' | 'secondary'; action: CtaAction; sub: string } {
  const min = nextBid(a.current);
  if (a.leader === 'you') {
    return { label: 'Raise my max', tone: 'secondary', action: { kind: 'sheet', mode: 'max' }, sub: a.you.max ? `Your max is ${usd(a.you.max)}` : 'Let Ato bid for you' };
  }
  if (a.you.bids > 0) return { label: `Bid ${usd(min)}`, tone: 'primary', action: { kind: 'quick', amount: min }, sub: 'One tap to get back on top' };
  return { label: `Bid ${usd(min)}`, tone: 'primary', action: { kind: 'sheet', mode: 'once' }, sub: `Or set a max · ${usd(increment(a.current))} steps` };
}

type CtaProps = { a: State; open: boolean; onAction: (x: CtaAction) => void; compact?: boolean };

export const CtaButton = forwardRef<HTMLButtonElement, CtaProps>(function CtaButton({ a, open, onAction, compact }, ref) {
  const c = cta(a);
  const ended = a.phase !== 'live';
  return (
    <motion.button
      ref={ref}
      type="button"
      className={`btn btn-${c.tone} btn-cta ${compact ? 'is-compact' : ''}`}
      disabled={ended}
      animate={{ opacity: open ? 0 : 1, scale: open ? 0.96 : 1 }}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.95, y: 2 }}
      transition={spring}
      onClick={() => { sfx.tap(); onAction(c.action); }}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={c.label} className="btn-label" initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -18, opacity: 0 }} transition={spring}>
          {c.action.kind === 'quick' && <Zap size={18} strokeWidth={2.6} />}
          {c.label}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
});

export function ctaSub(a: State) { return cta(a).sub; }

/** "We hold $730 of your $4,000." Shows money moving between available and held. */
export function MoneyLine({ a }: { a: State }) {
  const held = a.you.held;
  const justReleased = a.released && a.now - a.released.at < 4000;
  return (
    <div className="money-line">
      <div className="money-bar" aria-hidden>
        <motion.span className="money-held" animate={{ width: `${(held / WALLET) * 100}%` }} transition={spring} />
      </div>
      <div className="money-text">
        {held > 0
          ? <span><b>{usd(held)}</b> held of your {usd(WALLET)}. Not a charge.</span>
          : <span>Wallet {usd(WALLET)} · you can bid up to <b>{usd(biddingPower(WALLET))}</b></span>}
        <AnimatePresence>
          {justReleased && (
            <motion.span className="released-chip" initial={{ opacity: 0, y: 8, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }} transition={spring}>
              <Check size={12} strokeWidth={3} /> {usd(a.released!.amount)} back
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export function BidHistory({ bids, now, limit }: { bids: Bid[]; now: number; limit?: number }) {
  const list = [...bids].reverse().slice(0, limit ?? bids.length);
  return (
    <ul className="history">
      <AnimatePresence initial={false}>
        {list.map((b, i) => (
          <motion.li
            key={b.id}
            className={`history-row ${b.by === 'you' ? 'is-you' : ''} ${i === 0 ? 'is-top' : ''}`}
            initial={{ opacity: 0, height: 0, y: -10 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            transition={spring}
          >
            <Avatar by={b.by} />
            <div className="history-who">
              <strong>{b.by === 'you' ? 'You' : rival(b.by).name}{b.auto && <span className="tag">auto</span>}</strong>
              <span>{b.by === 'you' ? (b.auto ? 'Ato bid for you' : 'Your bid') : rival(b.by).city}</span>
            </div>
            <div className="history-amount">
              <strong>{usd(b.amount)}</strong>
              <span>{ago(b.at, now)}</span>
            </div>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

type PanelProps = { onAction: (x: CtaAction) => void; open: boolean; ctaRef: RefObject<HTMLButtonElement | null>; onMore: () => void };

/** Laptop: the bid panel on the right. */
export function LivePanel({ onAction, open, ctaRef, onMore }: PanelProps) {
  const a = useAuction();
  const standing = standingOf(a);
  const leader = a.leader === 'you' ? 'you' : a.leader ? rival(a.leader).name : '—';
  const at = a.leader === 'you' ? a.current : nextBid(a.current);
  return (
    <div className={`panel card standing-${standing}`}>
      <div className="panel-head">
        <Sticker standing={standing} watching={a.watching} />
        <span className="lot-no">Lot {LOT.number}</span>
      </div>
      <div className="panel-price">
        <div>
          <span className="eyebrow">Current bid</span>
          <Rolling value={a.current} className="price-xl" />
          <span className="muted small">{a.bids.length} bids · highest: <b>{leader}</b></span>
        </div>
        <Countdown endAt={a.endAt} now={a.now} extendedAt={a.extendedAt} size={78} />
      </div>
      <CtaButton ref={ctaRef} a={a} open={open} onAction={onAction} />
      <div className="cta-sub">
        <span>{ctaSub(a)}</span>
        {standing === 'outbid' && <button type="button" className="link-btn" onClick={() => { sfx.tap(); onMore(); }}>Other amount</button>}
      </div>
      <MoneyLine a={a} />
      <div className="win-line">
        <span>If you win at {usd(at)}, you pay</span>
        <Rolling value={total(at)} className="win-total" />
      </div>
      <div className="panel-sep" />
      <div className="panel-sub-head"><span className="eyebrow">Latest bids</span><span className="muted small">Anti-snipe: last 20s resets the clock</span></div>
      <BidHistory bids={a.bids} now={a.now} limit={5} />
    </div>
  );
}

/** Phone: price, clock and the bid button, always within thumb reach. */
export function BottomBar({ onAction, open, ctaRef }: Omit<PanelProps, 'onMore'>) {
  const a = useAuction();
  const standing = standingOf(a);
  return (
    <div className={`bottombar standing-${standing}`}>
      <div className="bottombar-sticker"><Sticker standing={standing} watching={a.watching} tilt={-4} /></div>
      <div className="bottombar-card">
        <div className="bb-price">
          <span className="eyebrow">{a.leader === 'you' ? 'You lead at' : 'Current bid'}</span>
          <Rolling value={a.current} className="price-lg" />
        </div>
        <Countdown endAt={a.endAt} now={a.now} extendedAt={a.extendedAt} size={50} />
        <CtaButton ref={ctaRef} a={a} open={open} onAction={onAction} compact />
      </div>
    </div>
  );
}

/** Press and hold to bid, so a stray tap never places a bid. */
function HoldButton({ label, onDone, disabled }: { label: string; onDone: () => void; disabled?: boolean }) {
  const progress = useMotionValue(0);
  const width = useTransform(progress, (v) => `${v * 100}%`);
  const [state, setState] = useState<'idle' | 'holding' | 'done'>('idle');
  const [hint, setHint] = useState(false);
  const run = useRef<ReturnType<typeof animate> | null>(null);
  const ticked = useRef(0);

  const start = () => {
    if (disabled || state === 'done') return;
    setState('holding');
    setHint(false);
    ticked.current = 0;
    run.current?.stop();
    run.current = animate(progress, 1, {
      duration: 0.8 * (1 - progress.get()),
      ease: 'linear',
      onUpdate: (v) => {
        const step = Math.floor(v * 5);
        if (step > ticked.current && step < 5) { ticked.current = step; sfx.holdTick(v); }
      },
      onComplete: () => { setState('done'); setTimeout(onDone, 380); },
    });
  };
  const cancel = () => {
    if (state !== 'holding') return;
    run.current?.stop();
    if (progress.get() < 1) {
      setState('idle');
      setHint(true);
      animate(progress, 0, { type: 'spring', stiffness: 300, damping: 30 });
    }
  };

  return (
    <div className="hold-wrap">
      <motion.button
        type="button"
        className={`btn btn-primary btn-hold is-${state}`}
        disabled={disabled}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); start(); }}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } }}
        onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') cancel(); }}
        onContextMenu={(e) => e.preventDefault()}
        animate={state === 'holding' ? { scale: 0.97, y: 2 } : state === 'done' ? { scale: [1, 1.06, 1] } : { scale: 1, y: 0 }}
        transition={spring}
        aria-label={`${label}. Press and hold to confirm.`}
      >
        <motion.span className="hold-fill" style={{ width }} aria-hidden />
        <span className="btn-label">
          {state === 'done' ? <><Check size={20} strokeWidth={3} /> Bid placed!</> : state === 'holding' ? <><Hand size={18} /> Keep holding…</> : <><Hand size={18} /> {label}</>}
        </span>
      </motion.button>
      <AnimatePresence>
        {hint && (
          <motion.p className="hold-hint" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            Hold until it fills up. It stops accidental bids.
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

type SheetProps = {
  anchor: RefObject<HTMLButtonElement | null>;
  mode: 'once' | 'max';
  desktop: boolean;
  onClose: () => void;
  onPlace: (amount: number, mode: 'once' | 'max') => void;
};

const FULL = 'inset(0px 0px 0px 0px round 28px)';

/** The clip-path that shrinks an element down to the button's rectangle. */
function clipTo(button: Element | null, el: Element) {
  const b = button?.getBoundingClientRect();
  const s = el.getBoundingClientRect();
  if (!b || !b.width) return 'inset(40% 30% 40% 30% round 999px)';
  const t = Math.max(0, b.top - s.top), l = Math.max(0, b.left - s.left);
  const r = Math.max(0, s.right - b.right), btm = Math.max(0, s.bottom - b.bottom);
  return `inset(${t}px ${r}px ${btm}px ${l}px round 999px)`;
}

/** The bid composer. It grows out of the bid button and shrinks back into it. */
export function BidSheet({ anchor, mode: initialMode, desktop, onClose, onPlace }: SheetProps) {
  const a = useAuction();
  const leading = a.leader === 'you';
  const min = nextBid(a.current);
  const [mode, setMode] = useState<'once' | 'max'>(leading ? 'max' : initialMode);
  const [amount, setAmount] = useState(leading ? Math.max(min, (a.you.max ?? a.current) + 500) : min);
  const [bumped, setBumped] = useState(false);
  const [showFees, setShowFees] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const [isPresent, safeToRemove] = usePresence();

  // Grow out of the bid button: clip the sheet to the button's shape, then open it up.
  useLayoutEffect(() => {
    const el = sheet.current;
    if (!el) return;
    el.style.clipPath = clipTo(anchor.current, el);
    animate(el, { clipPath: FULL }, { type: 'spring', stiffness: 260, damping: 30 });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // And shrink back into it when it closes.
  useEffect(() => {
    if (isPresent) return;
    const el = sheet.current;
    if (!el) { safeToRemove?.(); return; }
    animate(el, { clipPath: clipTo(anchor.current, el) }, { duration: 0.32, ease: [0.4, 0, 0.2, 1] }).then(() => safeToRemove?.());
  }, [isPresent]); // eslint-disable-line react-hooks/exhaustive-deps

  // If someone bids while you're choosing, move you up to the new lowest bid.
  useEffect(() => {
    if (amount < min) { setAmount(min); setBumped(true); const t = setTimeout(() => setBumped(false), 2600); return () => clearTimeout(t); }
  }, [min]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', key); document.body.style.overflow = prev; };
  }, [onClose]);

  const step = increment(amount);
  const change = (d: number) => { sfx.tap(); setAmount((x) => Math.max(min, x + d)); };
  const hold = holdFor(amount);
  const tooMuch = hold > WALLET;
  const ended = a.phase !== 'live';
  const verb = mode === 'max' ? (leading ? 'raise max to' : 'set max') : 'bid';

  return (
    <>
      <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div
        ref={sheet}
        className={`sheet ${desktop ? 'is-desktop' : 'is-mobile'}`}
        role="dialog"
        aria-modal="true"
        aria-label={leading ? 'Raise your max' : 'Place a bid'}
        drag={desktop ? false : 'y'}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.04, bottom: 0.7 }}
        onDragEnd={(_, info) => { if (info.offset.y > 110 || info.velocity.y > 600) onClose(); }}
      >
        <motion.div className="sheet-inner" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ ...spring, delay: 0.08 }}>
          <div className="sheet-body">
          {!desktop && <div className="grabber" aria-hidden />}
          <div className="sheet-head">
            <div>
              <h2>{leading ? 'Raise your max' : 'Place a bid'}</h2>
              <p className="muted small">{LOT.title}</p>
            </div>
            <motion.button type="button" className="round-btn icon-only" whileTap={{ scale: 0.88 }} onClick={onClose} aria-label="Close"><X size={20} /></motion.button>
          </div>

          <div className="sheet-live">
            <span><Bell size={14} /> Current bid <b>{usd(a.current)}</b></span>
            <span className={`sheet-clock ${a.endAt - a.now < 20000 ? 'is-hot' : ''}`}><Clock size={14} /> {Math.max(0, Math.ceil((a.endAt - a.now) / 1000))}s left</span>
          </div>

          {!leading && (
            <div className="segmented" role="radiogroup" aria-label="How to bid">
              <motion.span className="segmented-pill" animate={{ x: mode === 'once' ? '0%' : '100%' }} transition={spring} />
              {(['once', 'max'] as const).map((m) => (
                <button key={m} type="button" role="radio" aria-checked={mode === m} className={mode === m ? 'is-on' : ''} onClick={() => { sfx.tap(); setMode(m); }}>
                  {m === 'once' ? 'Bid once' : <><Sparkles size={15} /> Set a max</>}
                </button>
              ))}
            </div>
          )}
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={mode} className="mode-note" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
              {mode === 'once'
                ? 'You bid exactly this. If someone beats it, we tell you right away.'
                : `Ato bids ${usd(step)} at a time for you, only as much as it takes. Nobody sees your max.`}
            </motion.p>
          </AnimatePresence>

          <div className="stepper">
            <motion.button type="button" className="step-btn" whileTap={{ scale: 0.85 }} onClick={() => change(-step)} disabled={amount <= min} aria-label={`Lower by ${usd(step)}`}><Minus size={22} strokeWidth={2.8} /></motion.button>
            <div className="step-amount">
              <span className="eyebrow">{mode === 'max' ? 'Your max' : 'Your bid'}</span>
              <motion.div animate={bumped ? { x: [0, -6, 6, -3, 0] } : { x: 0 }} transition={{ duration: 0.4 }}>
                <Rolling value={amount} className="price-xxl" />
              </motion.div>
            </div>
            <motion.button type="button" className="step-btn" whileTap={{ scale: 0.85 }} onClick={() => change(step)} aria-label={`Raise by ${usd(step)}`}><Plus size={22} strokeWidth={2.8} /></motion.button>
          </div>
          <AnimatePresence>
            {bumped && (
              <motion.p className="bump-note" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                Someone just bid. We moved you up to {usd(min)}, the new lowest bid.
              </motion.p>
            )}
          </AnimatePresence>
          <div className="quick-chips">
            {[100, 500, 1000].map((d) => (
              <motion.button key={d} type="button" className="chip-btn" whileTap={{ scale: 0.9 }} whileHover={{ y: -2 }} onClick={() => change(d)}>+{usd(d)}</motion.button>
            ))}
            <motion.button type="button" className="chip-btn ghost" whileTap={{ scale: 0.9 }} onClick={() => { sfx.tap(); setAmount(min); }}>Lowest</motion.button>
          </div>

          <div className="money-card">
            <div className="money-card-head">
              <ShieldCheck size={18} />
              <span>We hold <b>{usd(hold)}</b> of your {usd(WALLET)}</span>
            </div>
            <div className="money-bar big" aria-hidden>
              <motion.span className="money-held" animate={{ width: `${Math.min(100, (hold / WALLET) * 100)}%` }} transition={spring} />
            </div>
            <p className="small">A hold, not a charge. It comes back the moment you're outbid, and goes toward the price if you win.</p>
            {tooMuch && <p className="small warn">That's more than your wallet can cover. Lower your {mode === 'max' ? 'max' : 'bid'} or add funds.</p>}
          </div>

          <button type="button" className="fee-toggle" onClick={() => { sfx.tap(); setShowFees((s) => !s); }} aria-expanded={showFees}>
            <span>If you win, you pay</span>
            <span className="fee-toggle-right">
              <Rolling value={total(amount)} className="fee-total" />
              <motion.span animate={{ rotate: showFees ? 180 : 0 }} transition={spring}><ChevronDown size={18} /></motion.span>
            </span>
          </button>
          <AnimatePresence initial={false}>
            {showFees && (
              <motion.ul className="fee-list" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring}>
                <li><span>{mode === 'max' ? 'Your max (at most)' : 'Your bid'}</span><b>{usd(amount)}</b></li>
                {fees(amount).map((f) => <li key={f.label}><span>{f.label}<em>{f.hint}</em></span><b>{usd(f.amount)}</b></li>)}
                <li className="fee-note">Sales tax depends on your state and is added at checkout.</li>
              </motion.ul>
            )}
          </AnimatePresence>

          </div>
          <div className="sheet-foot">
            <HoldButton
              label={`Hold to ${verb} ${usd(amount)}`}
              disabled={tooMuch || ended}
              onDone={() => onPlace(amount, mode)}
            />
            <p className="fine">Bids are binding. If you win, you have 3 business days to pay.</p>
          </div>
        </motion.div>
      </motion.div>
    </>
  );
}

const NOTICE_ICON = { outbid: Zap, auto: Sparkles, extended: Clock } as const;

/** Phone-style alerts that drop in from the top. Swipe up to dismiss. */
export function Notices({ onRebid }: { onRebid: (amount: number) => void }) {
  const a = useAuction();
  const shown = a.notices.slice(-2);
  return (
    <div className="notices" aria-live="assertive">
      <AnimatePresence initial={false}>
        {shown.map((n) => {
          const Icon = NOTICE_ICON[n.kind];
          return (
            <motion.div
              key={n.id}
              className={`notice notice-${n.kind}`}
              role="status"
              initial={{ y: -90, opacity: 0, scale: 0.92 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -70, opacity: 0, scale: 0.94, transition: { duration: 0.22 } }}
              transition={{ type: 'spring', stiffness: 520, damping: 30 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0.7, bottom: 0.08 }}
              onDragEnd={(_, info) => { if (info.offset.y < -28) dismiss(n.id); }}
            >
              <span className="notice-icon"><Icon size={18} strokeWidth={2.6} /></span>
              <div className="notice-text">
                <span className="notice-app">Ato · now</span>
                <strong>{n.title}</strong>
                <span>{n.body}</span>
              </div>
              {n.kind === 'outbid' && n.rebid && a.phase === 'live' && (
                <motion.button type="button" className="btn btn-primary btn-sm" whileTap={{ scale: 0.92 }} onClick={() => onRebid(Math.max(n.rebid!, nextBid(a.current)))}>
                  <Zap size={14} /> Bid {usd(Math.max(n.rebid, nextBid(a.current)))}
                </motion.button>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
