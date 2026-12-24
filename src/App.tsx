import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Notices } from './components/Bid';
import { EASE } from './components/Bits';
import { Capture } from './components/Capture';
import { TopBar } from './components/Chrome';
import { Result } from './components/Result';
import { WinScreen } from './components/Win';
import { OrderSheet, SellerSheet } from './components/Order';
import { LegalModal } from './components/Legal';
import { Intro, Signup } from './components/Welcome';
import { lotBySlug } from './data/lots';
import { lotName } from './data/types';
import { closeResult, restart, useAuction } from './lib/auction';
import { setPrefs } from './lib/prefs';
import { navigate, useRoute } from './lib/router';
import { ListPage } from './pages/ListPage';
import { LotPage } from './pages/LotPage';

export default function App() {
  const route = useRoute();
  const { results, lots } = useAuction();
  const lot = route.name === 'lot' ? lotBySlug(route.slug) : undefined;
  const [run, setRun] = useState(0);

  useEffect(() => {
    document.title = lot ? `${lotName(lot)} · Ato` : route.name === 'capture' ? 'Capture · Ato' : 'Ato · Cars worth fixing';
  }, [lot, route.name]);
  // An old or mistyped car link goes to the list.
  useEffect(() => { if (route.name === 'lot' && !lot) navigate('/'); }, [route, lot]);

  const replay = useCallback(() => {
    restart();
    setRun((n) => n + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const key = route.name === 'lot' ? `lot-${route.slug}-${run}` : `${route.name}-${run}`;
  const result = results[0];

  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.4, ease: EASE }}>
      <TopBar onReplay={replay} onWatching={() => { setPrefs({ tab: 'watching' }); navigate('/'); }} />
      {/* Each page fades in where the last one was; the card's photo flies over the top. */}
      <motion.div key={key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.36, ease: EASE }}>
        {route.name === 'list' && <ListPage />}
        {route.name === 'lot' && lot && <LotPage lot={lot} onReplay={replay} />}
        {route.name === 'capture' && <Capture onView={() => { restart(); setRun((n) => n + 1); navigate('/lot/bmw-m5-2003'); }} />}
      </motion.div>
      {route.name !== 'capture' && <Notices />}
      <AnimatePresence>
        {result && route.name !== 'capture' && lots[result].phase === 'won' && (
          <WinScreen key={result} slug={result} onClose={() => closeResult(result)} />
        )}
        {result && route.name !== 'capture' && lots[result].phase !== 'won' && (
          <Result
            key={result}
            slug={result}
            onReplay={() => { closeResult(result); replay(); }}
            onClose={() => closeResult(result)}
            onBrowse={() => { closeResult(result); navigate('/'); }}
          />
        )}
      </AnimatePresence>
      <OrderSheet />
      <SellerSheet />
      <LegalModal />
      <Signup />
      <Intro />
    </MotionConfig>
  );
}
