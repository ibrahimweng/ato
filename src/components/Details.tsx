// Everything under the car. Five quiet pills, none chosen at first, so the car and the
// bid button stay the strongest things on the page. Tap one and that part slides up into
// view under the pills; Full detail shows every part. Tap it again to fold it away.

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, Pause, Play, ShieldCheck, Star } from 'lucide-react';
import { sellerFor } from '../data/people';
import { openLegal, openSeller } from '../lib/sheets';
import { newVisitor } from '../lib/account';
import { Sticker } from './Stickers';
import { LABOR_RATE, estimate, lotName, specs, type Finding, type Lot } from '../data/types';
import { usd } from '../lib/money';
import { useSize } from '../lib/hooks';
import { sfx } from '../lib/sound';
import { EASE, Fold, SeverityDot, spring } from './Bits';

/* ---------- the engine: a mechanic hears a lot in a cold start ---------- */

const secs = (len: string) => { const [m, x] = len.split(':').map(Number); return m * 60 + x; };
const clock = (n: number) => `${Math.floor(n / 60)}:${String(Math.max(0, Math.ceil(n % 60))).padStart(2, '0')}`;

export function EnginePill({ lot }: { lot: Lot }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    const up = () => setT(a.duration ? a.currentTime / a.duration : 0);
    const end = () => { setPlaying(false); setT(0); };
    a.addEventListener('timeupdate', up);
    a.addEventListener('ended', end);
    return () => { a.removeEventListener('timeupdate', up); a.removeEventListener('ended', end); };
  }, []);
  if (!lot.engineAudio) return null;
  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    sfx.tap();
    if (a.paused) { void a.play(); setPlaying(true); } else { a.pause(); setPlaying(false); }
  };
  const total = secs(lot.engineAudio.length);
  return (
    <div className={`engine-pill ${playing ? 'playing' : ''}`} style={{ ['--p' as string]: t }}>
      <button type="button" className="play" onClick={toggle} aria-label={playing ? 'Pause the cold start' : 'Play the cold start'}>
        {playing ? <Pause size={14} /> : <Play size={14} />}
      </button>
      <span className="engine-text"><strong>Cold start</strong><small>{playing ? 'Playing' : 'Recording'}</small></span>
      <span className="engine-len">{playing || t > 0 ? clock(total * (1 - t)) : lot.engineAudio.length}</span>
      <audio ref={audio} src={lot.engineAudio.src} preload="none" />
    </div>
  );
}

/* ---------- the title, for screens without the side panel ---------- */

export function TitleBlock({ lot }: { lot: Lot }) {
  return (
    <header className="title-block">
      <span className="kicker">Lot {lot.number} · {lot.city}, {lot.state}</span>
      <h1>{lotName(lot)}</h1>
      <p className="trim">{lot.trim}</p>
    </header>
  );
}

/* ---------- each part in full ---------- */

function RepairRow({ f, onShow }: { f: Finding; onShow: (f: Finding) => void }) {
  const cost = f.parts + Math.round(f.hours * LABOR_RATE);
  return (
    <li>
      <button type="button" className="job" onClick={() => { sfx.tap(); onShow(f); }}>
        <SeverityDot severity={f.severity} no={f.no} />
        <span className="job-main"><strong>{f.title}</strong><span>{f.action} · {f.part}</span></span>
        <span className="job-cost">{f.severity === 'ok' ? 'Fine' : usd(cost)}</span>
        <ArrowRight size={14} className="job-go" aria-hidden />
      </button>
    </li>
  );
}

