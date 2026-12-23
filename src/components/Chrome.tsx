import { motion } from 'motion/react';
import { RotateCcw } from 'lucide-react';
import { sfx } from '../lib/sound';
import { spring } from './Bits';

export type Mode = 'bidder' | 'capture';

export function Logo() {
  return (
    <span className="logo" aria-label="Ato">
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
        <circle cx="11" cy="11" r="10" fill="var(--ink)" />
        <path d="M6.5 14.5 L11 6 L15.5 14.5" stroke="var(--bg)" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      ato
    </span>
  );
}

export function TopBar({ mode, onMode, onReplay }: { mode: Mode; onMode: (m: Mode) => void; onReplay: () => void }) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Logo />
        <div className="seg seg-top" role="tablist" aria-label="Who is using Ato">
          {(['bidder', 'capture'] as const).map((m) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} className={mode === m ? 'on' : ''} onClick={() => { sfx.tap(); onMode(m); }}>
              {mode === m && <motion.span layoutId="mode-pill" className="seg-pill" transition={spring} />}
              <span>{m === 'bidder' ? 'Bidder' : 'Capture'}</span>
            </button>
          ))}
        </div>
        <button type="button" className="icon-btn" onClick={() => { sfx.tap(); onReplay(); }} aria-label="Start the demo again" title="Start the demo again">
          <RotateCcw size={16} />
        </button>
      </div>
    </header>
  );
}
