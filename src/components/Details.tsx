// Everything under the hero. Short, direct, no repeats: the title, then three summaries
// you can filter (repair estimate, engine and electronics, underside), then folds.

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, Pause, Play, ShieldCheck } from 'lucide-react';
import { CODES, CODES_CLEAN, ENGINE_PEAKS, EXTRA_LINES, FINDINGS, HISTORY, LABOR_RATE, LOT, PARTS_OUT, PARTS_VALUE, REPAIR_HOURS, REPAIR_LABOR, REPAIR_PARTS, REPAIR_TOTAL, SPECS, UNDERSIDE, type Finding } from '../data/lot';
import { usd } from '../lib/money';
import { sfx } from '../lib/sound';
import { Fold, SeverityDot, spring } from './Bits';

/* ---------- the engine, at the top: a mechanic hears a lot in a cold start ---------- */

export function EnginePill() {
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
  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    sfx.tap();
    if (a.paused) { void a.play(); setPlaying(true); } else { a.pause(); setPlaying(false); }
  };
  const peaks = ENGINE_PEAKS.filter((_, i) => i % 2 === 0);
  return (
    <div className={`engine-pill ${playing ? 'playing' : ''}`}>
      <button type="button" className="play" onClick={toggle} aria-label={playing ? 'Pause the cold start' : 'Play the cold start'}>
        {playing ? <Pause size={15} /> : <Play size={15} />}
      </button>
      <span className="engine-text"><strong>Cold start</strong><small>Recorded at capture</small></span>
      <span className="wave" aria-hidden>
        {peaks.map((p, i) => <span key={i} style={{ height: `${14 + p * 86}%` }} className={i / peaks.length <= t ? 'past' : ''} />)}
      </span>
      <span className="engine-len">0:12</span>
      <audio ref={audio} src="/lot/engine-start.m4a" preload="none" />
    </div>
  );
}

export function Provenance() {
  return (
    <p className="provenance">
      <ShieldCheck size={14} aria-hidden />
      <span><strong>Verified capture</strong> · {LOT.capturePhotos} photos taken on site {LOT.captured}. Ato built the 3D model from them.</span>
    </p>
  );
}

/* ---------- the title: calm, so the price in the buy bar can lead ---------- */

export function TitleBlock() {
  return (
    <header className="title-block">
      <span className="kicker">Lot {LOT.number} · {LOT.yard}</span>
      <h1>{LOT.title}</h1>
      <p className="trim">{LOT.trim}</p>
      <ul className="tags">
        <li className="tag tag-verified"><ShieldCheck size={13} /> Verified</li>
        {LOT.chips.map((c) => <li key={c.label} className={`tag tag-${c.tone}`}>{c.label}</li>)}
      </ul>
    </header>
  );
}

/* ---------- the three summaries ---------- */

type Filter = 'all' | 'repair' | 'engine' | 'under';
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'repair', label: 'Repair estimate' },
  { id: 'engine', label: 'Engine and electronics' },
  { id: 'under', label: 'Underside' },
];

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

function RepairEstimate({ onShow }: { onShow: (f: Finding) => void }) {
  const jobs = FINDINGS.filter((f) => f.severity !== 'ok');
  const fine = FINDINGS.filter((f) => f.severity === 'ok');
  return (
    <section className="card section" aria-labelledby="repair-h">
      <div className="section-head">
        <h2 id="repair-h">Repair estimate</h2>
        <span className="section-total">{usd(REPAIR_TOTAL)}</span>
      </div>
      <p className="section-lede">Hit on the driver side and front-left corner. The passenger side, rear and frame rails are straight, and the V8 runs. Tap a job to see it on the car.</p>
      <ul className="jobs">
        {jobs.map((f) => <RepairRow key={f.id} f={f} onShow={onShow} />)}
        {EXTRA_LINES.map((l) => (
          <li key={l.title} className="job job-plain">
            <span className="dot-plain" aria-hidden />
            <span className="job-main"><strong>{l.title}</strong><span>{l.action} · {l.note}</span></span>
            <span className="job-cost">{usd(l.parts + Math.round(l.hours * LABOR_RATE))}</span>
            <span className="job-go" aria-hidden />
          </li>
        ))}
      </ul>
      <dl className="totals">
        <div><dt>Parts, used OEM</dt><dd>{usd(REPAIR_PARTS)}</dd></div>
        <div><dt>Labor, {Math.round(REPAIR_HOURS)} h at {usd(LABOR_RATE)}/h</dt><dd>{usd(REPAIR_LABOR)}</dd></div>
        <div className="sum"><dt>To put it back on the road</dt><dd>{usd(REPAIR_TOTAL)}</dd></div>
      </dl>
      <Fold title={`${fine.length} areas checked and fine`}>
        <ul className="jobs">{fine.map((f) => <RepairRow key={f.id} f={f} onShow={onShow} />)}</ul>
      </Fold>
    </section>
  );
}

