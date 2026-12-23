// Everything under the photos. Five pills: All shows four short cards (one answer and
// one picture each); a pill swaps in that part in full. Nothing is said twice.

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, CreditCard, FileText, MapPin, Pause, Play, ShieldCheck } from 'lucide-react';
import { LABOR_RATE, estimate, lotName, specs, type Finding, type Lot } from '../data/types';
import { usd } from '../lib/money';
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

/* ---------- the four short cards: one answer, one picture, three lines at most ---------- */

type Part = 'all' | 'repair' | 'engine' | 'under' | 'car';

function Card({ label, onMore, children, className = '' }: { label: string; onMore: () => void; children: React.ReactNode; className?: string }) {
  return (
    <article className={`sum card ${className}`}>
      <header className="sum-head">
        <h3>{label}</h3>
        <button type="button" className="sum-more" onClick={onMore}>See all <ArrowRight size={13} aria-hidden /></button>
      </header>
      {children}
    </article>
  );
}

function RepairCard({ lot, onMore, onShow }: { lot: Lot; onMore: () => void; onShow: (f: Finding) => void }) {
  const est = estimate(lot);
  const jobs = lot.findings
    .filter((f) => f.severity !== 'ok')
    .map((f) => ({ f, cost: f.parts + Math.round(f.hours * LABOR_RATE) }))
    .sort((x, y) => y.cost - x.cost);
  const damage = lot.damage2 ? `${lot.damage} and ${lot.damage2.toLowerCase()}` : lot.damage;
  const partsShare = Math.round((est.parts / est.total) * 100);
  return (
    <Card label="Repair" onMore={onMore}>
      <p className="sum-big">{usd(est.total)}</p>
      <p className="sum-sub">{damage} damage · worth about {usd(lot.retail)} once fixed</p>
      <div className="split" aria-label={`Parts ${usd(est.parts)}, labor ${usd(est.labor)}`}>
        <div className="split-bar" aria-hidden><span style={{ width: `${partsShare}%` }} /><span /></div>
        <div className="split-legend">
          <span><i className="k-parts" aria-hidden />Parts {usd(est.parts)}</span>
          <span><i className="k-labor" aria-hidden />Labor {usd(est.labor)} · {Math.round(est.hours)} h</span>
        </div>
      </div>
      <ul className="sum-rows">
        {jobs.slice(0, 3).map(({ f, cost }) => (
          <li key={f.id}>
            <button type="button" onClick={() => { sfx.tap(); onShow(f); }}>
              <SeverityDot severity={f.severity} size="sm" />
              <span className="sum-row-main">{f.title}</span>
              <span className="sum-row-side">{usd(cost)}</span>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function EngineCard({ lot, onMore }: { lot: Lot; onMore: () => void }) {
  const tone = lot.runs === 'Runs and drives' ? 'good' : lot.runs === 'Starts' ? 'warn' : 'bad';
  const groups = new Map<string, { tone: 'bad' | 'warn'; n: number }>();
  for (const c of lot.codes) {
    const g = groups.get(c.system) ?? { tone: c.tone, n: 0 };
    g.n += 1;
    if (c.tone === 'bad') g.tone = 'bad';
    groups.set(c.system, g);
  }
  const deployed = lot.airbags === 'Deployed';
  const airbagChip = deployed || lot.codesClean.includes('airbags') || [...groups.keys()].some((k) => /airbag/i.test(k));
  const n = lot.codes.length;
  const sub = n
    ? `${n} fault ${n === 1 ? 'code' : 'codes'}${lot.codesClean.includes('engine') ? ', none from the engine' : ''}`
    : lot.codesNote ? 'Built before scanner ports' : 'No fault codes stored';
  return (
    <Card label="Engine" onMore={onMore}>
      <p className={`sum-big ${tone}`}>{lot.runs}</p>
      <p className="sum-sub">{sub}</p>
      <ul className="systems" aria-label="Systems checked at capture">
        {lot.codesClean.map((s) => <li key={s} className="sys-ok"><Check size={12} aria-hidden />{cap(s)}</li>)}
        {deployed && <li className="sys-bad"><i aria-hidden />Airbags deployed</li>}
        {[...groups].filter(([s]) => !(deployed && /airbag/i.test(s))).map(([s, g]) => <li key={s} className={`sys-${g.tone}`}><i aria-hidden />{s}<b>{g.n}</b></li>)}
        {!airbagChip && lot.airbags === 'Intact' && <li className="sys-ok"><Check size={12} aria-hidden />Airbags intact</li>}
      </ul>
    </Card>
  );
}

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

function UnderCard({ lot, onMore }: { lot: Lot; onMore: () => void }) {
  const under = lot.underside ?? [];
  const bad = under.filter((u) => u.tone !== 'good');
  return (
    <Card label="Underside" onMore={onMore} className="sum-under">
      <div className="sum-under-body">
        <UnderMap lot={lot} className="under-mini" />
        <div>
          <p className={`sum-big ${bad.length ? '' : 'good'}`}>{under.length - bad.length} of {under.length} straight</p>
          <ul className="sum-rows plain">
            {bad.slice(0, 2).map((u) => <li key={u.id} className="wrap"><span className="dot-bad" aria-hidden /><span className="sum-row-main"><strong>{u.label}</strong> · {u.status.charAt(0).toLowerCase() + u.status.slice(1)}</span></li>)}
            {bad.length === 0 && <li className="wrap"><span className="dot-good" aria-hidden /><span className="sum-row-main">No bends, leaks or rust found</span></li>}
          </ul>
        </div>
      </div>
    </Card>
  );
}

function CarCard({ lot, onMore }: { lot: Lot; onMore: () => void }) {
  const accidents = lot.history.filter((h) => /collision|impact|rollover/i.test(h.what)).length;
  const tow = lot.runs !== 'Runs and drives';
  const steps = [
    { icon: <CreditCard size={14} aria-hidden />, k: 'Pay', v: '2 days' },
    { icon: <MapPin size={14} aria-hidden />, k: tow ? 'Tow it' : 'Collect', v: lot.city },
    { icon: <FileText size={14} aria-hidden />, k: 'Title', v: 'by mail' },
  ];
  return (
    <Card label="Car & pickup" onMore={onMore}>
      <p className="sum-big">{lot.odometer.toLocaleString('en-US')} mi</p>
      <p className="sum-sub">{lot.title} title · {lot.state} · {lot.keys ? 'key works' : 'no key'} · {accidents ? `${accidents} accident on record` : 'no accidents on record'}</p>
      <ol className="pickup">
        {steps.map((st) => <li key={st.k}><span className="pickup-ico">{st.icon}</span><span><strong>{st.k}</strong><small>{st.v}</small></span></li>)}
      </ol>
    </Card>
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
          <li>Pay within 2 business days by bank transfer or card.</li>
          <li>Collect from the yard in {lot.city}, {lot.state}, Monday to Saturday, 8am to 5pm.{lot.runs === 'Runs and drives' ? '' : ' Bring a tow truck or trailer.'}</li>
          <li>The {lot.title.toLowerCase()} title is mailed to you within 10 days.</li>
        </ul>
      </section>
    </>
  );
}

/* ---------- the pills and what they show ---------- */

export function Overview({ lot, onShow }: { lot: Lot; onShow: (f: Finding) => void }) {
  const [part, setPart] = useState<Part>('all');
  const box = useRef<HTMLElement>(null);
  const parts: { id: Part; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'repair', label: 'Repair' },
    { id: 'engine', label: 'Engine' },
    ...(lot.underside ? [{ id: 'under' as Part, label: 'Underside' }] : []),
    { id: 'car', label: 'Car & pickup' },
  ];

  const pick = useCallback((p: Part) => {
    if (p === part) return;
    sfx.tap();
    setPart(p);
    // Deep in a long part? Glide back up so the new part starts right under the pills.
    const el = box.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    const bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top')) || 64;
    if (top < bar) window.scrollTo({ top: top + window.scrollY - bar - 4, behavior: 'smooth' });
  }, [part]);

  const cards = [
    <RepairCard key="repair" lot={lot} onMore={() => pick('repair')} onShow={onShow} />,
    <EngineCard key="engine" lot={lot} onMore={() => pick('engine')} />,
    ...(lot.underside ? [<UnderCard key="under" lot={lot} onMore={() => pick('under')} />] : []),
    <CarCard key="car" lot={lot} onMore={() => pick('car')} />,
  ];

  return (
    <section className="overview" ref={box} aria-label="About this car">
      <div className="pills-bar">
        <div className="filters" role="tablist" aria-label="Show">
          {parts.map((p) => (
            <button key={p.id} type="button" role="tab" aria-selected={part === p.id} className={part === p.id ? 'on' : ''} onClick={() => pick(p.id)}>
              {part === p.id && <motion.span layoutId="filter-pill" className="filter-pill" transition={spring} />}
              <span>{p.label}</span>
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={part}
          className={part === 'all' ? 'all-view' : 'section-stack'}
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } }}
          exit={{ opacity: 0, y: 8, transition: { duration: 0.18, ease: EASE } }}
        >
          {part === 'all' && (
            <>
              <p className="facts-summary"><ShieldCheck size={15} aria-hidden /><span><strong>Verified capture</strong> · {lot.capturePhotos} photos on site, {lot.captured}{lot.has3d ? ', built into 3D' : ''}. {lot.summary}</span></p>
              <div className={`sum-grid n${cards.length}`}>
                {cards.map((c, i) => (
                  <motion.div key={c.key} className="sum-cell" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE, delay: 0.05 * i }}>{c}</motion.div>
                ))}
              </div>
            </>
          )}
          {part === 'repair' && <><RepairEstimate lot={lot} onShow={onShow} /><PartsOut lot={lot} /></>}
          {part === 'engine' && <EngineElectronics lot={lot} />}
          {part === 'under' && <Underside lot={lot} />}
          {part === 'car' && <CarFull lot={lot} />}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

export function Credits({ lot }: { lot: Lot }) {
  return (
    <p className="credits">
      {lot.credits.map((c, i) => (
        <span key={c.url}>
          {i > 0 && ' · '}{c.what}: “{c.title}” by {c.author}, <a href={c.url} target="_blank" rel="noreferrer">source</a>, <a href={c.licenseUrl} target="_blank" rel="noreferrer">{c.license}</a>
        </span>
      ))}
      {lot.slug !== 'bmw-m5-2003' ? '. Plates and people blurred, colors softened.' : '. The photos are of a similar E39, standing in for the capturer’s; the engine sound is another BMW M engine.'}
    </p>
  );
}

export function Footer({ onReplay, onCapture }: { onReplay: () => void; onCapture: () => void }) {
  return (
    <footer className="footer">
      <p className="footer-line">Ato. For people who fix things.</p>
      <div className="footer-links">
        <button type="button" className="link-btn" onClick={onReplay}>Start the auctions again</button>
        <button type="button" className="link-btn" onClick={onCapture}>Capturing a car? Open Capture</button>
      </div>
      <p>Ato is a prototype. Listings, bidders, prices and estimates are made up. Photos are real, used under Creative Commons; see each car’s page and CREDITS.md.</p>
    </footer>
  );
}
