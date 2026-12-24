// The top bar: the logo, the cars you're watching, a quiet wallet that drops down, and replay.
// The wallet has two tabs, Transactions and Processing, and adds or withdraws money in place.

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowDownLeft, ArrowUpRight, Bookmark, ChevronDown, Clock, Plus, RotateCcw, ShieldCheck, Wallet, X } from 'lucide-react';
import { lotBySlug } from '../data/lots';
import { lotName } from '../data/types';
import { BANK, WALLET_HISTORY } from '../data/people';
import { available, heldTotal, moveMoney, useAuction } from '../lib/auction';
import { ago } from '../lib/hooks';
import { buyingPower, usd } from '../lib/money';
import { onLink, useRoute } from '../lib/router';
import { sfx } from '../lib/sound';
import { Rolling, softSpring, spring } from './Bits';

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

/* ---------- the wallet: a drop-down, never a page ---------- */

// Anything can open the wallet, ready to add money: the bid editor does when a bid is too big.
let walletAsk: { kind: 'in' | 'out'; n: number } | null = null;
const walletSubs = new Set<() => void>();
export function openWallet(kind: 'in' | 'out' = 'in') {
  walletAsk = { kind, n: (walletAsk?.n ?? 0) + 1 };
  walletSubs.forEach((f) => f());
}
const useWalletAsk = () => useSyncExternalStore((f) => { walletSubs.add(f); return () => { walletSubs.delete(f); }; }, () => walletAsk);

type Tab = 'done' | 'processing';
type Row = { id: string; label: string; sub: string; amount: number; when: string; out: boolean; progress?: { at: number; doneAt: number } };

function TxRow({ r }: { r: Row }) {
  return (
    <motion.li layout="position" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.16 } }} transition={softSpring}>
      <span className={`tx-mark ${r.progress ? 'wait' : r.out ? 'out' : 'in'}`} aria-hidden>
        {r.progress ? <Clock size={13} /> : r.out ? <ArrowUpRight size={13} /> : <ArrowDownLeft size={13} />}
      </span>
      <span className="tx-main">
        <strong>{r.label}</strong>
        <small>{r.sub}</small>
        {r.progress && <span className="tx-progress" aria-hidden><i style={{ animationDuration: `${Math.max(0, r.progress.doneAt - Date.now())}ms` }} /></span>}
      </span>
      <span className="tx-side">
        <strong className={!r.out && !r.progress ? 'good' : ''}>{r.out ? '−' : '+'}{usd(Math.abs(r.amount))}</strong>
        <small>{r.when}</small>
      </span>
    </motion.li>
  );
}

function MoveMoney({ kind, max, onDone, onCancel }: { kind: 'in' | 'out'; max: number; onDone: () => void; onCancel: () => void }) {
  const [text, setText] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus(); }, []);
  const n = Number(text.replace(/[^0-9]/g, '')) || 0;
  const over = kind === 'out' && n > max;
  const quick = kind === 'in' ? [500, 1000, 2500] : [500, 1000, max].filter((v, i, a) => v > 0 && v <= max && a.indexOf(v) === i);
  const go = () => { if (n > 0 && !over && moveMoney(kind, n)) onDone(); };
  return (
    <motion.div className="move" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={softSpring}>
      <div className="move-inner">
        <label className="move-field">
          <span className="eyebrow">{kind === 'in' ? `Add from ${BANK}` : `Withdraw to ${BANK}`}</span>
          <span className="move-input">
            <span aria-hidden>$</span>
            <input ref={input} inputMode="numeric" placeholder="0" value={n ? n.toLocaleString('en-US') : ''} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') go(); if (e.key === 'Escape') { e.stopPropagation(); onCancel(); } }} aria-label="Amount in dollars" />
          </span>
        </label>
        <div className="chips">
          {quick.map((v) => <button key={v} type="button" className={`chip ${v === n ? 'on' : ''}`} onClick={() => { sfx.tap(); setText(String(v)); }}>{kind === 'out' && v === max ? 'All' : usd(v)}</button>)}
        </div>
        {over && <p className="hint bad">You can withdraw up to {usd(max)}. The rest is held for your bids.</p>}
        <div className="move-actions">
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => { sfx.tap(); onCancel(); }}>Cancel</button>
          <button type="button" className="btn btn-primary btn-sm" disabled={!n || over} onClick={go}>{kind === 'in' ? `Add ${n ? usd(n) : 'money'}` : `Withdraw ${n ? usd(n) : ''}`}</button>
        </div>
      </div>
    </motion.div>
  );
}

