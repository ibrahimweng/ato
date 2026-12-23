// The demo auction. It runs a guided story so every visitor sees the key
// moments: rivals bidding while you look around, an outbid right after your
// first bid, a late challenger near the end, and a win if you stay on top.

import { useSyncExternalStore } from 'react';
import { LOT, RIVALS, rival } from '../data/lot';
import { holdFor, increment, nextBid, usd } from './money';
import { sfx } from './sound';

export type Bid = { id: number; by: string; amount: number; at: number; auto?: boolean };
export type NoticeKind = 'outbid' | 'auto' | 'extended';
export type Notice = { id: number; kind: NoticeKind; title: string; body: string; rebid?: number; at: number };
export type Phase = 'live' | 'won' | 'lost';
/** One line of wallet activity: a hold taken (negative) or given back (positive). */
export type Entry = { id: number; label: string; sub: string; amount: number; at: number };
type Stage = 'browse' | 'first' | 'countered' | 'rebid' | 'challenged';

export type State = {
  phase: Phase;
  current: number;
  /** 'you', a rival id, or null before anyone bids. */
  leader: string | null;
  bids: Bid[];
  startedAt: number;
  endAt: number;
  you: { max: number | null; held: number; bids: number };
  /** The last hold we gave back, shown on screen for a moment. */
  released: { amount: number; at: number } | null;
  notices: Notice[];
  /** Wallet activity from this auction, newest last. */
  ledger: Entry[];
  /** When a late bid last reset the clock. */
  extendedAt: number;
  watching: number;
  now: number;
  stage: Stage;
  preIdx: number;
  late: number;
  counterAt: number | null;
  shownExtended: boolean;
};

export const SOFT_CLOSE = 20_000;
const START_SECONDS = 90;
const LATE_MAX = 4;
// Rival bids while you look around (seconds after the page opens).
const PRE = [
  { t: 5, who: 'fox', step: 100 },
  { t: 14, who: 'frog', step: 200 },
  { t: 26, who: 'owl', step: 100 },
  { t: 39, who: 'bear', step: 100 },
  { t: 55, who: 'fox', step: 100 },
  { t: 70, who: 'frog', step: 100 },
  { t: 84, who: 'owl', step: 100 },
];

let seq = 0;

function fresh(): State {
  const now = Date.now();
  const seed: [number, string, number][] = [
    [42 * 60, 'frog', 5400],
    [31 * 60, 'bear', 5700],
    [18 * 60, 'owl', 5900],
    [9 * 60, 'fox', 6100],
    [4 * 60, 'frog', 6300],
    [70, 'bear', LOT.startingBid],
  ];
  return {
    phase: 'live',
    current: LOT.startingBid,
    leader: 'bear',
    bids: seed.map(([ago, by, amount]) => ({ id: ++seq, by, amount, at: now - ago * 1000 })),
    startedAt: now,
    endAt: now + START_SECONDS * 1000,
    you: { max: null, held: 0, bids: 0 },
    released: null,
    notices: [],
    ledger: [],
    extendedAt: 0,
    watching: 31,
    now,
    stage: 'browse',
    preIdx: 0,
    late: 0,
    counterAt: null,
    shownExtended: false,
  };
}

let state = fresh();
const subs = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  subs.forEach((f) => f());
}

function notice(n: Omit<Notice, 'id' | 'at'>): Notice {
  return { ...n, id: ++seq, at: Date.now() };
}

function entry(label: string, amount: number): Entry {
  return { id: ++seq, label, sub: `Lot ${LOT.number} · ${LOT.title}`, amount, at: Date.now() };
}

/** A bid in the last 20 seconds resets the clock to 20 seconds, so nobody gets sniped. */
function softClose(now: number): Partial<State> {
  if (state.endAt - now >= SOFT_CLOSE) return {};
  const patch: Partial<State> = { endAt: now + SOFT_CLOSE, extendedAt: now };
  if (!state.shownExtended) {
    patch.shownExtended = true;
    patch.notices = [
      ...(state.notices),
      notice({ kind: 'extended', title: 'Clock reset to 0:20', body: 'A late bid came in, so everyone gets 20 more seconds. No last-second sniping.' }),
    ];
    sfx.notify();
  }
  return patch;
}