function RepairEstimate({ lot, onShow }: { lot: Lot; onShow: (f: Finding) => void }) {
  const jobs = lot.findings.filter((f) => f.severity !== 'ok');
  const fine = lot.findings.filter((f) => f.severity === 'ok');
  const est = estimate(lot);
  return (
    <section className="card section" aria-labelledby="repair-h">
      <div className="section-head">
        <h2 id="repair-h">Repair estimate</h2>
        <span className="section-total">{usd(est.total)}</span>
      </div>
      <p className="section-lede">Tap a job to see it on the car.</p>
      <ul className="jobs">
        {jobs.map((f) => <RepairRow key={f.id} f={f} onShow={onShow} />)}
        {lot.extra.map((l) => (
          <li key={l.title} className="job job-plain">
            <span className="dot-plain" aria-hidden />
            <span className="job-main"><strong>{l.title}</strong><span>{l.action} · {l.note}</span></span>
            <span className="job-cost">{usd(l.parts + Math.round(l.hours * LABOR_RATE))}</span>
            <span className="job-go" aria-hidden />
          </li>
        ))}
      </ul>
      <dl className="totals">
        <div><dt>Parts, used OEM</dt><dd>{usd(est.parts)}</dd></div>
        <div><dt>Labor, {Math.round(est.hours)} h at {usd(LABOR_RATE)}/h</dt><dd>{usd(est.labor)}</dd></div>
        <div className="sum"><dt>To put it back on the road</dt><dd>{usd(est.total)}</dd></div>
      </dl>
      {fine.length > 0 && (
        <Fold title={`${fine.length} ${fine.length === 1 ? 'area' : 'areas'} checked and fine`}>
          <ul className="jobs">{fine.map((f) => <RepairRow key={f.id} f={f} onShow={onShow} />)}</ul>
        </Fold>
      )}
    </section>
  );
}

