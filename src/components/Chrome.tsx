// The top bar: the logo, the cars you're watching, a quiet wallet that drops down, and replay.
// The wallet holds dollars as stablecoins (USDC or USDT) on Solana. You add money by sending
// coins to your deposit address, and withdraw to any Solana address. All simulated in the demo.

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, Bookmark, Check, ChevronDown, Clock, Copy, Lock, Plus, RotateCcw, ShieldCheck, Wallet, X } from 'lucide-react';
import { encode } from 'uqr';
import { lotBySlug } from '../data/lots';
import { lotName } from '../data/types';
import { WALLET_HISTORY } from '../data/people';
import { available, heldTotal, moveMoney, useAuction, type Coin } from '../lib/auction';
import { isSolAddress, short, solAddress } from '../lib/chain';
import { ago } from '../lib/hooks';
import { buyingPower, usd } from '../lib/money';
import { onLink, useRoute } from '../lib/router';
import { sfx } from '../lib/sound';
import { Rolling, softSpring, spring } from './Bits';
import { Receipt, type ReceiptData } from './Receipt';
import { Sticker } from './Stickers';
import { newVisitor, openSignup, useAccount } from '../lib/account';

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
let walletAsk: { kind: 'in' | 'out'; n: number; need?: number } | null = null;
const walletSubs = new Set<() => void>();
/** Open the wallet at Add money or Withdraw. `need` suggests a deposit that covers a payment. */
export function openWallet(kind: 'in' | 'out' = 'in', need?: number) {
  walletAsk = { kind, n: (walletAsk?.n ?? 0) + 1, need };
  walletSubs.forEach((f) => f());
}
const useWalletAsk = () => useSyncExternalStore((f) => { walletSubs.add(f); return () => { walletSubs.delete(f); }; }, () => walletAsk);

type Tab = 'done' | 'processing';
type Row = { id: string; label: string; sub: string; amount: number; when: string; out: boolean; progress?: { at: number; doneAt: number }; lock?: boolean; receipt?: ReceiptData };

function TxRow({ r, onReceipt }: { r: Row; onReceipt: (d: ReceiptData) => void }) {
  return (
    <motion.li layout="position" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.16 } }} transition={softSpring}>
      <span className={`tx-mark ${r.progress ? 'wait' : r.lock ? 'lock' : r.out ? 'out' : 'in'}`} aria-hidden>
        {r.progress ? <Clock size={13} /> : r.lock ? <Lock size={12} /> : r.out ? <ArrowUpRight size={13} /> : <ArrowDownLeft size={13} />}
      </span>
      <span className="tx-main">
        <strong>{r.label}</strong>
        <small>{r.sub}{r.receipt && <> · <button type="button" className="tx-link" onClick={() => { sfx.tap(); onReceipt(r.receipt!); }}>Receipt</button></>}</small>
        {r.progress && <span className="tx-progress" aria-hidden><i style={{ animationDuration: `${Math.max(0, r.progress.doneAt - Date.now())}ms` }} /></span>}
      </span>
      <span className="tx-side">
        <strong className={!r.out && !r.progress ? 'good' : ''}>{r.out ? '−' : '+'}{usd(Math.abs(r.amount))}</strong>
        <small>{r.when}</small>
      </span>
    </motion.li>
  );
}

/** A QR code drawn as one SVG path, so it stays sharp at any size. */
function Qr({ text, size = 132 }: { text: string; size?: number }) {
  const q = encode(text, { ecc: 'M', border: 0 });
  let d = '';
  q.data.forEach((row, y) => row.forEach((on, x) => { if (on) d += `M${x} ${y}h1v1h-1z`; }));
  return (
    <svg className="qr" width={size} height={size} viewBox={`0 0 ${q.size} ${q.size}`} shapeRendering="crispEdges" role="img" aria-label="QR code of your deposit address">
      <path d={d} fill="var(--ink)" />
    </svg>
  );
}

