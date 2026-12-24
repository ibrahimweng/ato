// The demo auctions: one live auction per car, all running at once.
// Rivals bid in the background so prices move everywhere. On any car you bid on,
// a guided story runs so you see the key moments: a counter right after your first
// bid, a late challenger near the end, and a win if you stay on top.

import { useSyncExternalStore } from 'react';
import { LOTS, lotBySlug } from '../data/lots';
import { lotName } from '../data/types';
import { RIVALS, WALLET, rival } from '../data/people';
import { holdFor, increment, nextBid, total, usd } from './money';
import { solSig } from './chain';
import { sfx } from './sound';

export type Bid = { id: number; by: string; amount: number; at: number; auto?: boolean };
export type NoticeKind = 'outbid' | 'auto' | 'extended' | 'order';
export type Notice = { id: number; slug: string; kind: NoticeKind; title: string; body: string; rebid?: number; at: number };
/** 'sold' means it closed and you never bid on it. */
export type Phase = 'live' | 'won' | 'lost' | 'sold';
/** One line of wallet activity: a hold taken (negative) or given back (positive). */
export type Entry = { id: number; label: string; sub: string; amount: number; at: number };
export type Coin = 'USDC' | 'USDT';
/** A stablecoin deposit or withdrawal on Solana. It takes a few seconds to confirm in the demo. */
export type Transfer = { id: number; kind: 'in' | 'out'; coin: Coin; amount: number; at: number; doneAt: number; done: boolean; sig: string; to?: string };
/**
 * After you win: the money goes into an on-chain escrow, the car is picked up and
 * delivered, you confirm it, the escrow pays the seller, and you leave a review.
 */
export type Stage = 'unpaid' | 'escrow' | 'pickup' | 'transit' | 'delivered' | 'released' | 'reviewed';
export const STAGES: Stage[] = ['unpaid', 'escrow', 'pickup', 'transit', 'delivered', 'released', 'reviewed'];
export type Review = { stars: number; tags: string[]; text: string; at: number };
export type Order = { slug: string; stage: Stage; total: number; stageAt: number; payTx?: string; releaseTx?: string; review?: Review };
type Story = 'none' | 'first' | 'countered' | 'rebid' | 'challenged';

export type LotLive = {
  slug: string;
  phase: Phase;
  current: number;
  /** 'you', a rival id, or null before anyone bids. */
  leader: string | null;
  bids: Bid[];
  endAt: number;
  /** When a late bid last reset the clock. */
  extendedAt: number;
  shownExtended: boolean;
  watching: number;
  you: { max: number | null; held: number; bids: number };
  story: Story;
  counterAt: number | null;
  /** When the next background rival bid comes in. */
  nextAt: number;
  late: number;
  /** Rivals stop here, so prices stay believable. */
  ceiling: number;
};

export type State = {
  now: number;
  lots: Record<string, LotLive>;
  /** What is in the wallet, before holds. */
  balance: number;
  transfers: Transfer[];
  ledger: Entry[];
  notices: Notice[];
  /** Cars whose result card should open, oldest first. */
  results: string[];
  /** Cars you saved, newest first. */
  watch: string[];
  /** Cars you won, by slug. */
  orders: Record<string, Order>;
};

export const SOFT_CLOSE = 20_000;
const LATE_MAX = 3;

let seq = 0;
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const between = (a: number, b: number) => a + Math.random() * (b - a);

/** How long until the next rival bid: often when the clock is short, rarely when it is long. */
function gap(left: number, featured: boolean) {
  if (featured && left < 6 * 60_000) return between(6_000, 13_000);
  if (left < 15 * 60_000) return between(9_000, 22_000);
  if (left < 60 * 60_000) return between(25_000, 60_000);
  return between(45_000, 150_000);
}