function EngineElectronics() {
  return (
    <section className="card section" aria-labelledby="engine-h">
      <div className="section-head">
        <h2 id="engine-h">Engine and electronics</h2>
        <span className="section-meta">Read at capture</span>
      </div>
      <div className="status-row">
        <span className="status good"><Check size={14} /> Starts and idles</span>
        <span className="status good"><Check size={14} /> No codes from the {CODES_CLEAN.slice(0, -1).join(', ')} or {CODES_CLEAN[CODES_CLEAN.length - 1]}</span>
      </div>
      <ul className="codes">
        {CODES.map((c) => {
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

function Underside() {
  const [hot, setHot] = useState<string | null>(null);
  const bad = UNDERSIDE.filter((u) => u.tone !== 'good').length;
  return (
    <section className="card section" aria-labelledby="under-h">
      <div className="section-head">
        <h2 id="under-h">Underside</h2>
        <span className="section-meta">{UNDERSIDE.length - bad} of {UNDERSIDE.length} straight</span>
      </div>
      <div className="under">
        <svg viewBox="0 0 180 280" className="under-map" role="img" aria-label="Underside, seen from above with the front at the top">
          <rect x="26" y="18" width="128" height="248" rx="40" className="body" />
          <rect x="138" y="92" width="12" height="104" rx="5" className="zone-fill tone-good" />
          {UNDERSIDE.map((u) => (
            <g key={u.id} className={`zone tone-${u.tone} ${hot === u.id ? 'hot' : ''}`} onMouseEnter={() => setHot(u.id)} onMouseLeave={() => setHot(null)}>{ZONES[u.id]}</g>
          ))}
        </svg>
        <ul className="under-list">
          {UNDERSIDE.map((u) => (
            <li key={u.id} className={`tone-${u.tone} ${hot === u.id ? 'hot' : ''}`} onMouseEnter={() => setHot(u.id)} onMouseLeave={() => setHot(null)}>
              <i aria-hidden /><span className="under-label">{u.label}</span><span className="under-status">{u.status}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Sections({ onShow }: { onShow: (f: Finding) => void }) {
  const [filter, setFilter] = useState<Filter>('all');
  const show = (f: Filter) => filter === 'all' || filter === f;
  return (
    <div className="sections">
      <div className="filters" role="tablist" aria-label="Show">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} className={filter === f.id ? 'on' : ''} onClick={() => { sfx.tap(); setFilter(f.id); }}>
            {filter === f.id && <motion.span layoutId="filter-pill" className="filter-pill" transition={spring} />}
            <span>{f.label}</span>
          </button>
        ))}
      </div>
      <div className="section-stack">
        <AnimatePresence mode="popLayout" initial={false}>
          {show('repair') && <motion.div key="repair" layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }} transition={spring}><RepairEstimate onShow={onShow} /></motion.div>}
          {show('engine') && <motion.div key="engine" layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }} transition={spring}><EngineElectronics /></motion.div>}
          {show('under') && <motion.div key="under" layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }} transition={spring}><Underside /></motion.div>}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ---------- useful, not decisive: folded away ---------- */

export function More() {
  return (
    <section className="more card">
      <Fold title="Specs" meta={`${LOT.odometer.toLocaleString('en-US')} mi · manual`}>
        <dl className="specs">{SPECS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </Fold>
      <Fold title="History" meta="1 accident · 2 owners">
        <ol className="timeline">{HISTORY.map((h) => <li key={h.when}><span className="when">{h.when}</span><strong>{h.what}</strong><span>{h.note}</span></li>)}</ol>
      </Fold>
      <Fold title="If you part it out" meta={`Parts worth about ${usd(PARTS_VALUE)}`}>
        <ul className="calc">{PARTS_OUT.map((p) => <li key={p.part}><span>{p.part}</span><span>{usd(p.value)}</span></li>)}</ul>
        <p className="fine">Typical used prices for these parts over the last 90 days.</p>
      </Fold>
      <Fold title="Pickup and payment" meta="2 business days">
        <ul className="steps">
          <li>Pay within 2 business days by bank transfer or card.</li>
          <li>Collect from {LOT.yard}, Monday to Saturday, 8am to 5pm. Bring a tow truck or trailer: the car can’t be driven on the road.</li>
          <li>The salvage title is mailed to you within 10 days.</li>
        </ul>
      </Fold>
    </section>
  );
}

export function Footer({ onReplay, onCapture }: { onReplay: () => void; onCapture: () => void }) {
  return (
    <footer className="footer">
      <p className="footer-line">Ato. For people who fix things.</p>
      <div className="footer-links">
        <button type="button" className="link-btn" onClick={onReplay}>Start the auction again</button>
        <button type="button" className="link-btn" onClick={onCapture}>Capturing a car? Open Capture</button>
      </div>
      <p>Ato is a prototype. The listing details, people and prices are made up.</p>
      <p>
        3D model: “Wrecked 2003 BMW M5” by Sircher on Sketchfab, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>, turned into a Gaussian splat.
        {' '}Photos: “Totaled beamer” 1 to 6 by sblaufuss on Flickr, <a href="https://creativecommons.org/licenses/by-sa/2.0/" target="_blank" rel="noreferrer">CC BY-SA 2.0</a>, a similar E39 standing in for the capturer’s photos, cropped with people blurred.
        {' '}Engine sound: Kinoton on Freesound, CC0, another BMW M engine standing in for this car’s.
      </p>
    </footer>
  );
}
