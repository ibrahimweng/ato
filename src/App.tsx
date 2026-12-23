import { useCallback, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { BidSheet, BottomBar, LivePanel, Notices, type CtaAction } from './components/Bid';
import { TopBar, Toasts } from './components/Chrome';
import { Condition, DealMeter, Fees, Findings, Footer, History, LiveBids, Pickup, Specs, TitleBlock, Trust } from './components/Details';
import { Gallery, Lightbox } from './components/Gallery';
import { Result } from './components/Result';
import { placeBid, restart, useAuction } from './lib/auction';
import { popFrom } from './lib/confetti';
import { useIsDesktop } from './lib/hooks';

export default function App() {
  const phase = useAuction().phase;
  const desktop = useIsDesktop();
  const ctaRef = useRef<HTMLButtonElement>(null);
  const galleryRef = useRef<HTMLDivElement>(null);
  const [sheet, setSheet] = useState<null | 'once' | 'max'>(null);
  const [media, setMedia] = useState(0);
  const [pin, setPin] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<number | null>(null);

  const celebrateBid = () => requestAnimationFrame(() => popFrom(ctaRef.current));

  const onAction = useCallback((x: CtaAction) => {
    if (x.kind === 'sheet') setSheet(x.mode);
    else { placeBid(x.amount, 'once'); celebrateBid(); }
  }, []);

  const onPlace = (amount: number, mode: 'once' | 'max') => {
    placeBid(amount, mode);
    setSheet(null);
    setTimeout(celebrateBid, 380);
  };

  const onRebid = (amount: number) => { placeBid(amount, 'once'); celebrateBid(); };

  const onJump = useCallback((mediaIndex: number, pinId: string) => {
    setMedia(mediaIndex);
    setPin(pinId);
    galleryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const replay = useCallback(() => {
    setSheet(null);
    setLightbox(null);
    setMedia(0);
    setPin(null);
    restart();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const expand = useCallback(() => setLightbox(media), [media]);
  const closeSheet = useCallback(() => setSheet(null), []);

  return (
    <MotionConfig reducedMotion="user">
      <TopBar onReplay={replay} />
      <main className="page" id="top">
        <div className="main-col">
          <div ref={galleryRef} className="gallery-anchor">
            <Gallery index={media} onIndex={setMedia} pin={pin} onPin={setPin} onExpand={expand} />
          </div>
          <TitleBlock />
          <DealMeter />
          {!desktop && <LiveBids />}
          <Findings onJump={onJump} />
          <Condition />
          <History />
          <Fees />
          <Specs />
          <Trust />
          <Pickup />
          <Footer onReplay={replay} />
        </div>
        {desktop && (
          <aside className="side-col">
            <LivePanel onAction={onAction} open={sheet !== null} ctaRef={ctaRef} onMore={() => setSheet('once')} />
          </aside>
        )}
      </main>
      {!desktop && <BottomBar onAction={onAction} open={sheet !== null} ctaRef={ctaRef} />}

      <AnimatePresence>
        {sheet && phase === 'live' && <BidSheet key="sheet" anchor={ctaRef} mode={sheet} desktop={desktop} onClose={closeSheet} onPlace={onPlace} />}
      </AnimatePresence>
      <Notices onRebid={onRebid} />
      <AnimatePresence>
        {lightbox !== null && <Lightbox key="lightbox" start={lightbox} onClose={(i) => { setMedia(i); setLightbox(null); }} />}
      </AnimatePresence>
      <AnimatePresence>
        {phase !== 'live' && <Result key="result" onReplay={replay} />}
      </AnimatePresence>
      <Toasts />
    </MotionConfig>
  );
}