function CoinPick({ coin, onPick }: { coin: Coin; onPick: (c: Coin) => void }) {
  return (
    <div className="seg coin-seg" role="radiogroup" aria-label="Coin">
      {(['USDC', 'USDT'] as const).map((c) => (
        <button key={c} type="button" role="radio" aria-checked={coin === c} className={coin === c ? 'on' : ''} onClick={() => { sfx.tap(); onPick(c); }}>
          {coin === c && <motion.span layoutId="coin-pill" className="seg-pill" transition={spring} />}
          <span><i className={`coin-dot ${c.toLowerCase()}`} aria-hidden />{c}</span>
        </button>
      ))}
    </div>
  );
}

// The buyer's own deposit address. One address takes both coins on Solana.
const MY_ADDRESS = solAddress('ato-demo-buyer');

function Deposit({ need, onSent, onCancel }: { need?: number; onSent: () => void; onCancel: () => void }) {
  const [coin, setCoin] = useState<Coin>('USDC');
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(MY_ADDRESS).catch(() => {});
    sfx.tap();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };
  const send = (n: number) => { if (moveMoney('in', n, coin)) onSent(); };
  return (
    <motion.div className="move" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={softSpring}>
      <div className="move-inner">
        <div className="move-head">
          <span className="eyebrow">Add money</span>
          <CoinPick coin={coin} onPick={setCoin} />
        </div>
        <div className="deposit">
          <Qr text={`solana:${MY_ADDRESS}`} />
          <div className="deposit-side">
            <span className="net-badge"><i aria-hidden />Solana</span>
            <span className="deposit-label">Your {coin} address</span>
            <code className="deposit-addr">{short(MY_ADDRESS, 6, 6)}</code>
            <button type="button" className={`btn btn-quiet btn-sm copy-btn ${copied ? 'is-done' : ''}`} onClick={copy}>
              {copied ? <><Check size={14} /> Copied</> : <><Copy size={14} /> Copy address</>}
            </button>
          </div>
        </div>
        <p className="deposit-warn"><AlertTriangle size={14} aria-hidden /><span>Send only <b>{coin}</b> on <b>Solana</b>. Other coins or networks can be lost for good.</span></p>
        <div className="demo-send">
          <span>Demo: send a test deposit</span>
          <div className="chips">
            {need && need > 0 && <button type="button" className="chip on" onClick={() => send(Math.ceil(need / 100) * 100)}>{usd(Math.ceil(need / 100) * 100)} {coin} · covers it</button>}
            {[500, 1000, 2500].map((v) => <button key={v} type="button" className="chip" onClick={() => send(v)}>{usd(v)} {coin}</button>)}
          </div>
        </div>
        <div className="move-actions">
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => { sfx.tap(); onCancel(); }}>Done</button>
        </div>
      </div>
    </motion.div>
  );
}