const list = (a: string[]) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} or ${a[a.length - 1]}` : a[0]);

function EngineElectronics({ lot }: { lot: Lot }) {
  return (
    <section className="card section" aria-labelledby="engine-h">
      <div className="section-head">
        <h2 id="engine-h">Engine and electronics</h2>
        <span className="section-meta">Read at capture</span>
      </div>
      <div className="engine-listen"><EnginePill lot={lot} /></div>
      <div className="status-row">
        {lot.runs !== 'Won’t start' && <span className="status good"><Check size={14} /> {lot.runs === 'Runs and drives' ? 'Starts, idles and drives' : 'Starts and idles'}</span>}
        {lot.codesClean.length > 0 && <span className="status good"><Check size={14} /> No codes from the {list(lot.codesClean)}</span>}
      </div>
      {lot.codesNote && <p className="section-lede">{lot.codesNote}</p>}
      {lot.codes.length > 0 && (
        <ul className="codes">
          {lot.codes.map((c) => {
            const [head, ...rest] = c.meaning.split('. ');
            return (
              <li key={c.code} className={`tone-${c.tone}`}>
                <code>{c.code}</code>
                <span><strong>{head}</strong>{rest.length > 0 && <small>{rest.join('. ')}</small>}</span>
                <span className="code-sys">{c.system}</span>
              </li>
            );
          })}
        </ul>
      )}
      {lot.codes.length === 0 && !lot.codesNote && <p className="section-lede">No fault codes stored.</p>}
    </section>
  );
}

const ZONES: Record<string, React.ReactNode> = {
  'rail-l': <rect x="58" y="40" width="10" height="200" rx="4" />,
  'rail-r': <rect x="112" y="40" width="10" height="200" rx="4" />,
  'sill-l': <rect x="30" y="92" width="12" height="104" rx="5" />,
  subframe: <rect x="54" y="46" width="72" height="36" rx="8" />,
  oilpan: <rect x="77" y="54" width="26" height="22" rx="5" />,
  exhaust: <path d="M90 90 L90 236 M80 240 L100 240" strokeWidth="5" fill="none" strokeLinecap="round" />,
  tank: <rect x="64" y="186" width="52" height="30" rx="8" />,
};

function Underside({ lot }: { lot: Lot }) {
  const [hot, setHot] = useState<string | null>(null);
  const under = lot.underside ?? [];
  const bad = under.filter((u) => u.tone !== 'good').length;
  return (
    <section className="card section" aria-labelledby="under-h">
      <div className="section-head">
        <h2 id="under-h">Underside</h2>
        <span className="section-meta">{under.length - bad} of {under.length} straight</span>
      </div>
      <div className="under">
        <UnderMap lot={lot} hot={hot} onHot={setHot} />
        <ul className="under-list">
          {under.map((u) => (
            <li key={u.id} className={`tone-${u.tone} ${hot === u.id ? 'hot' : ''}`} onMouseEnter={() => setHot(u.id)} onMouseLeave={() => setHot(null)}>
              <i aria-hidden /><span className="under-label">{u.label}</span><span className="under-status">{u.status}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------- the underside map ---------- */

type Part = 'full' | 'repair' | 'engine' | 'under' | 'car';

function UnderMap({ lot, hot, onHot, className = '' }: { lot: Lot; hot?: string | null; onHot?: (id: string | null) => void; className?: string }) {
  const under = lot.underside ?? [];
  return (
    <svg viewBox="0 0 180 280" className={`under-map ${className}`} role="img" aria-label="Underside, seen from above with the front at the top">
      <rect x="26" y="18" width="128" height="248" rx="40" className="body" />
      <rect x="138" y="92" width="12" height="104" rx="5" className="zone-fill tone-good" />
      {under.map((u) => (
        <g key={u.id} className={`zone tone-${u.tone} ${hot === u.id ? 'hot' : ''}`} onMouseEnter={() => onHot?.(u.id)} onMouseLeave={() => onHot?.(null)}>{ZONES[u.id]}</g>
      ))}
    </svg>
  );
}

/* ---------- each part in full ---------- */

function PartsOut({ lot }: { lot: Lot }) {
  if (!lot.partsOut) return null;
  const total = lot.partsOut.reduce((s, p) => s + p.value, 0);
  return (
    <section className="card section" aria-labelledby="parts-h">
      <div className="section-head">
        <h2 id="parts-h">If you part it out</h2>
        <span className="section-total">{usd(total)}</span>
      </div>
      <ul className="calc">{lot.partsOut.map((p) => <li key={p.part}><span>{p.part}</span><span>{usd(p.value)}</span></li>)}</ul>
      <p className="fine">Typical used prices for these parts over the last 90 days.</p>
    </section>
  );
}

function SellerRow({ lot }: { lot: Lot }) {
  const seller = sellerFor(lot.slug);
  return (
    <button type="button" className="seller-row" onClick={() => { sfx.tap(); openSeller(seller.id); }}>
      <span className="seller-mark sm" aria-hidden><ShieldCheck size={15} /></span>
      <span className="seller-row-main"><strong>Sold by {seller.name}</strong><small><Star size={11} className="star-on" aria-hidden /> {seller.rating} · {seller.sold} cars sold · since {seller.since}</small></span>
      <span className="seller-row-go">Reviews <ArrowRight size={14} aria-hidden /></span>
    </button>
  );
}

function CarFull({ lot }: { lot: Lot }) {
  return (
    <>
      <section className="card section" aria-labelledby="specs-h">
        <div className="section-head"><h2 id="specs-h">Specs</h2><span className="section-meta">VIN {lot.vin}</span></div>
        <dl className="specs">{specs(lot).filter(([k]) => k !== 'VIN').map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </section>
      <section className="card section" aria-labelledby="hist-h">
        <div className="section-head"><h2 id="hist-h">History</h2></div>
        <ol className="timeline">{lot.history.map((h) => <li key={h.when}><span className="when">{h.when}</span><strong>{h.what}</strong><span>{h.note}</span></li>)}</ol>
      </section>
      <section className="card section" aria-labelledby="pick-h">
        <div className="section-head"><h2 id="pick-h">Pickup and payment</h2><span className="section-meta">{lot.city}, {lot.state}</span></div>
        <ul className="steps">
          <li>Pay within 2 days from your wallet, in USDC or USDT on Solana. It goes into escrow, not to the seller.</li>
          <li>Ato Haul picks it up from the yard in {lot.city} and brings it to you{lot.runs === 'Runs and drives' ? '' : ' on a flatbed'}. You can track it all the way.</li>
          <li>Check it over when it arrives. Confirm it matches, and escrow pays the seller. The {lot.title.toLowerCase()} title follows within 10 days.</li>
        </ul>
        <SellerRow lot={lot} />
      </section>
    </>
  );
}

/* ---------- the pills and what they show ---------- */

export function Overview({ lot, onShow }: { lot: Lot; onShow: (f: Finding) => void }) {
  const [part, setPart] = useState<Part | null>(null);
  const box = useRef<HTMLElement>(null);
  const parts: { id: Part; label: string }[] = [
    { id: 'full', label: 'Full detail' },
    { id: 'repair', label: 'Repair' },
    { id: 'engine', label: 'Engine' },
    ...(lot.underside ? [{ id: 'under' as Part, label: 'Underside' }] : []),
    { id: 'car', label: 'Car & pickup' },
  ];

  // A pill only changes what's under the pills. The page never scrolls by itself; the space
  // eases open, closed or to the new size, and the new part rises gently into it.
  const pick = useCallback((p: Part) => {
    sfx.tap();
    setPart((cur) => (cur === p ? null : p));
  }, []);
  const [inner, setInner] = useState<HTMLDivElement | null>(null);
  const { h } = useSize(inner);

  return (
    <section className="overview" ref={box} aria-label="About this car">
      <div className="pills-bar">
        <div className="filters quiet" role="tablist" aria-label="Show">
          {parts.map((p) => (
            <button key={p.id} type="button" role="tab" aria-selected={part === p.id} className={part === p.id ? 'on' : ''} onClick={() => pick(p.id)}>
              {part === p.id && <motion.span layoutId="filter-pill" className="filter-pill" transition={spring} />}
              <span>{p.label}</span>
            </button>
          ))}
        </div>
      </div>

      <motion.div className="parts-box" initial={false} animate={{ height: part ? h + 8 : 0 }} transition={{ duration: 0.6, ease: EASE }}>
      <div className="parts-inner" ref={setInner}>
      <AnimatePresence mode="popLayout" initial={false}>
        {part && (
          <motion.div
            key={part}
            className="section-stack"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE, delay: 0.06 } }}
            exit={{ opacity: 0, transition: { duration: 0.22, ease: EASE } }}
          >
            {(part === 'full' || part === 'repair') && <><RepairEstimate lot={lot} onShow={onShow} /><PartsOut lot={lot} /></>}
            {(part === 'full' || part === 'engine') && <EngineElectronics lot={lot} />}
            {(part === 'full' || part === 'under') && lot.underside && <Underside lot={lot} />}
            {(part === 'full' || part === 'car') && <CarFull lot={lot} />}
          </motion.div>
        )}
      </AnimatePresence>
      </div>
      </motion.div>
    </section>
  );
}

/** The footer on every page: one line, two links, and a tiny link to the legal modal. */
export function Footer({ onReplay, onCapture }: { onReplay: () => void; onCapture: () => void }) {
  return (
    <footer className="footer">
      <div className="footer-top">
        <p className="footer-line">Ato. For people who fix things.</p>
        <Sticker name="wrench" size={116} rot={-6} className="footer-sticker" />
      </div>
      <div className="footer-links">
        <button type="button" className="link-btn" onClick={onReplay}>Start the auctions again</button>
        <button type="button" className="link-btn" onClick={onCapture}>Capturing a car? Open Capture</button>
        <button type="button" className="link-btn" onClick={() => { sfx.tap(); newVisitor(); window.scrollTo({ top: 0 }); }}>See the intro again</button>
      </div>
      <p className="footer-legal">
        A prototype: listings, bidders and prices are made up. ·{' '}
        <button type="button" className="tiny-link" onClick={() => { sfx.tap(); openLegal('terms'); }}>Terms</button> ·{' '}
        <button type="button" className="tiny-link" onClick={() => { sfx.tap(); openLegal('privacy'); }}>Privacy</button> ·{' '}
        <button type="button" className="tiny-link" onClick={() => { sfx.tap(); openLegal('credits'); }}>Credits</button>
      </p>
    </footer>
  );
}