function WalletMenu() {
  const s = useAuction();
  const ask = useWalletAsk();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('done');
  const [move, setMove] = useState<'in' | 'out' | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const held = heldTotal(s);
  const free = available(s);

  const seen = useRef(ask?.n ?? 0);
  useEffect(() => { if (ask && ask.n !== seen.current) { seen.current = ask.n; setOpen(true); setMove(ask.kind); } }, [ask]);
  useEffect(() => {
    if (!open) { setMove(null); return; }
    const away = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('pointerdown', away);
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('pointerdown', away); window.removeEventListener('keydown', key); };
  }, [open]);

  // Processing: money held for live bids and wins, and transfers still on their way.
  const processing: Row[] = [
    ...s.transfers.filter((x) => !x.done).reverse().map((x) => ({
      id: `t${x.id}`, label: x.kind === 'in' ? 'Adding from bank' : 'Withdrawing to bank', sub: BANK, amount: x.amount, when: 'A few seconds', out: x.kind === 'out', progress: { at: x.at, doneAt: x.doneAt },
    })),
    ...Object.values(s.lots).filter((l) => l.you.held > 0 && (l.phase === 'live' || l.phase === 'won')).map((l) => {
      const lot = lotBySlug(l.slug)!;
      return { id: `h${l.slug}`, label: l.phase === 'won' ? 'Held, you won' : 'Held for your bid', sub: `Lot ${lot.number} · ${lotName(lot)}`, amount: l.you.held, when: l.phase === 'won' ? 'Pay in 2 days' : 'Back if outbid', out: true };
    }),
  ];
  // Transactions: money that came in and went out.
  const done: Row[] = [
    ...s.transfers.filter((x) => x.done).reverse().map((x) => ({ id: `t${x.id}`, label: x.kind === 'in' ? 'Added from bank' : 'Withdrawn to bank', sub: BANK, amount: x.amount, when: ago(x.doneAt, s.now), out: x.kind === 'out' })),
    ...WALLET_HISTORY.map((x) => ({ id: x.id, label: x.label, sub: x.sub, amount: Math.abs(x.amount), when: x.ago, out: x.amount < 0 })),
  ];
  const rows = tab === 'done' ? done : processing;
  // A transfer just landed and nothing else is on its way: show it in Transactions.
  const pending = s.transfers.filter((x) => !x.done).length;
  const wasPending = useRef(pending);
  useEffect(() => {
    if (pending < wasPending.current && processing.length === 0) setTab('done');
    wasPending.current = pending;
  }, [pending, processing.length]);

  return (
    <div className="wallet" ref={ref}>
      <button type="button" className={`wallet-btn ${open ? 'on' : ''}`} onClick={() => { sfx.tap(); setOpen((v) => !v); }} aria-expanded={open} aria-haspopup="dialog">
        <Wallet size={15} aria-hidden />
        <Rolling value={free} className="wallet-amt" />
        {processing.length > 0 && <span className="wallet-held-dot" aria-label="Some money is held or on its way" />}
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
              <div className="seg wallet-tabs" role="tablist" aria-label="Wallet activity">
                {(['done', 'processing'] as const).map((t) => (
                  <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => { sfx.tap(); setTab(t); }}>
                    {tab === t && <motion.span layoutId="wallet-tab" className="seg-pill" transition={spring} />}
                    <span>{t === 'done' ? 'Transactions' : 'Processing'}{t === 'processing' && processing.length > 0 && <b className="tab-n">{processing.length}</b>}</span>
                  </button>
                ))}
              </div>
              <button type="button" className="icon-btn ghost" onClick={() => setOpen(false)} aria-label="Close"><X size={15} /></button>
            </div>

            <div className="wallet-sum">
              <span className="eyebrow">Available</span>
              <Rolling value={free} className="amount-lg" />
              <span className="wallet-note">{held > 0 ? `${usd(held)} held for your bids · ` : ''}You can bid up to {usd(buyingPower(free))}</span>
            </div>
            <div className="wallet-actions">
              <button type="button" className={`btn btn-quiet btn-sm ${move === 'in' ? 'on' : ''}`} onClick={() => { sfx.tap(); setMove(move === 'in' ? null : 'in'); }} aria-expanded={move === 'in'}><Plus size={15} /> Add money</button>
              <button type="button" className={`btn btn-quiet btn-sm ${move === 'out' ? 'on' : ''}`} onClick={() => { sfx.tap(); setMove(move === 'out' ? null : 'out'); }} aria-expanded={move === 'out'} disabled={free <= 0}><ArrowUpRight size={15} /> Withdraw</button>
            </div>
            <AnimatePresence initial={false}>
              {move && <MoveMoney key={move} kind={move} max={free} onCancel={() => setMove(null)} onDone={() => { setMove(null); setTab('processing'); }} />}
            </AnimatePresence>

            <ul className="wallet-list" aria-label={tab === 'done' ? 'Transactions' : 'Processing'}>
              <AnimatePresence initial={false} mode="popLayout">
                {rows.map((r) => <TxRow key={`${tab}-${r.id}`} r={r} />)}
              </AnimatePresence>
              {rows.length === 0 && <li className="wallet-empty">Nothing in progress. Money held for a bid, and money on its way, shows here.</li>}
            </ul>
            <p className="wallet-trust"><ShieldCheck size={14} aria-hidden /> Ato holds 10% of a bid. It comes back the moment you’re outbid.</p>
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