function Withdraw({ max, onSent, onCancel }: { max: number; onSent: () => void; onCancel: () => void }) {
  const [coin, setCoin] = useState<Coin>('USDC');
  const [text, setText] = useState('');
  const [to, setTo] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus(); }, []);
  const n = Number(text.replace(/[^0-9]/g, '')) || 0;
  const over = n > max;
  const badTo = to.length > 0 && !isSolAddress(to);
  const ok = n > 0 && !over && isSolAddress(to);
  const quick = [500, 1000, max].filter((v, i, a) => v > 0 && v <= max && a.indexOf(v) === i);
  const go = () => { if (ok && moveMoney('out', n, coin, to.trim())) onSent(); };
  return (
    <motion.div className="move" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={softSpring}>
      <div className="move-inner">
        <div className="move-head">
          <span className="eyebrow">Withdraw</span>
          <CoinPick coin={coin} onPick={setCoin} />
        </div>
        <label className="move-field">
          <span className="move-input">
            <span aria-hidden>$</span>
            <input ref={input} inputMode="numeric" placeholder="0" value={n ? n.toLocaleString('en-US') : ''} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') go(); if (e.key === 'Escape') { e.stopPropagation(); onCancel(); } }} aria-label="Amount in dollars" />
          </span>
        </label>
        <div className="chips">
          {quick.map((v) => <button key={v} type="button" className={`chip ${v === n ? 'on' : ''}`} onClick={() => { sfx.tap(); setText(String(v)); }}>{v === max ? 'All' : usd(v)}</button>)}
        </div>
        <label className="addr-field">
          <span className="eyebrow">To a Solana address</span>
          <span className="addr-input">
            <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="Paste address" spellCheck={false} autoComplete="off" aria-invalid={badTo} />
            {!to && <button type="button" className="tx-link" onClick={() => { sfx.tap(); setTo(solAddress('my-phantom')); }}>Use my saved wallet</button>}
          </span>
        </label>
        {over && <p className="hint bad">You can withdraw up to {usd(max)}. The rest is held for your bids.</p>}
        {badTo && <p className="hint bad">That doesn’t look like a Solana address.</p>}
        <p className="hint">Arrives as {coin} on Solana in a few seconds. Network fee under $0.01, paid by Ato.</p>
        <div className="move-actions">
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => { sfx.tap(); onCancel(); }}>Cancel</button>
          <button type="button" className="btn btn-primary btn-sm" disabled={!ok} onClick={go}>Withdraw {n ? usd(n) : ''}</button>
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
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const held = heldTotal(s);
  const free = available(s);

  const seen = useRef(ask?.n ?? 0);
  useEffect(() => { if (ask && ask.n !== seen.current) { seen.current = ask.n; setOpen(true); setMove(ask.kind); } }, [ask]);
  useEffect(() => {
    if (!open) { setMove(null); return; }
    const away = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node) && !(e.target as Element).closest?.('.receipt-scrim')) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.receipt-scrim')) setOpen(false); };
    window.addEventListener('pointerdown', away);
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('pointerdown', away); window.removeEventListener('keydown', key); };
  }, [open]);

  const txReceipt = (x: (typeof s.transfers)[number]): ReceiptData => ({
    title: x.kind === 'in' ? `Deposit · ${x.coin}` : `Withdrawal · ${x.coin}`,
    amount: x.amount, coin: x.coin, sig: x.sig, at: x.doneAt,
    from: x.kind === 'in' ? 'An outside wallet' : MY_ADDRESS, to: x.kind === 'in' ? MY_ADDRESS : x.to ?? '',
  });
  // Processing: coins still confirming, money held for bids, and money in escrow.
  const processing: Row[] = [
    ...s.transfers.filter((x) => !x.done).reverse().map((x) => ({
      id: `t${x.id}`, label: x.kind === 'in' ? `Deposit · ${x.coin}` : `Sending ${x.coin}`, sub: x.kind === 'in' ? 'Confirming on Solana' : `To ${short(x.to ?? '')}`, amount: x.amount, when: 'A few seconds', out: x.kind === 'out', progress: { at: x.at, doneAt: x.doneAt },
    })),
    ...Object.values(s.lots).filter((l) => l.you.held > 0 && (l.phase === 'live' || l.phase === 'won')).map((l) => {
      const lot = lotBySlug(l.slug)!;
      return { id: `h${l.slug}`, label: l.phase === 'won' ? 'Held, you won' : 'Held for your bid', sub: `Lot ${lot.number} · ${lotName(lot)}`, amount: l.you.held, when: l.phase === 'won' ? 'Pay into escrow' : 'Back if outbid', out: true, lock: true };
    }),
    ...Object.values(s.orders).filter((o) => o.payTx && o.stage !== 'released' && o.stage !== 'reviewed').map((o) => {
      const lot = lotBySlug(o.slug)!;
      return { id: `e${o.slug}`, label: 'In escrow', sub: `Lot ${lot.number} · paid to the seller on delivery`, amount: o.total, when: 'Until delivered', out: true, lock: true };
    }),
  ];
  // Transactions: money that came in and went out.
  const done: Row[] = [
    ...s.transfers.filter((x) => x.done).reverse().map((x) => ({ id: `t${x.id}`, label: x.kind === 'in' ? `Deposit · ${x.coin}` : `Withdrawn · ${x.coin}`, sub: x.kind === 'in' ? `Solana · ${short(x.sig)}` : `To ${short(x.to ?? '')}`, amount: x.amount, when: ago(x.doneAt, s.now), out: x.kind === 'out', receipt: txReceipt(x) })),
    ...Object.values(s.orders).filter((o) => o.payTx).map((o) => {
      const lot = lotBySlug(o.slug)!;
      return { id: `p${o.slug}`, label: o.releaseTx ? 'Paid to the seller' : 'Paid into escrow', sub: `Lot ${lot.number} · ${lotName(lot)}`, amount: o.total, when: ago(o.stageAt, s.now), out: true, receipt: { title: 'Escrow payment', amount: o.total, coin: 'USDC' as Coin, sig: o.payTx!, at: o.stageAt, from: MY_ADDRESS, to: 'Ato escrow' } };
    }),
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
              <span className="wallet-coins"><i className="coin-dot usdc" aria-hidden /><i className="coin-dot usdt" aria-hidden />Held as USDC and USDT on Solana</span>
            </div>
            <div className="wallet-actions">
              <button type="button" className={`btn btn-quiet btn-sm ${move === 'in' ? 'on' : ''}`} onClick={() => { sfx.tap(); setMove(move === 'in' ? null : 'in'); }} aria-expanded={move === 'in'}><Plus size={15} /> Add money</button>
              <button type="button" className={`btn btn-quiet btn-sm ${move === 'out' ? 'on' : ''}`} onClick={() => { sfx.tap(); setMove(move === 'out' ? null : 'out'); }} aria-expanded={move === 'out'} disabled={free <= 0}><ArrowUpRight size={15} /> Withdraw</button>
            </div>
            <AnimatePresence initial={false}>
              {move === 'in' && <Deposit key="in" need={ask?.need} onCancel={() => setMove(null)} onSent={() => setTab('processing')} />}
              {move === 'out' && <Withdraw key="out" max={free} onCancel={() => setMove(null)} onSent={() => { setMove(null); setTab('processing'); }} />}
            </AnimatePresence>

            <ul className="wallet-list" aria-label={tab === 'done' ? 'Transactions' : 'Processing'}>
              <AnimatePresence initial={false} mode="popLayout">
                {rows.map((r) => <TxRow key={`${tab}-${r.id}`} r={r} onReceipt={setReceipt} />)}
              </AnimatePresence>
              {rows.length === 0 && <li className="wallet-empty"><Sticker name="tenmm" size={70} rot={-8} /><span>Nothing in progress. Money held for a bid, and coins on their way, show here.</span></li>}
            </ul>
            <p className="wallet-trust"><ShieldCheck size={14} aria-hidden /> Ato holds 10% of a bid. It comes back the moment you’re outbid. When you win, your money waits in escrow until the car is with you.</p>
          </motion.div>
        )}
      </AnimatePresence>
      <Receipt data={receipt} onClose={() => setReceipt(null)} />
    </div>
  );
}

