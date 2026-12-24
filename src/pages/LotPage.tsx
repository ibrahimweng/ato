// One car. On a laptop, one screen laid out exactly like the 1440 x 797 Figma frame (design C)
// and zoomed with the window: the photo card on the left with the car's name under the photos,
// the big 3D car in the middle with the price, the clock and Place a bid under it, the live
// bids on the right, then the quiet pills. On a phone and tablet: one column, with the buy bar
// stuck to the bottom.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Bookmark } from 'lucide-react';
import { BidRow, BuyBar } from '../components/Bid';
import { EASE } from '../components/Bits';
import { withAccount } from '../lib/account';
import { Footer, Overview, TitleBlock } from '../components/Details';
import { Car3D, Photos, slideForFinding } from '../components/Gallery';
import { usePins } from '../components/Pins';
import { BidHistory, LiveBids } from '../components/Ticker';
import { PINS_3D } from '../data/bmw';
import type { Finding, Lot } from '../data/types';
import { toggleWatch, useWatch } from '../lib/auction';
import { useWide } from '../lib/hooks';
import { LotProvider } from '../lib/lot';
import { incoming } from '../lib/flight';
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

/** The Figma frame's unit: 1 at 1440 wide, growing with the window, and shrinking if the
 *  window is too short to show the whole first screen (header to pills, 797 tall). */
function useFrameUnit(on: boolean) {
  const [u, setU] = useState(1);
  useLayoutEffect(() => {
    if (!on) return;
    const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top')) || 64;
    const fit = () => {
      // The body, not the window: the space kept for a scrollbar is not the page's.
      const w = document.body.clientWidth || document.documentElement.clientWidth;
      setU(Math.max(0.72, Math.min(w / 1440, (window.innerHeight - top) / 733)));
    };
    fit();
    // The width changes when a scrollbar comes or goes too, without a resize.
    const ro = new ResizeObserver(fit);
    ro.observe(document.body);
    window.addEventListener('resize', fit);
    return () => { ro.disconnect(); window.removeEventListener('resize', fit); };
  }, [on]);
  return u;
}

export function LotPage({ lot, onReplay }: { lot: Lot; onReplay: () => void }) {
  const wide = useWide();
  const u = useFrameUnit(wide);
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
  // When the card's photo is flying in, the photos must already be where they end up: no slide.
  const [flying] = useState(() => incoming(lot.slug));
  const leftFade = flying
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.4, ease: EASE } }
    : fade(0.1);

  const photos = (
    <div ref={setPhotosEl} className="stage-photos">
      <Photos lot={lot} index={photo} onIndex={setPhoto} api={pinsPhoto} visible={photosOn} />
    </div>
  );
  const back = (
    <button type="button" className="back" onClick={() => { sfx.tap(); backToList(); }}>
      <ArrowLeft size={16} aria-hidden /> All cars
    </button>
  );
  const tools = (
    <div className="stage-tools">
      <button type="button" className={`watch-pill ${watched ? 'on' : ''}`} onClick={() => { sfx.tap(); withAccount('watch', lot.slug, () => toggleWatch(lot.slug)); }} aria-pressed={watched} aria-label={watched ? 'Watching this car' : 'Watch this car'}>
        <Bookmark size={14} aria-hidden /> <span>{watched ? 'Watching' : 'Watch'}</span>
      </button>
    </div>
  );

  return (
    <LotProvider value={lot}>
      <main className={`lot-page ${wide ? 'is-wide' : ''}`} style={wide ? { ['--u' as string]: `${u}px` } : undefined}>
        {wide ? (
          // Laptop: design C. Every piece sits where the Figma frame puts it, in frame units.
          <section className="stage stage-wide" ref={stageRef}>
            <motion.div className="sw-back" {...fade(0)}>{back}</motion.div>
            <motion.div className="sw-car" ref={setCarEl} {...fade(0.04)}>
              <Car3D lot={lot} api={pins3d} visible={carOn} />
            </motion.div>
            <motion.div className="sw-card" {...leftFade}>
              {photos}
              <TitleBlock lot={lot} />
            </motion.div>
            <motion.div className="sw-bid" {...fade(0.1)}><BidRow lot={lot} /></motion.div>
            <motion.aside className="sw-live" {...fade(0.14)}>
              <LiveBids slug={lot.slug} onAll={() => setHistory(true)} scroll watch={{ on: watched, toggle: () => { sfx.tap(); withAccount('watch', lot.slug, () => toggleWatch(lot.slug)); } }} />
            </motion.aside>
          </section>
        ) : (
          <section className="stage" ref={stageRef}>
            <motion.div className="stage-head" {...fade(0)}>
              {back}
              <TitleBlock lot={lot} />
              {tools}
            </motion.div>
            <motion.div className="stage-car" ref={setCarEl} {...fade(0.04)}>
              <Car3D lot={lot} api={pins3d} visible={carOn} />
            </motion.div>
            <motion.div {...leftFade}>{photos}</motion.div>
          </section>
        )}

        <motion.div className="lot-body" {...fade(0.18)}>
          <Overview lot={lot} onShow={show} />
          <Footer onReplay={onReplay} onCapture={() => navigate('/capture')} />
        </motion.div>
      </main>
      {!wide && <BuyBar lot={lot} onAll={() => setHistory(true)} />}
      <AnimatePresence>{history && <BidHistory slug={lot.slug} onClose={() => setHistory(false)} />}</AnimatePresence>
    </LotProvider>
  );
}
