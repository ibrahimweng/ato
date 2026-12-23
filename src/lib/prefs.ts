// What the list remembers: grid or list, card size (kept for good), and the search,
// tab, sort and filters (kept for this visit, so going back to the list finds them as they were).

import { useSyncExternalStore } from 'react';
import type { Damage, Runs, TitleKind } from '../data/types';

export type View = 'grid' | 'list';
export type Tab = 'all' | 'live' | 'soon' | 'watching';
export type Sort = 'ending' | 'newest' | 'price' | 'repair' | 'watched';

export type Filters = {
  makes: string[];
  damage: Damage[];
  runs: Runs[];
  title: TitleKind[];
  maxPrice: number | null;
  maxMiles: number | null;
  yearMin: number | null;
  keys: boolean;
  has3d: boolean;
};

export type Prefs = { view: View; size: number; q: string; tab: Tab; sort: Sort; f: Filters };

export const NO_FILTERS: Filters = { makes: [], damage: [], runs: [], title: [], maxPrice: null, maxMiles: null, yearMin: null, keys: false, has3d: false };
const DEFAULTS: Prefs = { view: 'grid', size: 2, q: '', tab: 'all', sort: 'ending', f: NO_FILTERS };
const KEEP = 'ato-list-view';
const VISIT = 'ato-list-state';

function load(): Prefs {
  try {
    const kept = JSON.parse(localStorage.getItem(KEEP) ?? '{}') as Partial<Prefs>;
    const visit = JSON.parse(sessionStorage.getItem(VISIT) ?? '{}') as Partial<Prefs>;
    return { ...DEFAULTS, ...visit, ...kept, f: { ...NO_FILTERS, ...(visit.f ?? {}) } };
  } catch { return DEFAULTS; }
}

let prefs: Prefs = typeof window === 'undefined' ? DEFAULTS : load();
const subs = new Set<() => void>();

export function setPrefs(patch: Partial<Prefs>) {
  prefs = { ...prefs, ...patch };
  try {
    localStorage.setItem(KEEP, JSON.stringify({ view: prefs.view, size: prefs.size }));
    sessionStorage.setItem(VISIT, JSON.stringify({ q: prefs.q, tab: prefs.tab, sort: prefs.sort, f: prefs.f }));
  } catch { /* private mode */ }
  subs.forEach((f) => f());
}
export const setFilters = (patch: Partial<Filters>) => setPrefs({ f: { ...prefs.f, ...patch } });

export const usePrefs = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => prefs);

/** How many filters are on, for the button badge. */
export const filterCount = (f: Filters) =>
  f.makes.length + f.damage.length + f.runs.length + f.title.length + (f.maxPrice ? 1 : 0) + (f.maxMiles ? 1 : 0) + (f.yearMin ? 1 : 0) + (f.keys ? 1 : 0) + (f.has3d ? 1 : 0);

export const toggle = <T,>(a: T[], v: T) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]);
