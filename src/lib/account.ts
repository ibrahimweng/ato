// Your Ato account. Anyone can browse; you sign up the first time you bid or watch a car,
// and land right back where you were. Kept in this browser only (it's a demo).

import { useSyncExternalStore } from 'react';
import { solAddress } from './chain';

export type User = {
  method: 'email' | 'apple' | 'google';
  email: string;
  first: string;
  last: string;
  dob: string;
  /** ID and selfie checked, and the address on the licence. */
  verified: boolean;
  city: string;
  wallet: string;
};
export type SignupReason = 'bid' | 'watch' | 'menu';
type Account = { introSeen: boolean; user: User | null; signup: { reason: SignupReason; car?: string } | null };

const KEY = 'ato.account.v1';
const load = (): Account => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (raw && typeof raw === 'object') return { introSeen: !!raw.introSeen, user: raw.user ?? null, signup: null };
  } catch { /* first visit */ }
  return { introSeen: false, user: null, signup: null };
};

let state: Account = load();
const subs = new Set<() => void>();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ introSeen: state.introSeen, user: state.user })); } catch { /* private mode */ } };
const set = (patch: Partial<Account>) => { state = { ...state, ...patch }; save(); subs.forEach((f) => f()); };

export const useAccount = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => state);
export const getAccount = () => state;
export const signedIn = () => !!state.user?.verified;

export const markIntroSeen = () => set({ introSeen: true });

// What to do once sign-up finishes: open the bid editor, save the car.
let pending: (() => void) | null = null;

export function openSignup(reason: SignupReason, car?: string, then?: () => void) {
  pending = then ?? null;
  set({ signup: { reason, car }, introSeen: true });
}
export function closeSignup() {
  pending = null;
  set({ signup: null });
}
/** Run `then` now if you're signed in, or after you sign up. */
export function withAccount(reason: SignupReason, car: string | undefined, then: () => void) {
  if (signedIn()) then();
  else openSignup(reason, car, then);
}
export function finishSignup(u: Omit<User, 'wallet'>) {
  const go = pending;
  pending = null;
  set({ user: { ...u, wallet: solAddress(`ato-${u.email}`) }, signup: null });
  if (go) window.setTimeout(go, 520);
}
/** Start over as a first-time visitor: the intro shows again. */
export function newVisitor() {
  pending = null;
  set({ introSeen: false, user: null, signup: null });
}