function seedLot(slug: string, now: number): LotLive {
  const l = lotBySlug(slug)!;
  const featured = slug === LOTS[0].slug;
  const bids: Bid[] = [];
  let amount = l.startBid;
  let at = now - (featured ? 70_000 : between(60_000, 20 * 60_000));
  const span = (l.listed * 3_600_000) / Math.max(1, l.seedBids);
  let last = '';
  for (let i = 0; i < l.seedBids && amount > 0; i++) {
    const r = pick(RIVALS.filter((x) => x.id !== last));
    last = r.id;
    bids.unshift({ id: ++seq, by: r.id, amount, at: Math.round(at) });
    amount -= increment(amount - 1) * (1 + Math.floor(Math.random() * 3));
    at -= between(span * 0.3, span);
  }
  return {
    slug,
    phase: 'live',
    current: l.startBid,
    leader: bids[bids.length - 1]?.by ?? null,
    bids,
    endAt: now + l.endsIn * 1000,
    extendedAt: 0,
    shownExtended: false,
    watching: l.watching,
    you: { max: null, held: 0, bids: 0 },
    story: 'none',
    counterAt: null,
    nextAt: now + (featured ? 5_000 : between(4_000, 40_000)),
    late: 0,
    ceiling: Math.max(Math.round(l.startBid * 1.55), l.startBid + 2500),
  };
}

const WATCH_KEY = 'ato-watch';
function loadWatch(): string[] {
  try { return JSON.parse(localStorage.getItem(WATCH_KEY) ?? '[]') as string[]; } catch { return []; }
}

function fresh(watch: string[]): State {
  const now = Date.now();
  return {
    now,
    lots: Object.fromEntries(LOTS.map((l) => [l.slug, seedLot(l.slug, now)])),
    balance: WALLET,
    transfers: [],
    ledger: [],
    notices: [],
    results: [],
    watch,
    orders: {},
  };
}

let state = fresh(typeof localStorage === 'undefined' ? [] : loadWatch());
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

function setLot(slug: string, patch: Partial<LotLive>) {
  state = { ...state, lots: { ...state.lots, [slug]: { ...state.lots[slug], ...patch } } };
}
function setRoot(patch: Partial<State>) {
  state = { ...state, ...patch };
}

function notice(slug: string, n: Omit<Notice, 'id' | 'at' | 'slug'>): Notice {
  return { ...n, slug, id: ++seq, at: Date.now() };
}
function entry(slug: string, label: string, amount: number): Entry {
  const l = lotBySlug(slug)!;
  return { id: ++seq, label, sub: `Lot ${l.number} · ${lotName(l)}`, amount, at: Date.now() };
}

/** Everything held across your bids. */
export const heldTotal = (s: State) => Object.values(s.lots).reduce((t, l) => t + (l.phase === 'live' || l.phase === 'won' ? l.you.held : 0), 0);
/** Money on its way out to your bank. It can't be bid with any more. */
export const leaving = (s: State) => s.transfers.reduce((t, x) => t + (x.kind === 'out' && !x.done ? x.amount : 0), 0);
export const available = (s: State) => s.balance - heldTotal(s) - leaving(s);

export const TRANSFER_MS = 4500;
/** Send stablecoins in (a deposit) or out to a Solana address. Returns false when there isn't enough to withdraw. */
export function moveMoney(kind: 'in' | 'out', amount: number, coin: Coin = 'USDC', to?: string) {
  const n = Math.round(amount);
  if (n <= 0 || (kind === 'out' && n > available(state))) return false;
  const now = Date.now();
  setRoot({ transfers: [...state.transfers, { id: ++seq, kind, coin, amount: n, at: now, doneAt: now + TRANSFER_MS, done: false, sig: solSig(), to }] });
  emit();
  sfx.tap();
  return true;
}

/* ---------- after you win ---------- */

/** What is left to pay into escrow: the total, less the hold already taken. */
export const leftToPay = (s: State, slug: string) => {
  const o = s.orders[slug];
  return o ? Math.max(0, o.total - s.lots[slug].you.held) : 0;
};
/** Can the wallet cover the rest right now? */
export const canPay = (s: State, slug: string) => leftToPay(s, slug) <= available(s);

