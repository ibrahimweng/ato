// One car. On a laptop: photos and details on the left, the bid panel stays on the right.
// On a phone: one column, with the buy bar stuck to the bottom.

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Bookmark } from 'lucide-react';
import { BidPanel, BuyBar } from '../components/Bid';
import { EASE } from '../components/Bits';
import { Credits, EnginePill, Facts, Footer, More, Sections, TitleBlock } from '../components/Details';
import { Gallery, slideForFinding } from '../components/Gallery';
import { usePins } from '../components/Pins';
import { BidHistory } from '../components/Ticker';
import type { Finding, Lot } from '../data/types';
import { toggleWatch, useWatch } from '../lib/auction';
import { useWide } from '../lib/hooks';
import { LotProvider } from '../lib/lot';
import { backToList, navigate } from '../lib/router';
import { sfx } from '../lib/sound';

export function LotPage({ lot, onReplay }: { lot: Lot; onReplay: () => void }) {
  const wide = useWide();
  const watched = useWatch().includes(lot.slug);
  const galRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [showPins, setShowPins] = useState(true);
  const [visible, setVisible] = useState(true);
  const [history, setHistory] = useState(false);
  const pins = usePins();
  const { onPin, onHover } = pins;

  // The pins and their cards are for looking at the car. Scroll down and they step aside.
  useEffect(() => {
    const el = galRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.intersectionRatio > 0.4), { threshold: [0, 0.4, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => { if (!visible) { onPin(null); onHover(null); } }, [visible, onPin, onHover]);

  const show = useCallback((f: Finding) => {
    setShowPins(true);
    setIndex(slideForFinding(lot, f));
    onPin(f.id);
    const top = (galRef.current?.getBoundingClientRect().top ?? 0) + window.scrollY - 88;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }, [lot, onPin]);

  const fade = (d: number) => ({ initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, ease: EASE, delay: d } });

  return (
    <LotProvider value={lot}>
      <main className={`lot-page ${wide ? 'is-wide' : ''}`}>
        <div className="lot-main">
          <motion.div className="lot-top" {...fade(0)}>
            <button type="button" className="back" onClick={() => { sfx.tap(); backToList(); }}>
              <ArrowLeft size={16} aria-hidden /> All cars
            </button>
            <div className="lot-top-right">
              <EnginePill lot={lot} />
              <button type="button" className={`watch-pill ${watched ? 'on' : ''}`} onClick={() => { sfx.tap(); toggleWatch(lot.slug); }} aria-pressed={watched}>
                <Bookmark size={14} aria-hidden /> {watched ? 'Watching' : 'Watch'}
              </button>
            </div>
          </motion.div>

          <div ref={galRef}>
            <Gallery lot={lot} index={index} onIndex={setIndex} api={pins} showPins={showPins} onTogglePins={() => { setShowPins((v) => !v); onPin(null); }} visible={visible} />
          </div>

          {!wide && <motion.div {...fade(0.08)}><TitleBlock lot={lot} /></motion.div>}
          <motion.div {...fade(0.12)}><Facts lot={lot} /></motion.div>
          <motion.div {...fade(0.16)}><Sections lot={lot} onShow={show} /></motion.div>
          <More lot={lot} />
          <Credits lot={lot} />
          <Footer onReplay={onReplay} onCapture={() => navigate('/capture')} />
        </div>

        {wide && (
          <motion.div className="lot-side" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease: EASE, delay: 0.1 }}>
            <BidPanel lot={lot} onAll={() => setHistory(true)} />
          </motion.div>
        )}
      </main>
      {!wide && <BuyBar lot={lot} onAll={() => setHistory(true)} />}
      <AnimatePresence>{history && <BidHistory slug={lot.slug} onClose={() => setHistory(false)} />}</AnimatePresence>
    </LotProvider>
  );
}
