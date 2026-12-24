import { useSyncExternalStore } from 'react';

/** A tiny shared value anything can set and any component can read: which sheet is open. */
export function signal<T>(initial: T) {
  let value = initial;
  const subs = new Set<() => void>();
  return {
    get: () => value,
    set(v: T) { value = v; subs.forEach((f) => f()); },
    use: () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => value),
  };
}
