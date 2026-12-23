import { useSyncExternalStore } from 'react';
import { isMuted, subscribeMuted } from './sound';

const DESKTOP = '(min-width: 960px)';

export function useIsDesktop() {
  return useSyncExternalStore(
    (f) => { const m = window.matchMedia(DESKTOP); m.addEventListener('change', f); return () => m.removeEventListener('change', f); },
    () => window.matchMedia(DESKTOP).matches,
  );
}

export const useMuted = () => useSyncExternalStore(subscribeMuted, isMuted);

export const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const ago = (at: number, now: number) => {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 5) return 'now';
  if (s < 60) return `${s}s`;
  const m = Math.round(s / 60);
  return m < 60 ? `${m}m` : `${Math.round(m / 60)}h`;
};