function rivalBid(who: string, amount: number) {
  const s = state;
  const now = Date.now();
  const bids = [...s.bids, { id: ++seq, by: who, amount, at: now }];
  let current = amount;
  let leader = who;
  let you = s.you;
  let released = s.released;
  let ledger = s.ledger;
  const notices = [...s.notices];
  const name = rival(who).name;

  if (s.leader === 'you') {
    const max = you.max;
    if (max !== null && max >= amount) {
      // Your max still beats them: Ato bids for you, only as much as needed.
      const auto = Math.min(max, amount + increment(amount));
      bids.push({ id: ++seq, by: 'you', amount: auto, at: now + 1, auto: true });
      current = auto;
      leader = 'you';
      notices.push(notice({ kind: 'auto', title: `Ato bid ${usd(auto)} for you`, body: `${name} bid ${usd(amount)}. You're still ahead, within your ${usd(max)} max.` }));
      sfx.auto();
    } else {
      released = { amount: you.held, at: now };
      ledger = [...ledger, entry('Hold returned', you.held)];
      notices.splice(0, notices.length, ...notices.filter((n) => n.kind !== 'outbid'));
      notices.push(notice({ kind: 'outbid', title: `Outbid at ${usd(amount)}`, body: `${name} went higher. Your ${usd(you.held)} hold is back in your wallet.`, rebid: nextBid(amount) }));
      you = { ...you, held: 0, max: null };
      sfx.outbid();
    }
  }
  set({ bids, current, leader, you, released, notices, ledger });
  set(softClose(now));
}

export function placeBid(amount: number, mode: 'once' | 'max') {
  const s = state;
  if (s.phase !== 'live') return;
  const now = Date.now();
  const leading = s.leader === 'you';
  let current = s.current;
  let max: number | null = null;
  // Someone bid first: refuse, and never bid more than the amount you chose.
  if (s.phase !== 'live' || amount < nextBid(s.current)) return false;
  if (mode === 'once') {
    current = amount;
  } else {
    max = amount;
    if (!leading) current = nextBid(s.current);
  }
  const bids = current !== s.current || !leading
    ? [...s.bids, { id: ++seq, by: 'you', amount: current, at: now }]
    : s.bids;
  const hold = holdFor(max ?? amount);
  const prevHold = s.you.held;
  const ledger = hold === prevHold ? s.ledger
    : [...s.ledger, entry(prevHold ? 'Hold raised' : 'Hold for your bid', -(hold - prevHold))];
  let stage = s.stage;
  let counterAt = s.counterAt;
  if (stage === 'browse') { stage = 'first'; counterAt = now + 4200; }
  else if (stage === 'countered') stage = 'rebid';
  set({
    current,
    leader: 'you',
    bids,
    you: { max, held: hold, bids: s.you.bids + 1 },
    notices: s.notices.filter((n) => n.kind !== 'outbid'),
    ledger,
    stage,
    counterAt,
  });
  set(softClose(now));
  sfx.bid();
  return true;
}

export function dismiss(id: number) {
  set({ notices: state.notices.filter((n) => n.id !== id) });
}

export function restart() {
  state = fresh();
  subs.forEach((f) => f());
}

function finish(now: number) {
  const won = state.leader === 'you';
  const released = !won && state.you.held ? { amount: state.you.held, at: now } : state.released;
  const ledger = !won && state.you.held ? [...state.ledger, entry('Hold returned', state.you.held)] : state.ledger;
  set({ phase: won ? 'won' : 'lost', notices: [], released, ledger, now, you: won ? state.you : { ...state.you, held: 0 } });
  if (won) sfx.win(); else sfx.lost();
}

function tick() {
  const now = Date.now();
  const s = state;
  if (s.phase !== 'live') return;
  const left = s.endAt - now;
  if (left <= 0) { finish(now); return; }

  // Old notices fade away on their own.
  const keep = s.notices.filter((n) => now - n.at < (n.kind === 'outbid' ? 9000 : 5500));
  const patch: Partial<State> = { now };
  if (keep.length !== s.notices.length) patch.notices = keep;
  if (Math.random() < 0.06) patch.watching = Math.max(18, Math.min(48, s.watching + (Math.random() < 0.55 ? 1 : -1)));
  set(patch);

  if (s.stage === 'browse') {
    const p = PRE[s.preIdx];
    if (p && now - s.startedAt >= p.t * 1000) {
      set({ preIdx: s.preIdx + 1 });
      rivalBid(p.who, s.current + p.step);
    } else if (!p && left <= 8000 && s.late < LATE_MAX) {
      const others = RIVALS.filter((r) => r.id !== s.leader);
      set({ late: s.late + 1 });
      rivalBid(others[s.late % others.length].id, nextBid(s.current));
    }
  } else if (s.stage === 'first' && s.counterAt !== null && now >= s.counterAt) {
    // Right after your first bid, someone counters. With a low max, they beat it.
    const max = s.you.max;
    const amount = max !== null && max < s.current + 1500 ? max + increment(max) : nextBid(s.current);
    set({ stage: 'countered', counterAt: null });
    if (s.leader === 'you') rivalBid('fox', amount);
    if (state.leader === 'you') set({ stage: 'rebid' });
  } else if (s.stage === 'rebid' && s.leader === 'you' && left <= 9000) {
    // A late challenger, once. After that the car is yours if you stay on top.
    set({ stage: 'challenged' });
    rivalBid('owl', nextBid(s.current));
  }
}

let timer: number | undefined;
export function startEngine() {
  if (timer) return;
  timer = window.setInterval(tick, 200);
}

const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useAuction = () => useSyncExternalStore(subscribe, () => state);
export const getAuction = () => state;
