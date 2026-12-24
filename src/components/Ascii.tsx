// The Ato mark in ASCII: the logo's circle and chevron, the name, and a wrench under it.
// It scrambles into place, one column at a time, like a terminal printing it.

import { useEffect, useMemo, useRef, useState } from 'react';

const ART = [
  "      .-\"\"\"\"\"-.                _",
  "    .'    ^    '.         __ _| |_ ___",
  "   /     / \\     \\       / _` | __/ _ \\",
  "  |     /   \\     |     | (_| | || (_) |",
  "   \\   /     \\   /       \\__,_|\\__\\___/",
  "    '.         .'",
  "      '-.....-'         cars worth fixing",
  "",
  "  .-.                                       __",
  " ( o )=====================================(__>",
  "  '-'"
];

// Which characters are the chevron, drawn in the accent colour.
const MARK = new Set(["1:10", "2:9", "2:11", "3:8", "3:12", "4:7", "4:13"]);
const NOISE = '#%&*+=-:;/\\<>01xo';

export function AsciiMark({ className = '', play = true, dark = true }: { className?: string; play?: boolean; dark?: boolean }) {
  const width = useMemo(() => Math.max(...ART.map((l) => l.length)), []);
  const [k, setK] = useState(play ? 0 : 1);
  const raf = useRef(0);
  useEffect(() => {
    if (!play) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setK(1); return; }
    const t0 = performance.now();
    let last = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / 1400);
      // About 30 frames a second is plenty for a terminal.
      if (t - last > 32 || p === 1) { setK(p); last = t; }
      if (p < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [play]);

  return (
    <pre className={`ascii-mark ${dark ? 'dark' : ''} ${className}`} aria-label="Ato. Cars worth fixing." role="img">
      {ART.map((line, y) => (
        <span key={y} className="ascii-line">
          {line.padEnd(width).split('').map((ch, x) => {
            if (ch === ' ') return ' ';
            // Each character settles when the sweep passes it, give or take a little.
            const at = (x / width) * 0.8 + ((x * 7 + y * 13) % 10) / 50;
            const shown = k >= at ? ch : k > at - 0.18 ? NOISE[(x * 3 + y * 5 + Math.floor(k * 40)) % NOISE.length] : ' ';
            const mark = MARK.has(`${y}:${x}`);
            return <span key={x} className={mark && shown === ch ? 'hot' : shown !== ch ? 'noise' : undefined}>{shown}</span>;
          })}
          {'\n'}
        </span>
      ))}
    </pre>
  );
}
