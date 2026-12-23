// A tiny router: the car list at "/", each car at "/lot/<slug>", capture at "/capture".
// Going back to the list puts you where you were.

import { useSyncExternalStore } from 'react';

export type Route = { name: 'list' } | { name: 'lot'; slug: string } | { name: 'capture' };

export function parse(path: string): Route {
  const m = path.match(/^\/lot\/([a-z0-9-]+)\/?$/);
  if (m) return { name: 'lot', slug: m[1] };
  if (/^\/capture\/?$/.test(path)) return { name: 'capture' };
  return { name: 'list' };
}

let route = parse(typeof location === 'undefined' ? '/' : location.pathname);
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

const SCROLL = 'ato-list-scroll';
/** True when the page before this one, in this tab, was the list. */
let fromList = false;

if (typeof window !== 'undefined') {
  history.scrollRestoration = 'manual';
  window.addEventListener('popstate', () => {
    fromList = false;
    route = parse(location.pathname);
    emit();
    if (route.name === 'list') restoreListScroll();
    else window.scrollTo(0, 0);
  });
}

function restoreListScroll() {
  const y = Number(sessionStorage.getItem(SCROLL) ?? 0);
  // Twice: once now, once after the cards have laid out.
  requestAnimationFrame(() => { window.scrollTo(0, y); requestAnimationFrame(() => window.scrollTo(0, y)); });
}

export function navigate(path: string) {
  if (path === location.pathname) return;
  fromList = route.name === 'list';
  if (fromList) sessionStorage.setItem(SCROLL, String(window.scrollY));
  history.pushState(null, '', path);
  route = parse(path);
  emit();
  if (route.name === 'list') restoreListScroll();
  else window.scrollTo(0, 0);
}

/** Back to the list: use the browser's back when we came from it, so its place is kept. */
export function backToList() {
  if (fromList) history.back();
  else navigate('/');
}

export const useRoute = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => route);

/** A link that routes without reloading the page. */
export function onLink(e: React.MouseEvent, path: string, before?: () => void) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  e.preventDefault();
  before?.();
  navigate(path);
}
