import { useSyncExternalStore } from 'react';

const DESKTOP = '(min-width: 980px)';

export function useIsDesktop() {
  return useSyncExternalStore(
    (f) => { const m = window.matchMedia(DESKTOP); m.addEventListener('change', f); return () => m.removeEventListener('change', f); },
    () => window.matchMedia(DESKTOP).matches,
  );
}

export const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const ago = (at: number, now: number) => {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 5) return 'now';
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  return m < 60 ? `${m}m ago` : `${Math.round(m / 60)}h ago`;
};
