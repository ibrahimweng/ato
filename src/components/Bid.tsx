import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, Minus, Plus, ShieldCheck, Wallet, X } from 'lucide-react';
import { LOT, WALLET, rival } from '../data/lot';
import { dismiss, placeBid, useAuction, type Notice } from '../lib/auction';
import { ago } from '../lib/hooks';
import { buyingPower, fees, holdFor, increment, maxFor, nextBid, profitAt, total, usd, type Plan } from '../lib/money';
import { sfx } from '../lib/sound';
import { Avatar, Countdown, Rolling, StandingLine, spring, type Standing } from './Bits';

const POWER = buyingPower(WALLET);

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
      className="btn btn-primary btn-hold"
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

/* ---------- the editor that opens inside the card ---------- */

type EditorProps = { initial?: { amount: number; mode: 'once' | 'max' }; plan: Plan; onClose: () => void; onPlaced: () => void };

export function BidEditor({ initial, plan, onClose, onPlaced }: EditorProps) {
  const s = useAuction();
  const leading = s.leader === 'you';
  const min = nextBid(s.current);
  const [mode, setMode] = useState<'once' | 'max'>(initial?.mode ?? (leading ? 'max' : 'once'));
  const [amount, setAmount] = useState(Math.max(min, initial?.amount ?? min));
  const [moved, setMoved] = useState(false);
  const [showFees, setShowFees] = useState(false);

  // If someone bids while you're choosing, keep your amount valid and say so.
  useEffect(() => {
    if (amount < min) { setAmount(min); setMoved(true); const t = setTimeout(() => setMoved(false), 2600); return () => clearTimeout(t); }
  }, [min, amount]);

  const step = increment(amount);
  const profit = profitAt(amount, plan);
  const over = amount > POWER;
  const target = maxFor(3000, plan);

  const place = () => {
    placeBid(amount, mode);
    onPlaced();
  };

  return (
    <motion.div className="editor" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4, transition: { duration: 0.12 } }} transition={spring}>
      <div className="editor-head">
        <span className="eyebrow">{mode === 'max' ? 'Your max bid' : 'Your bid'}</span>
        <button type="button" className="icon-btn ghost" onClick={() => { sfx.tap(); onClose(); }} aria-label="Close"><X size={16} /></button>
      </div>

      <div className="stepper">
        <button type="button" className="step-btn" onClick={() => { sfx.tap(); setAmount((a) => Math.max(min, a - increment(a - 1))); }} disabled={amount <= min} aria-label={`Lower by ${usd(step)}`}><Minus size={18} /></button>
        <div className="step-value">
          <Rolling value={amount} className="amount-lg" />
          <AnimatePresence>{moved && <motion.span className="step-note" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>Price moved, updated</motion.span>}</AnimatePresence>
        </div>
        <button type="button" className="step-btn" onClick={() => { sfx.tap(); setAmount((a) => a + increment(a)); }} aria-label={`Raise by ${usd(step)}`}><Plus size={18} /></button>
      </div>

      <div className="chips" role="group" aria-label="Quick amounts">
        {[{ l: `Next ${usd(min)}`, v: min }, { l: `+${usd(500)}`, v: amount + 500 }, { l: `$3k profit: ${usd(target)}`, v: Math.max(min, target) }].map((c) => (
          <button key={c.l} type="button" className={`chip ${c.v === amount ? 'on' : ''}`} onClick={() => { sfx.tap(); setAmount(c.v); }}>{c.l}</button>
        ))}
      </div>

      <div className="seg" role="radiogroup" aria-label="Bid type">
        {(['once', 'max'] as const).map((m) => (
          <button key={m} type="button" role="radio" aria-checked={mode === m} className={mode === m ? 'on' : ''} onClick={() => { sfx.tap(); setMode(m); }}>
            {mode === m && <motion.span layoutId="seg-pill" className="seg-pill" transition={spring} />}
            <span>{m === 'once' ? 'Bid this amount' : 'Set a max'}</span>
          </button>
        ))}
      </div>
      <p className="hint">{mode === 'max' ? 'Ato bids for you, one step at a time, only as high as needed.' : 'One bid at this price. You can raise it any time.'}</p>

      <div className="editor-lines">
        <div className="line">
          <span>Profit if you win at this price</span>
          <strong className={profit >= 2500 ? 'good' : profit >= 0 ? 'warn' : 'bad'}>{usd(profit)}</strong>
        </div>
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
          <span>Held from your wallet</span>
          <span>{usd(holdFor(amount))}</span>
        </div>
      </div>

      {over
        ? <p className="hint bad">That’s more than your buying power of {usd(POWER)}. Add money to your wallet to go higher.</p>
        : <HoldButton label={mode === 'max' ? `Hold to set max ${usd(amount)}` : `Hold to bid ${usd(amount)}`} onDone={place} />}
    </motion.div>
  );
}

/* ---------- profit check ---------- */

