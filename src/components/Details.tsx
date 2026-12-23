// Everything under the photos. Short, direct, no repeats: the key facts, then the
// summaries you can filter (repair estimate, engine and electronics, underside), then folds.

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, Pause, Play, ShieldCheck } from 'lucide-react';
import { ENGINE_PEAKS } from '../data/bmw';
import { LABOR_RATE, estimate, lotName, specs, type Finding, type Lot } from '../data/types';
import { usd } from '../lib/money';
import { sfx } from '../lib/sound';
import { Fold, SeverityDot, softSpring, spring } from './Bits';

/* ---------- the engine: a mechanic hears a lot in a cold start ---------- */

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
  const peaks = ENGINE_PEAKS.filter((_, i) => i % 3 === 0);
  return (
    <div className={`engine-pill ${playing ? 'playing' : ''}`}>
      <button type="button" className="play" onClick={toggle} aria-label={playing ? 'Pause the cold start' : 'Play the cold start'}>
        {playing ? <Pause size={14} /> : <Play size={14} />}
      </button>
      <span className="engine-text"><strong>Cold start</strong><small>Recorded at capture</small></span>
      <span className="wave" aria-hidden>
        {peaks.map((p, i) => <span key={i} style={{ height: `${14 + p * 86}%` }} className={i / peaks.length <= t ? 'past' : ''} />)}
      </span>
      <span className="engine-len">{lot.engineAudio.length}</span>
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

/* ---------- the key facts: what every buyer checks first ---------- */

export function Facts({ lot }: { lot: Lot }) {
  const est = estimate(lot);
  const items: [string, string, ('good' | 'bad' | 'warn')?][] = [
    ['Damage', lot.damage2 ? `${lot.damage}, ${lot.damage2.toLowerCase()}` : lot.damage, 'bad'],
    ['Runs', lot.runs, lot.runs === 'Runs and drives' ? 'good' : lot.runs === 'Starts' ? 'warn' : 'bad'],
    ['Title', `${lot.title} · ${lot.state}`],
    ['Odometer', `${lot.odometer.toLocaleString('en-US')} mi`],
    ['Keys', lot.keys ? 'Yes' : 'No', lot.keys ? undefined : 'warn'],
    ['Airbags', lot.airbags],
    ['Repair estimate', usd(est.total)],
    ['Value fixed, about', usd(lot.retail)],
  ];
  return (
    <section className="facts" aria-label="Key facts">
      <p className="facts-summary"><ShieldCheck size={15} aria-hidden /><span><strong>Verified capture</strong> · {lot.capturePhotos} photos on site, {lot.captured}{lot.has3d ? ', built into 3D' : ''}. {lot.summary}</span></p>
      <dl className="facts-grid">
        {items.map(([k, v, tone]) => (
          <div key={k}><dt>{k}</dt><dd className={tone ?? ''}>{v}</dd></div>
        ))}
      </dl>
    </section>
  );
}

/* ---------- the summaries ---------- */

type Filter = 'all' | 'repair' | 'engine' | 'under';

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
        <svg viewBox="0 0 180 280" className="under-map" role="img" aria-label="Underside, seen from above with the front at the top">
          <rect x="26" y="18" width="128" height="248" rx="40" className="body" />
          <rect x="138" y="92" width="12" height="104" rx="5" className="zone-fill tone-good" />
          {under.map((u) => (
            <g key={u.id} className={`zone tone-${u.tone} ${hot === u.id ? 'hot' : ''}`} onMouseEnter={() => setHot(u.id)} onMouseLeave={() => setHot(null)}>{ZONES[u.id]}</g>
          ))}
        </svg>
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

export function Sections({ lot, onShow }: { lot: Lot; onShow: (f: Finding) => void }) {
  const [filter, setFilter] = useState<Filter>('all');
  const show = (f: Filter) => filter === 'all' || filter === f;
  const filters: { id: Filter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'repair', label: 'Repair estimate' },
    { id: 'engine', label: 'Engine and electronics' },
    ...(lot.underside ? [{ id: 'under' as Filter, label: 'Underside' }] : []),
  ];
  const anim = { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 }, transition: softSpring };
  return (
    <div className="sections">
      <div className="filters" role="tablist" aria-label="Show">
        {filters.map((f) => (
          <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} className={filter === f.id ? 'on' : ''} onClick={() => { sfx.tap(); setFilter(f.id); }}>
            {filter === f.id && <motion.span layoutId="filter-pill" className="filter-pill" transition={spring} />}
            <span>{f.label}</span>
          </button>
        ))}
      </div>
      <div className="section-stack">
        <AnimatePresence mode="popLayout" initial={false}>
          {show('repair') && <motion.div key="repair" layout {...anim}><RepairEstimate lot={lot} onShow={onShow} /></motion.div>}
          {show('engine') && <motion.div key="engine" layout {...anim}><EngineElectronics lot={lot} /></motion.div>}
          {show('under') && lot.underside && <motion.div key="under" layout {...anim}><Underside lot={lot} /></motion.div>}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ---------- useful, not decisive: folded away ---------- */

export function More({ lot }: { lot: Lot }) {
  const partsValue = (lot.partsOut ?? []).reduce((s, p) => s + p.value, 0);
  const accidents = lot.history.filter((h) => /collision|impact|rollover/i.test(h.what)).length;
  return (
    <section className="more card">
      <Fold title="Specs" meta={`${lot.odometer.toLocaleString('en-US')} mi · ${lot.gearbox.toLowerCase()}`}>
        <dl className="specs">{specs(lot).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </Fold>
      <Fold title="History" meta={accidents ? `${accidents} accident on record` : 'No accidents on record'}>
        <ol className="timeline">{lot.history.map((h) => <li key={h.when}><span className="when">{h.when}</span><strong>{h.what}</strong><span>{h.note}</span></li>)}</ol>
      </Fold>
      {lot.partsOut && (
        <Fold title="If you part it out" meta={`Parts worth about ${usd(partsValue)}`}>
          <ul className="calc">{lot.partsOut.map((p) => <li key={p.part}><span>{p.part}</span><span>{usd(p.value)}</span></li>)}</ul>
          <p className="fine">Typical used prices for these parts over the last 90 days.</p>
        </Fold>
      )}
      <Fold title="Pickup and payment" meta="2 business days">
        <ul className="steps">
          <li>Pay within 2 business days by bank transfer or card.</li>
          <li>Collect from the yard in {lot.city}, {lot.state}, Monday to Saturday, 8am to 5pm.{lot.runs === 'Runs and drives' ? '' : ' Bring a tow truck or trailer.'}</li>
          <li>The {lot.title.toLowerCase()} title is mailed to you within 10 days.</li>
        </ul>
      </Fold>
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
