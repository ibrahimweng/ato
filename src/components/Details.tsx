import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Pause, Play, ShieldCheck } from 'lucide-react';
import { CODES, CODES_CLEAN, ENGINE_PEAKS, ESTIMATE, FINDINGS, HISTORY, LABOR_RATE, LOT, PARTS_OUT, PARTS_VALUE, REPAIR_HOURS, REPAIR_LABOR, REPAIR_PARTS, REPAIR_TOTAL, SPECS, UNDERSIDE, type Finding } from '../data/lot';
import { usd } from '../lib/money';
import { sfx } from '../lib/sound';
import { Fold, SeverityDot } from './Bits';

export function TitleBlock() {
  return (
    <header className="title-block">
      <span className="eyebrow">Lot {LOT.number} · {LOT.yard}</span>
      <h1>{LOT.title}</h1>
      <p className="trim">{LOT.trim}</p>
      <ul className="tags">
        <li className="tag tag-verified"><ShieldCheck size={13} /> Verified</li>
        {LOT.chips.map((c) => <li key={c.label} className={`tag tag-${c.tone}`}>{c.label}</li>)}
      </ul>
    </header>
  );
}

/** The four facts a repairer checks first. Always visible. */
export function RepairSummary({ onEstimate }: { onEstimate: () => void }) {
  const tiles = [
    { k: 'Frame', v: 'Rails straight', s: 'Left sill pushed in', tone: 'warn' },
    { k: 'Airbags', v: '2 deployed', s: `${usd(1900)} to replace`, tone: 'bad' },
    { k: 'Engine', v: 'Starts and idles', s: 'No engine codes', tone: 'good' },
    { k: 'To repair', v: usd(REPAIR_TOTAL), s: `${Math.round(REPAIR_HOURS)} hours of labor`, tone: 'neutral' },
  ];
  return (
    <section className="card summary" aria-labelledby="summary-h">
      <div className="section-head">
        <h2 id="summary-h">Repair summary</h2>
        <button type="button" className="link-btn" onClick={onEstimate}>Full estimate <ArrowUpRight size={14} /></button>
      </div>
      <div className="tiles">
        {tiles.map((t) => (
          <div key={t.k} className={`tile tone-${t.tone}`}>
            <span className="tile-k"><i aria-hidden />{t.k}</span>
            <strong>{t.v}</strong>
            <span className="tile-s">{t.s}</span>
          </div>
        ))}
      </div>
      <p className="summary-note">Driver-side impact. The front end, passenger side and rear are straight. The engine, gearbox and wheels hold the value.</p>
    </section>
  );
}

function DamageRow({ f, onShow }: { f: Finding; onShow: (f: Finding) => void }) {
  const cost = f.parts + Math.round(f.hours * LABOR_RATE);
  return (
    <li>
      <button type="button" className="damage-row" onClick={() => { sfx.tap(); onShow(f); }}>
        <SeverityDot severity={f.severity} no={f.no} />
        <span className="damage-main"><strong>{f.title}</strong><span>{f.action} · {f.part}</span></span>
        <span className="damage-cost">{f.severity === 'ok' ? 'Fine' : usd(cost)}</span>
      </button>
    </li>
  );
}

export function Damage({ onShow }: { onShow: (f: Finding) => void }) {
  const bad = FINDINGS.filter((f) => f.severity !== 'ok');
  const ok = FINDINGS.filter((f) => f.severity === 'ok');
  return (
    <section className="card" aria-labelledby="damage-h">
      <div className="section-head">
        <h2 id="damage-h">Damage</h2>
        <span className="legend"><span><SeverityDot severity="severe" size="sm" /> Major</span><span><SeverityDot severity="moderate" size="sm" /> Minor</span><span><SeverityDot severity="ok" size="sm" /> Fine</span></span>
      </div>
      <p className="section-sub">Tap one to see it on the car.</p>
      <ul className="damage-list">{bad.map((f) => <DamageRow key={f.id} f={f} onShow={onShow} />)}</ul>
      <Fold title={`${ok.length} areas checked and fine`}>
        <ul className="damage-list">{ok.map((f) => <DamageRow key={f.id} f={f} onShow={onShow} />)}</ul>
      </Fold>
    </section>
  );
}

