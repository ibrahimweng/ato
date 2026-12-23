import { useEffect, useState, useSyncExternalStore } from 'react';

function useMedia(q: string) {
  return useSyncExternalStore(
    (f) => { const m = window.matchMedia(q); m.addEventListener('change', f); return () => m.removeEventListener('change', f); },
    () => window.matchMedia(q).matches,
  );
}

/** Two columns on the car page: the bid panel sits beside the photos. */
export const useWide = () => useMedia('(min-width: 1100px)');
export const usePhone = () => useMedia('(max-width: 760px)');
export const useHover = () => useMedia('(hover: hover) and (pointer: fine)');

/** The size of an element, kept up to date. */
export function useSize(el: HTMLElement | null) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return size;
}

export const ago = (at: number, now: number) => {
  const s = Math.max(0, Math.floor((now - at) / 1000));
  if (s < 3) return 'now';
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h` : `${Math.floor(h / 24)}d`;
};
