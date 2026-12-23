import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { BidBar, BidCard, BidHistory, Notices } from './components/Bid';
import { Capture } from './components/Capture';
import { TopBar, type Mode } from './components/Chrome';
import { Damage, EngineAndCodes, Estimate, Footer, More, RepairSummary, TitleBlock, Underside } from './components/Details';
import { Media, type Tab } from './components/Media';
import { Result } from './components/Result';
import type { Finding, PhotoId } from './data/lot';
import { placeBid, restart, useAuction } from './lib/auction';
import { useIsDesktop } from './lib/hooks';
import type { Plan } from './lib/money';

export default function App() {
  const phase = useAuction().phase;
  const desktop = useIsDesktop();
  const mediaRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>('bidder');
  const [tab, setTab] = useState<Tab>('photos');
  const [photo, setPhoto] = useState<PhotoId>('hero');
  const [pin, setPin] = useState<string | null>(null);
  const [plan, setPlan] = useState<Plan>('fix');
  const [resultOpen, setResultOpen] = useState(true);

  useEffect(() => { if (phase !== 'live') setResultOpen(true); }, [phase]);

  const show = useCallback((f: Finding) => {
    setTab('photos');
    setPhoto(f.photo);
    setPin(f.id);
    mediaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const openEstimate = useCallback(() => {
    const el = document.getElementById('estimate') as HTMLDetailsElement | null;
    if (el) { el.open = true; el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }, []);

  const replay = useCallback(() => {
    setTab('photos'); setPhoto('hero'); setPin(null); setMode('bidder');
    restart();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <TopBar mode={mode} onMode={setMode} onReplay={replay} />
      {mode === 'capture' ? (
        <Capture onView={() => { restart(); setPin(null); setMode('bidder'); setTab('3d'); window.scrollTo({ top: 0 }); }} />
      ) : (
        <>
          <main className="page">
            <div className="main-col">
              <div ref={mediaRef} className="media-anchor">
                <Media tab={tab} onTab={(t) => { setTab(t); setPin(null); }} photo={photo} onPhoto={(p) => { setPhoto(p); setPin(null); }} pin={pin} onPin={setPin} />
              </div>
              <TitleBlock />
              <RepairSummary onEstimate={openEstimate} />
              {!desktop && <section className="card"><BidHistory limit={3} /></section>}
              <Damage onShow={show} />
              <section className="card fold-card"><Estimate /></section>
              <EngineAndCodes />
              <Underside />
              <More />
              <Footer onReplay={replay} />
            </div>
            {desktop && (
              <aside className="side-col">
                <BidCard plan={plan} onPlan={setPlan} />
              </aside>
            )}
          </main>
          {!desktop && <BidBar plan={plan} onPlan={setPlan} />}
          <Notices onRebid={(a) => placeBid(a, 'once')} />
        </>
      )}
      <AnimatePresence>
        {phase !== 'live' && resultOpen && mode === 'bidder' && <Result key="result" onReplay={replay} onClose={() => setResultOpen(false)} />}
      </AnimatePresence>
    </MotionConfig>
  );
}