/** Sign in, or your initials with a short menu. */
function AccountMenu() {
  const { user } = useAccount();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('pointerdown', off);
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('pointerdown', off); window.removeEventListener('keydown', key); };
  }, [open]);
  if (!user) return <button type="button" className="btn btn-quiet btn-sm sign-btn" onClick={() => { sfx.tap(); openSignup('menu'); }}>Sign in</button>;
  return (
    <div className="acct" ref={ref}>
      <button type="button" className="acct-btn" onClick={() => { sfx.tap(); setOpen((o) => !o); }} aria-expanded={open} aria-label="Your account">{(user.first[0] ?? '') + (user.last[0] ?? '')}</button>
      <AnimatePresence>
        {open && (
          <motion.div className="acct-pop" initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, scale: 0.99 }} transition={softSpring}>
            <strong>{user.first} {user.last}</strong>
            <span className="acct-ok"><ShieldCheck size={13} /> Verified · {user.city}</span>
            <span className="acct-addr">{short(user.wallet, 4, 4)} · Solana</span>
            <div className="acct-links">
              <button type="button" className="tiny-link" onClick={() => { sfx.tap(); setOpen(false); newVisitor(); }}>See the intro again</button>
              <button type="button" className="tiny-link" onClick={() => { sfx.tap(); setOpen(false); newVisitor(); }}>Sign out</button>
            </div>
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
            <AccountMenu />
            <button type="button" className="icon-btn" onClick={() => { sfx.tap(); onReplay(); }} aria-label="Start the demo again" title="Start the demo again">
              <RotateCcw size={16} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
