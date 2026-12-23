import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { BuyBar, Notices } from './components/Bid';
import { Capture } from './components/Capture';
import { TopBar, type Mode } from './components/Chrome';
import { EnginePill, Footer, More, Provenance, Sections, TitleBlock } from './components/Details';
import { usePins } from './components/Pins';
import { Result } from './components/Result';
import { Ring, slideFor } from './components/Ring';
import { Ticker } from './components/Ticker';
import type { Finding } from './data/lot';
import { placeBid, restart, useAuction } from './lib/auction';

/** Wide enough for the live bids to sit beside the page. */
const WIDE = '(min-width: 1280px)';
function useWide() {
  return useSyncExternalStore(
    (f) => { const m = window.matchMedia(WIDE); m.addEventListener('change', f); return () => m.removeEventListener('change', f); },
    () => window.matchMedia(WIDE).matches,
  );
}

export default function App() {
  const phase = useAuction().phase;
  const wide = useWide();
  const heroRef = useRef<HTMLElement>(null);
  const [mode, setMode] = useState<Mode>('bidder');
  const [index, setIndex] = useState(0);
  const [showPins, setShowPins] = useState(true);
  const [heroVisible, setHeroVisible] = useState(true);
  const [resultOpen, setResultOpen] = useState(true);
  const pins = usePins();
  const { onPin, onHover } = pins;

  useEffect(() => { if (phase !== 'live') setResultOpen(true); }, [phase]);

  // Pins and their cards are for looking at the car. Once you scroll down, they get out of the way.
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setHeroVisible(e.intersectionRatio > 0.45), { threshold: [0, 0.45, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, [mode]);
  useEffect(() => { if (!heroVisible) { onPin(null); onHover(null); } }, [heroVisible, onPin, onHover]);

  const show = useCallback((f: Finding) => {
    setShowPins(true);
    setIndex(slideFor(f.photo));
    onPin(f.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [onPin]);

  const replay = useCallback(() => {
    setIndex(0); onPin(null); setMode('bidder');
    restart();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [onPin]);

  return (
    <MotionConfig reducedMotion="user">
      <TopBar mode={mode} onReplay={replay} onExitCapture={() => setMode('bidder')} />
      {mode === 'capture' ? (
        <Capture onView={() => { restart(); onPin(null); setMode('bidder'); setIndex(0); window.scrollTo({ top: 0 }); }} />
      ) : (
        <>
          <main className="page">
            <section ref={heroRef} className="hero" aria-label="The car">
              <EnginePill />
              <Ring index={index} onIndex={setIndex} api={pins} showPins={showPins} onTogglePins={() => { setShowPins((v) => !v); onPin(null); }} visible={heroVisible} />
              <Provenance />
            </section>
            <div className="content">
              <TitleBlock />
              <Sections onShow={show} />
              <More />
              <Footer onReplay={replay} onCapture={() => { setMode('capture'); window.scrollTo({ top: 0 }); }} />
            </div>
          </main>
          {wide && <Ticker />}
          <BuyBar showLatest={!wide} />
          <Notices onRebid={(a) => placeBid(a, 'once')} />
        </>
      )}
      <AnimatePresence>
        {phase !== 'live' && resultOpen && mode === 'bidder' && <Result key="result" onReplay={replay} onClose={() => setResultOpen(false)} />}
      </AnimatePresence>
    </MotionConfig>
  );
}