/** Pay the rest from the wallet into escrow. The hold becomes part of the payment. */
export function payEscrow(slug: string) {
  const o = state.orders[slug];
  if (!o || o.stage !== 'unpaid' || !canPay(state, slug)) return false;
  const l = state.lots[slug];
  const now = Date.now();
  setLot(slug, { you: { ...l.you, held: 0 } });
  setRoot({
    balance: state.balance - o.total,
    ledger: [...state.ledger, entry(slug, 'Paid into escrow', -o.total)],
    orders: { ...state.orders, [slug]: { ...o, stage: 'escrow', stageAt: now, payTx: solSig() } },
  });
  emit();
  sfx.bid();
  return true;
}

/** How long each stage lasts in the demo before the next one starts on its own. */
export const STAGE_MS: Partial<Record<Stage, number>> = { escrow: 4200, pickup: 4800, transit: 9000 };
function setOrder(slug: string, patch: Partial<Order>) {
  setRoot({ orders: { ...state.orders, [slug]: { ...state.orders[slug], ...patch } } });
}
/** Jump to the next stage now (the demo's "skip ahead"). */
export function advanceOrder(slug: string) {
  const o = state.orders[slug];
  if (!o) return;
  const next = { escrow: 'pickup', pickup: 'transit', transit: 'delivered' }[o.stage as 'escrow' | 'pickup' | 'transit'] as Stage | undefined;
  if (!next) return;
  setOrder(slug, { stage: next, stageAt: Date.now() });
  const car = lotName(lotBySlug(slug)!);
  const say = {
    pickup: ['Picked up from the yard', `Ato Haul has the ${car}. It matches the scan.`],
    transit: ['On the way to you', 'About 2 days by truck. Track it any time.'],
    delivered: ['Your car is here', 'Check it over, then release the money to the seller.'],
  }[next as 'pickup' | 'transit' | 'delivered'];
  if (say) setRoot({ notices: [...state.notices, notice(slug, { kind: 'order', title: say[0], body: say[1] })] });
  emit();
  sfx.notify();
}
/** The car arrived and you're happy: escrow pays the seller. */
export function confirmDelivery(slug: string) {
  const o = state.orders[slug];
  if (!o || o.stage !== 'delivered') return;
  setOrder(slug, { stage: 'released', stageAt: Date.now(), releaseTx: solSig() });
  emit();
  sfx.win();
}
export function leaveReview(slug: string, review: Omit<Review, 'at'>) {
  const o = state.orders[slug];
  if (!o || o.stage !== 'released') return;
  setOrder(slug, { stage: 'reviewed', stageAt: Date.now(), review: { ...review, at: Date.now() } });
  emit();
  sfx.tap();
}

/** A bid in the last 20 seconds resets the clock to 20 seconds, so nobody gets sniped. */
function softClose(slug: string, now: number) {
  const l = state.lots[slug];
  if (l.endAt - now >= SOFT_CLOSE) return;
  setLot(slug, { endAt: now + SOFT_CLOSE, extendedAt: now });
  if (!l.shownExtended && l.you.bids > 0) {
    setLot(slug, { shownExtended: true });
    setRoot({ notices: [...state.notices, notice(slug, { kind: 'extended', title: 'Clock reset to 0:20', body: 'A late bid came in, so everyone gets 20 more seconds. No last-second sniping.' })] });
    sfx.notify();
  }
}

function rivalBid(slug: string, who: string, amount: number) {
  const l = state.lots[slug];
  const now = Date.now();
  const bids = [...l.bids, { id: ++seq, by: who, amount, at: now }];
  let current = amount;
  let leader = who;
  let you = l.you;
  const name = rival(who).name;
  const car = lotName(lotBySlug(slug)!);

  if (l.leader === 'you') {
    const max = you.max;
    if (max !== null && max >= amount) {
      // Your max still beats them: Ato bids for you, only as much as needed.
      const auto = Math.min(max, amount + increment(amount));
      bids.push({ id: ++seq, by: 'you', amount: auto, at: now + 1, auto: true });
      current = auto;
      leader = 'you';
      setRoot({ notices: [...state.notices, notice(slug, { kind: 'auto', title: `Ato bid ${usd(auto)} for you`, body: `${name} bid ${usd(amount)} on the ${car}. You’re still ahead, within your ${usd(max)} max.` })] });
      sfx.auto();
    } else {
      setRoot({
        ledger: [...state.ledger, entry(slug, 'Hold returned', you.held)],
        notices: [
          ...state.notices.filter((n) => !(n.kind === 'outbid' && n.slug === slug)),
          notice(slug, { kind: 'outbid', title: `Outbid at ${usd(amount)}`, body: `${name} went higher on the ${car}. Your ${usd(you.held)} hold is back in your wallet.`, rebid: nextBid(amount) }),
        ],
      });
      you = { ...you, held: 0, max: null };
      sfx.outbid();
    }
  }
  setLot(slug, { bids, current, leader, you });
  softClose(slug, now);
}