export function ProfitCheck({ plan, onPlan, onUseMax }: { plan: Plan; onPlan: (p: Plan) => void; onUseMax: (amount: number) => void }) {
  const s = useAuction();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState(3000);
  const at = s.leader === 'you' ? s.current : nextBid(s.current);
  const profit = profitAt(at, plan);
  const max = maxFor(target, plan);
  return (
    <div className={`profit ${open ? 'open' : ''}`}>
      <button type="button" className="profit-row" onClick={() => { sfx.tap(); setOpen((v) => !v); }} aria-expanded={open}>
        <span className="profit-label">Profit check<small>{plan === 'fix' ? 'Fix and sell' : 'Part it out'} · at {usd(at)}</small></span>
        <span className={`profit-value ${profit >= 2500 ? 'good' : profit >= 0 ? 'warn' : 'bad'}`}><Rolling value={profit} /></span>
        <ChevronDown size={16} className={`chev ${open ? 'flip' : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div className="profit-body" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring}>
            <div className="seg seg-sm" role="radiogroup" aria-label="Plan">
              {(['fix', 'parts'] as const).map((p) => (
                <button key={p} type="button" role="radio" aria-checked={plan === p} className={plan === p ? 'on' : ''} onClick={() => { sfx.tap(); onPlan(p); }}>
                  {plan === p && <motion.span layoutId="plan-pill" className="seg-pill" transition={spring} />}
                  <span>{p === 'fix' ? 'Fix and sell' : 'Part it out'}</span>
                </button>
              ))}
            </div>
            <ul className="calc">
              {plan === 'fix' ? (
                <>
                  <li><span>Sells for once fixed</span><span>{usd(LOT.valueFixed)}</span></li>
                  <li><span>Repairs, parts and labor</span><span>−{usd(LOT.valueFixed - profit - total(at))}</span></li>
                </>
              ) : (
                <>
                  <li><span>Parts sell for</span><span>{usd(profit + total(at) + LOT.dismantleCost)}</span></li>
                  <li><span>Taking it apart</span><span>−{usd(LOT.dismantleCost)}</span></li>
                </>
              )}
              <li><span>Price with fees</span><span>−{usd(total(at))}</span></li>
              <li className="sum"><span>You make</span><span>{usd(profit)}</span></li>
            </ul>
            <div className="target">
              <span>To make at least</span>
              <div className="chips">
                {[2000, 3000, 5000].map((t) => <button key={t} type="button" className={`chip ${t === target ? 'on' : ''}`} onClick={() => { sfx.tap(); setTarget(t); }}>{usd(t)}</button>)}
              </div>
            </div>
            <div className="target-out">
              <span>stop at <strong>{usd(max)}</strong></span>
              <button type="button" className="btn btn-quiet btn-sm" disabled={max < nextBid(s.current)} onClick={() => { sfx.tap(); onUseMax(max); }}>Use as my max</button>
            </div>
            <p className="fine">Repair figures come from the capture estimate at $68 an hour. Values are for a rebuilt title in California.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------- wallet and history, small ---------- */

function WalletRow() {
  const s = useAuction();
  const held = s.you.held;
  return (
    <div className="wallet-row">
      <Wallet size={15} aria-hidden />
      <span>Wallet <strong>{usd(WALLET - held)}</strong></span>
      <span className="dot-sep" aria-hidden />
      <span>{held ? <>Held <strong>{usd(held)}</strong></> : <>Can bid up to <strong>{usd(POWER)}</strong></>}</span>
    </div>
  );
}

export function BidHistory({ limit = 4 }: { limit?: number }) {
  const s = useAuction();
  const [all, setAll] = useState(false);
  const list = [...s.bids].reverse();
  const shown = all ? list : list.slice(0, limit);
  return (
    <div className="history">
      <div className="history-head"><span>Bids</span><span>{s.bids.length} bids · {new Set(s.bids.map((b) => b.by)).size} bidders</span></div>
      <ul>
        <AnimatePresence initial={false}>
          {shown.map((b, i) => (
            <motion.li key={b.id} layout className={`${b.by === 'you' ? 'mine' : ''} ${i === 0 ? 'top' : ''}`} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={spring}>
              <Avatar by={b.by} size={24} />
              <span className="who">{b.by === 'you' ? (b.auto ? 'You (auto)' : 'You') : rival(b.by).name}</span>
              <span className="when">{ago(b.at, s.now)}</span>
              <span className="amt">{usd(b.amount)}</span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {list.length > limit && <button type="button" className="link-btn" onClick={() => setAll((v) => !v)}>{all ? 'Show less' : `Show all ${list.length}`}</button>}
    </div>
  );
}

/* ---------- the card on the right (laptop) ---------- */

export function BidCard({ plan, onPlan }: { plan: Plan; onPlan: (p: Plan) => void }) {
  const s = useAuction();
  const standing = useStanding();
  const [editor, setEditor] = useState<null | { amount: number; mode: 'once' | 'max' }>(null);
  const [placed, setPlaced] = useState(false);
  const open = (amount = nextBid(s.current), mode: 'once' | 'max' = s.leader === 'you' ? 'max' : 'once') => { sfx.tap(); setEditor({ amount, mode }); };
  useEffect(() => { if (s.phase !== 'live') setEditor(null); }, [s.phase]);

  return (
    <motion.section layout className={`card bid-card is-${standing}`} transition={spring} aria-label="Bidding">
      <motion.div layout="position" className="bid-top">
        <StandingLine standing={standing} bids={s.you.bids} />
        <Countdown endAt={s.endAt} now={s.now} extendedAt={s.extendedAt} />
      </motion.div>

      <motion.div layout="position" className="bid-price">
        <span className="eyebrow">Current bid</span>
        <Rolling value={s.current} className="amount-xl" />
        <span className="sub">{s.bids.length} bids · {s.watching} watching{s.you.max && s.leader === 'you' ? ` · your max ${usd(s.you.max)}` : ''}</span>
      </motion.div>

      <AnimatePresence mode="popLayout" initial={false}>
        {editor ? (
          <BidEditor key="editor" initial={editor} plan={plan} onClose={() => setEditor(null)} onPlaced={() => { setEditor(null); setPlaced(true); setTimeout(() => setPlaced(false), 1600); }} />
        ) : (
          <motion.div key="cta" layout className="bid-cta" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }}>
            <motion.button
              type="button"
              className={`btn btn-primary btn-lg ${placed ? 'is-done' : ''}`}
              onClick={() => open()}
              whileTap={{ scale: 0.98 }}
              disabled={s.phase !== 'live'}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={placed ? 'done' : standing} className="btn-label" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={spring}>
                  {placed ? <><Check size={18} /> Bid placed</> : standing === 'winning' ? 'Raise my max' : standing === 'outbid' ? `Bid ${usd(nextBid(s.current))}` : 'Place a bid'}
                </motion.span>
              </AnimatePresence>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div layout="position" className="bid-meta">
        <ProfitCheck plan={plan} onPlan={onPlan} onUseMax={(m) => open(m, 'max')} />
        <WalletRow />
      </motion.div>

      <motion.div layout="position">
        <BidHistory />
      </motion.div>

      <motion.p layout="position" className="trust-line"><ShieldCheck size={14} aria-hidden /> Verified seller · Holds come back the moment you’re outbid</motion.p>
    </motion.section>
  );
}

/* ---------- phones: a bar that grows into the editor ---------- */

export function BidBar({ plan, onPlan }: { plan: Plan; onPlan: (p: Plan) => void }) {
  const s = useAuction();
  const standing = useStanding();
  const [editor, setEditor] = useState<null | { amount: number; mode: 'once' | 'max' }>(null);
  const [placed, setPlaced] = useState(false);
  const open = (amount = nextBid(s.current), mode: 'once' | 'max' = s.leader === 'you' ? 'max' : 'once') => { sfx.tap(); setEditor({ amount, mode }); };
  useEffect(() => { if (s.phase !== 'live') setEditor(null); }, [s.phase]);
  useEffect(() => {
    document.documentElement.classList.toggle('lock', !!editor);
    return () => document.documentElement.classList.remove('lock');
  }, [editor]);

  return (
    <>
      <AnimatePresence>
        {editor && <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setEditor(null)} />}
      </AnimatePresence>
      <motion.div layout className={`bid-bar is-${standing} ${editor ? 'is-open' : ''}`} transition={spring} style={{ borderRadius: 22 }}>
        {editor && (
          <motion.div layout="position" className="bar-grab" aria-hidden />
        )}
        <motion.div layout="position" className="bar-row">
          <div className="bar-price">
            <StandingLine standing={standing} bids={s.you.bids} />
            <Rolling value={s.current} className="amount-md" />
          </div>
          <Countdown endAt={s.endAt} now={s.now} extendedAt={s.extendedAt} />
        </motion.div>
        <AnimatePresence mode="popLayout" initial={false}>
          {editor ? (
            <motion.div key="ed" className="bar-editor" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }}>
              <BidEditor initial={editor} plan={plan} onClose={() => setEditor(null)} onPlaced={() => { setEditor(null); setPlaced(true); setTimeout(() => setPlaced(false), 1600); }} />
              <ProfitCheck plan={plan} onPlan={onPlan} onUseMax={(m) => setEditor({ amount: m, mode: 'max' })} />
              <WalletRow />
            </motion.div>
          ) : (
            <motion.div key="cta" layout="position" className="bar-cta" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.08 } }}>
              <motion.button type="button" className={`btn btn-primary btn-lg ${placed ? 'is-done' : ''}`} onClick={() => open()} whileTap={{ scale: 0.98 }} disabled={s.phase !== 'live'}>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span key={placed ? 'done' : standing} className="btn-label" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={spring}>
                    {placed ? <><Check size={18} /> Bid placed</> : standing === 'winning' ? 'Raise my max' : standing === 'outbid' ? `Bid ${usd(nextBid(s.current))}` : 'Place a bid'}
                  </motion.span>
                </AnimatePresence>
              </motion.button>
            </motion.div>
          )}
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