export function Estimate() {
  return (
    <Fold id="estimate" title="Full repair estimate" meta={`${ESTIMATE.length} lines · ${usd(REPAIR_TOTAL)}`}>
      <table className="estimate">
        <thead><tr><th>Part or job</th><th>Fix</th><th>Parts</th><th>Hours</th></tr></thead>
        <tbody>
          {ESTIMATE.map((l) => (
            <tr key={l.title}><td>{l.title}<small>{l.note}</small></td><td>{l.action}</td><td>{l.parts ? usd(l.parts) : '—'}</td><td>{l.hours}</td></tr>
          ))}
        </tbody>
        <tfoot>
          <tr><td colSpan={2}>Parts</td><td colSpan={2}>{usd(REPAIR_PARTS)}</td></tr>
          <tr><td colSpan={2}>Labor, {Math.round(REPAIR_HOURS)} h at {usd(LABOR_RATE)}/h</td><td colSpan={2}>{usd(REPAIR_LABOR)}</td></tr>
          <tr className="sum"><td colSpan={2}>Total</td><td colSpan={2}>{usd(REPAIR_TOTAL)}</td></tr>
        </tfoot>
      </table>
      <p className="fine">Written from the capture photos with used OEM parts prices. Use it as a starting point for your own quote.</p>
    </Fold>
  );
}

function EnginePlayer() {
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
  return (
    <div className={`engine ${playing ? 'playing' : ''}`}>
      <button type="button" className="play" onClick={toggle} aria-label={playing ? 'Pause engine recording' : 'Play engine recording'}>
        {playing ? <Pause size={17} /> : <Play size={17} />}
      </button>
      <div className="wave" aria-hidden>
        {ENGINE_PEAKS.map((p, i) => <span key={i} style={{ height: `${12 + p * 88}%` }} className={i / ENGINE_PEAKS.length <= t ? 'past' : ''} />)}
      </div>
      <span className="engine-len">0:12</span>
      <audio ref={audio} src="/lot/engine-start.m4a" preload="none" />
    </div>
  );
}

export function EngineAndCodes() {
  return (
    <section className="card" aria-labelledby="engine-h">
      <div className="section-head"><h2 id="engine-h">Engine and electronics</h2></div>
      <div className="sub-block">
        <span className="eyebrow">Cold start, recorded at capture</span>
        <EnginePlayer />
        <p className="fine">Demo audio: a free recording of another BMW M engine stands in for this car’s.</p>
      </div>
      <div className="sub-block">
        <span className="eyebrow">Scanner codes</span>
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
        <p className="codes-clean"><ShieldCheck size={14} /> No codes from the {CODES_CLEAN.slice(0, -1).join(', ')} or {CODES_CLEAN[CODES_CLEAN.length - 1]}</p>
      </div>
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

export function Underside() {
  const [hot, setHot] = useState<string | null>(null);
  return (
    <section className="card" aria-labelledby="under-h">
      <div className="section-head"><h2 id="under-h">Underside</h2><span className="section-meta">Checked from below at capture</span></div>
      <div className="under">
        <svg viewBox="0 0 180 280" className="under-map" role="img" aria-label="Underside check, seen from above with the front at the top">
          <rect x="26" y="18" width="128" height="248" rx="40" className="body" />
          <rect x="138" y="92" width="12" height="104" rx="5" className="zone-fill tone-good" />
          {UNDERSIDE.map((u) => (
            <g key={u.id} className={`zone tone-${u.tone} ${hot === u.id ? 'hot' : ''}`} onMouseEnter={() => setHot(u.id)} onMouseLeave={() => setHot(null)}>{ZONES[u.id]}</g>
          ))}
          <text x="90" y="12" textAnchor="middle" className="lbl">FRONT</text>
          <text x="14" y="146" textAnchor="middle" className="lbl" transform="rotate(-90 14 146)">DRIVER SIDE</text>
        </svg>
        <ul className="under-list">
          {UNDERSIDE.map((u) => (
            <li key={u.id} className={`tone-${u.tone} ${hot === u.id ? 'hot' : ''}`} onMouseEnter={() => setHot(u.id)} onMouseLeave={() => setHot(null)}>
              <i aria-hidden /><span>{u.label}</span><span className="under-status">{u.status}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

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

export function Footer({ onReplay }: { onReplay: () => void }) {
  return (
    <footer className="footer">
      <p>Ato is a prototype. The listing details, people and prices are made up.</p>
      <p>
        3D scan “Wrecked 2003 BMW M5” by Sircher on Sketchfab, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>, turned into photos, a 360° view, a video and a Gaussian splat.
        Engine sound by Kinoton on Freesound, CC0.
      </p>
      <button type="button" className="link-btn" onClick={onReplay}>Start the auction again</button>
    </footer>
  );
}