export type PlaceResult = 'ok' | 'late' | 'funds' | 'closed';

export function placeBid(slug: string, amount: number, mode: 'once' | 'max'): PlaceResult {
  const l = state.lots[slug];
  if (!l || l.phase !== 'live') return 'closed';
  // Someone bid first: refuse, and never bid more than the amount you chose.
  if (amount < nextBid(l.current)) return 'late';
  const now = Date.now();
  const leading = l.leader === 'you';
  let current = l.current;
  let max: number | null = null;
  if (mode === 'once') current = amount;
  else { max = amount; if (!leading) current = nextBid(l.current); }
  const hold = holdFor(max ?? amount);
  const prevHold = l.you.held;
  if (hold - prevHold > available(state)) return 'funds';

  const bids = current !== l.current || !leading ? [...l.bids, { id: ++seq, by: 'you', amount: current, at: now }] : l.bids;
  const ledger = hold === prevHold ? state.ledger : [...state.ledger, entry(slug, prevHold ? 'Hold raised' : 'Hold for your bid', -(hold - prevHold))];
  let story = l.story;
  let counterAt = l.counterAt;
  if (story === 'none') { story = 'first'; counterAt = now + 4200; }
  else if (story === 'countered') story = 'rebid';
  setLot(slug, { current, leader: 'you', bids, you: { max, held: hold, bids: l.you.bids + 1 }, story, counterAt });
  setRoot({ ledger, notices: state.notices.filter((n) => !(n.kind === 'outbid' && n.slug === slug)) });
  softClose(slug, now);
  if (!state.watch.includes(slug)) setRoot({ watch: [slug, ...state.watch] });
  emit();
  sfx.bid();
  return 'ok';
}

export function dismiss(id: number) {
  setRoot({ notices: state.notices.filter((n) => n.id !== id) });
  emit();
}

export function closeResult(slug: string) {
  setRoot({ results: state.results.filter((s) => s !== slug) });
  emit();
}

export function toggleWatch(slug: string) {
  const watch = state.watch.includes(slug) ? state.watch.filter((s) => s !== slug) : [slug, ...state.watch];
  setRoot({ watch });
  try { localStorage.setItem(WATCH_KEY, JSON.stringify(watch)); } catch { /* private mode */ }
  emit();
}

export function restart() {
  state = fresh(state.watch);
  emit();
}

/** Tests and demos: close an auction now, as if its clock ran out. */
export function endNow(slug: string) {
  if (state.lots[slug]?.phase === 'live') { finish(slug, Date.now()); emit(); }
}

function finish(slug: string, now: number) {
  const l = state.lots[slug];
  const won = l.leader === 'you';
  const phase: Phase = won ? 'won' : l.you.bids > 0 ? 'lost' : 'sold';
  if (phase === 'lost' && l.you.held) setRoot({ ledger: [...state.ledger, entry(slug, 'Hold returned', l.you.held)] });
  setLot(slug, { phase, you: won ? l.you : { ...l.you, held: 0 }, endAt: Math.min(l.endAt, now) });
  if (won) setRoot({ orders: { ...state.orders, [slug]: { slug, stage: 'unpaid', total: total(l.current), stageAt: now } } });
  setRoot({ notices: state.notices.filter((n) => n.slug !== slug) });
  if (phase !== 'sold') {
    setRoot({ results: [...state.results, slug] });
    if (won) sfx.win(); else sfx.lost();
  }
}

