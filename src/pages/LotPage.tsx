// One car. On a laptop, one screen: the car's name centred on top, the 3D car in the middle
// with the price, the clock and Place a bid right under it, the real photos on the left and
// the live bids on the right. Then the quiet pills for the details. On a phone and tablet:
// one column, with the buy bar stuck to the bottom.

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Bookmark } from 'lucide-react';
import { BidRow, BuyBar } from '../components/Bid';
import { EASE } from '../components/Bits';
import { Credits, EnginePill, Footer, Overview, TitleBlock } from '../components/Details';
import { Car3D, Photos, slideForFinding } from '../components/Gallery';
import { usePins } from '../components/Pins';
import { BidHistory, LiveBids } from '../components/Ticker';
import { PINS_3D } from '../data/bmw';
import type { Finding, Lot } from '../data/types';
import { toggleWatch, useWatch } from '../lib/auction';
import { useWide } from '../lib/hooks';
import { LotProvider } from '../lib/lot';
import { backToList, navigate } from '../lib/router';
import { sfx } from '../lib/sound';

/** True while the element is mostly on screen. */
function useOnScreen(el: HTMLElement | null, ratio = 0.35) {
  const [on, setOn] = useState(true);
  useEffect(() => {
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOn(e.intersectionRatio > ratio), { threshold: [0, ratio, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, [el, ratio]);
  return on;
}

export function LotPage({ lot, onReplay }: { lot: Lot; onReplay: () => void }) {
  const wide = useWide();
  const watched = useWatch().includes(lot.slug);
  const [photo, setPhoto] = useState(0);
  const [history, setHistory] = useState(false);
  const pins3d = usePins();
  const pinsPhoto = usePins();
  const [carEl, setCarEl] = useState<HTMLDivElement | null>(null);
  const [photosEl, setPhotosEl] = useState<HTMLDivElement | null>(null);
  const carOn = useOnScreen(carEl);
  const photosOn = useOnScreen(photosEl);
  const stageRef = useRef<HTMLElement>(null);

  // The pins and their cards are for looking at the car. Scroll away and they step aside.
  const { onPin: pin3d, onHover: hover3d } = pins3d;
  const { onPin: pinPhoto, onHover: hoverPhoto } = pinsPhoto;
  useEffect(() => { if (!carOn) { pin3d(null); hover3d(null); } }, [carOn, pin3d, hover3d]);
  useEffect(() => { if (!photosOn) { pinPhoto(null); hoverPhoto(null); } }, [photosOn, pinPhoto, hoverPhoto]);

  // A repair job, tapped: show where it is, on the 3D car if it has a pin there, else on its photo.
  const show = useCallback((f: Finding) => {
    const on3d = !!lot.has3d && !!PINS_3D[f.id];
    const i = slideForFinding(lot, f);
    if (on3d) { pinPhoto(null); pin3d(f.id); }
    else if (i >= 0) { pin3d(null); setPhoto(i); pinPhoto(f.id); }
    const el = on3d || wide ? stageRef.current : photosEl;
    const top = (el?.getBoundingClientRect().top ?? 0) + window.scrollY - 76;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }, [lot, wide, photosEl, pin3d, pinPhoto]);

  const fade = (d: number) => ({ initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, ease: EASE, delay: d } });

  const photos = (
    <div ref={setPhotosEl} className="stage-photos">
      <Photos lot={lot} index={photo} onIndex={setPhoto} api={pinsPhoto} visible={photosOn} />
    </div>
  );

  return (
    <LotProvider value={lot}>
      <main className={`lot-page ${wide ? 'is-wide' : ''}`}>
        <section className="stage" ref={stageRef}>
          <motion.div className="stage-head" {...fade(0)}>
            <button type="button" className="back" onClick={() => { sfx.tap(); backToList(); }}>
              <ArrowLeft size={16} aria-hidden /> All cars
            </button>
            <TitleBlock lot={lot} />
            <div className="stage-tools">
              <EnginePill lot={lot} />
              <button type="button" className={`watch-pill ${watched ? 'on' : ''}`} onClick={() => { sfx.tap(); toggleWatch(lot.slug); }} aria-pressed={watched} aria-label={watched ? 'Watching this car' : 'Watch this car'}>
                <Bookmark size={14} aria-hidden /> <span>{watched ? 'Watching' : 'Watch'}</span>
              </button>
            </div>
          </motion.div>

          <div className="stage-grid">
            {wide && <motion.div className="stage-left" {...fade(0.1)}>{photos}</motion.div>}
            <motion.div className="stage-centre" {...fade(0.04)}>
              <div ref={setCarEl} className="stage-car">
                <Car3D lot={lot} api={pins3d} visible={carOn} />
              </div>
              {wide && <BidRow lot={lot} />}
            </motion.div>
            {wide && (
              <motion.aside className="stage-live" {...fade(0.14)}>
                <LiveBids slug={lot.slug} onAll={() => setHistory(true)} rows={10} />
              </motion.aside>
            )}
          </div>
          {!wide && <motion.div {...fade(0.1)}>{photos}</motion.div>}
        </section>

        <motion.div className="lot-body" {...fade(0.18)}>
          <Overview lot={lot} onShow={show} />
          <Footer onReplay={onReplay} onCapture={() => navigate('/capture')} credits={<Credits lot={lot} />} />
        </motion.div>
      </main>
      {!wide && <BuyBar lot={lot} onAll={() => setHistory(true)} />}
      <AnimatePresence>{history && <BidHistory slug={lot.slug} onClose={() => setHistory(false)} />}</AnimatePresence>
    </LotProvider>
  );
}
