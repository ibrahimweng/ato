import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, RotateCcw, Share, Volume2, VolumeX, Wallet as WalletIcon } from 'lucide-react';
import { WALLET } from '../data/lot';
import { useAuction } from '../lib/auction';
import { useMuted } from '../lib/hooks';
import { usd } from '../lib/money';
import { setMuted, sfx } from '../lib/sound';
import { Rolling } from './Bits';

export function Logo({ small }: { small?: boolean }) {
  return (
    <span className={`logo ${small ? 'is-small' : ''}`} aria-label="Ato">
      <span className="logo-mark" aria-hidden>
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          <path d="M17 44 L31 16 L45 44" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="47" cy="17" r="6" fill="#FFD43B" stroke="#1C1433" strokeWidth="3" />
        </svg>
      </span>
      <span className="logo-word" aria-hidden>ato</span>
    </span>
  );
}

export function toast(text: string) {
  window.dispatchEvent(new CustomEvent('ato-toast', { detail: text }));
}

export function Toasts() {
  const [items, setItems] = useState<{ id: number; text: string }[]>([]);
  const id = useRef(0);
  useEffect(() => {
    const on = (e: Event) => {
      const text = (e as CustomEvent<string>).detail;
      const n = ++id.current;
      setItems((x) => [...x.slice(-1), { id: n, text }]);
      setTimeout(() => setItems((x) => x.filter((i) => i.id !== n)), 2400);
    };
    window.addEventListener('ato-toast', on);
    return () => window.removeEventListener('ato-toast', on);
  }, []);
  return (
    <div className="toasts" aria-live="polite">
      <AnimatePresence>
        {items.map((t) => (
          <motion.div key={t.id} className="toast" initial={{ opacity: 0, y: 20, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.95 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }}>
            {t.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

function Wallet() {
  const a = useAuction();
  const free = WALLET - a.you.held;
  const fresh = a.released && a.now - a.released.at < 2600;
  return (
    <div className="wallet" title="Your Ato wallet" aria-label={`Wallet: ${usd(free)} free${a.you.held ? `, ${usd(a.you.held)} held` : ''}`}>
      <WalletIcon size={15} className="wallet-icon" aria-hidden />
      <span className="wallet-label">Wallet</span>
      <Rolling value={free} className="wallet-amount" />
      {a.you.held > 0 && <span className="wallet-held">{usd(a.you.held)} held</span>}
      <AnimatePresence>
        {fresh && (
          <motion.span key={a.released!.at} className="wallet-float" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: -18 }} exit={{ opacity: 0, y: -30 }} transition={{ duration: 0.9 }}>
            +{usd(a.released!.amount)}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

export function TopBar({ onReplay }: { onReplay: () => void }) {
  const muted = useMuted();
  const share = async () => {
    sfx.tap();
    const data = { title: 'Ato · 2007 Ford Mustang Shelby GT', url: window.location.href };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(data.url); toast('Link copied'); }
    } catch { /* closed the share sheet */ }
  };
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <motion.button type="button" className="round-btn icon-only only-mobile" whileTap={{ scale: 0.88 }} onClick={() => { sfx.tap(); toast('This prototype has one car'); }} aria-label="Back">
          <ChevronLeft size={22} />
        </motion.button>
        <Logo />
        <nav className="topnav only-desktop" aria-label="Main">
          <a href="#top" className="is-active">Live auctions</a>
          <a href="#top" onClick={(e) => { e.preventDefault(); toast('Not in this prototype'); }}>Watchlist</a>
          <a href="#top" onClick={(e) => { e.preventDefault(); toast('Not in this prototype'); }}>My bids</a>
        </nav>
        <div className="topbar-right">
          <Wallet />
          <motion.button type="button" className="round-btn icon-only" whileTap={{ scale: 0.88 }} onClick={() => { setMuted(!muted); if (muted) setTimeout(() => sfx.tap(), 30); }} aria-pressed={!muted} aria-label={muted ? 'Turn sound on' : 'Turn sound off'}>
            {muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
          </motion.button>
          <motion.button type="button" className="round-btn icon-only" whileTap={{ scale: 0.88 }} onClick={share} aria-label="Share">
            <Share size={18} />
          </motion.button>
          <motion.button type="button" className="round-btn only-desktop" whileTap={{ scale: 0.9 }} onClick={() => { sfx.tap(); onReplay(); }}>
            <RotateCcw size={16} /> <span className="round-btn-text">Replay</span>
          </motion.button>
        </div>
      </div>
    </header>
  );
}