function tickLot(slug: string, now: number) {
  const l = state.lots[slug];
  if (l.phase !== 'live') return;
  const left = l.endAt - now;
  if (left <= 0) { finish(slug, now); return; }
  if (Math.random() < 0.012) setLot(slug, { watching: Math.max(3, l.watching + (Math.random() < 0.56 ? 1 : -1)) });

  const featured = slug === LOTS[0].slug;
  if (l.story === 'none') {
    // Background bidding until you join in.
    if (now >= l.nextAt && l.current < l.ceiling && left > 9000) {
      const step = Math.random() < 0.22 ? 2 : 1;
      let amount = l.current;
      for (let i = 0; i < step; i++) amount = nextBid(amount);
      const who = pick(RIVALS.filter((r) => r.id !== l.leader)).id;
      setLot(slug, { nextAt: now + gap(left, featured) });
      rivalBid(slug, who, amount);
    } else if (left <= 8000 && l.late < LATE_MAX && Math.random() < 0.08) {
      setLot(slug, { late: l.late + 1 });
      rivalBid(slug, pick(RIVALS.filter((r) => r.id !== l.leader)).id, nextBid(l.current));
    }
  } else if (l.story === 'first' && l.counterAt !== null && now >= l.counterAt) {
    // Right after your first bid, someone counters. With a low max, they beat it.
    const max = l.you.max;
    const amount = max !== null && max < l.current + 1500 ? max + increment(max) : nextBid(l.current);
    setLot(slug, { story: 'countered', counterAt: null });
    if (l.leader === 'you') rivalBid(slug, pick(RIVALS).id, amount);
    if (state.lots[slug].leader === 'you') setLot(slug, { story: 'rebid' });
  } else if (l.story === 'rebid' && l.leader === 'you' && left <= 9000) {
    // A late challenger, once. After that the car is yours if you stay on top.
    setLot(slug, { story: 'challenged' });
    rivalBid(slug, pick(RIVALS.filter((r) => r.id !== l.bids[l.bids.length - 2]?.by)).id, nextBid(l.current));
  }
}

function tick() {
  const now = Date.now();
  for (const slug of Object.keys(state.lots)) tickLot(slug, now);
  // Transfers land: the money is in (or out), and moves from Processing to Transactions.
  if (state.transfers.some((x) => !x.done && now >= x.doneAt)) {
    let balance = state.balance;
    const transfers = state.transfers.map((x) => {
      if (x.done || now < x.doneAt) return x;
      balance += x.kind === 'in' ? x.amount : -x.amount;
      return { ...x, done: true };
    });
    setRoot({ balance, transfers });
    sfx.notify();
  }
  // Orders move along on their own: escrow, pickup, on the way, delivered.
  for (const o of Object.values(state.orders)) {
    const ms = STAGE_MS[o.stage];
    if (ms && now - o.stageAt >= ms) advanceOrder(o.slug);
  }
  // Old notices fade away on their own.
  const keep = state.notices.filter((n) => now - n.at < (n.kind === 'outbid' ? 9000 : 5500));
  setRoot({ now, notices: keep.length === state.notices.length ? state.notices : keep });
  emit();
}

let timer: number | undefined;
export function startEngine() {
  if (timer) return;
  timer = window.setInterval(tick, 250);
}

const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const getAuction = () => state;
export const useAuction = () => useSyncExternalStore(subscribe, () => state);
/** One car's auction. Re-renders only when that car changes. */
export const useLive = (slug: string) => useSyncExternalStore(subscribe, () => state.lots[slug]);
export const useNow = () => useSyncExternalStore(subscribe, () => state.now);
export const useWatch = () => useSyncExternalStore(subscribe, () => state.watch);

export type Standing = 'none' | 'winning' | 'outbid';
export const standingOf = (l: LotLive): Standing => (l.leader === 'you' ? 'winning' : l.you.bids > 0 ? 'outbid' : 'none');
