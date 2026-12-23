import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Camera, Check, Cpu, MapPin, Mic, Pause, Play, ScanLine, Upload } from 'lucide-react';
import { BMW, ENGINE_PEAKS, SPIN, spinSrc } from '../data/bmw';
import { lotName, photoUrl } from '../data/types';

const LOT = BMW;
const PHOTOS = BMW.photos;
const FINDINGS = BMW.findings;
const CODES = BMW.codes;
const photoSrc = (id: string, small = false) => photoUrl(PHOTOS.find((p) => p.id === id) ?? PHOTOS[0], small ? 's' : 'm');
import { sfx } from '../lib/sound';
import { SeverityDot, spring } from './Bits';

type Step = 'job' | 'walk' | 'damage' | 'engine' | 'under' | 'build';
const STEPS: { id: Step; label: string }[] = [
  { id: 'walk', label: '360°' },
  { id: 'damage', label: 'Damage' },
  { id: 'engine', label: 'Engine' },
  { id: 'under', label: 'Underside' },
  { id: 'build', label: '3D' },
];

function Stepper({ step }: { step: Step }) {
  const at = STEPS.findIndex((s) => s.id === step);
  return (
    <ol className="stepper-bar" aria-label="Capture steps">
      {STEPS.map((s, i) => (
        <li key={s.id} className={i < at ? 'done' : i === at ? 'now' : ''}>
          <span className="stepper-dot">{i < at ? <Check size={11} strokeWidth={3} /> : i + 1}</span>
          <span className="stepper-label">{s.label}</span>
        </li>
      ))}
    </ol>
  );
}

function Job({ onStart }: { onStart: () => void }) {
  const list = [
    ['360° walk-around', '36 photos, one every 10°'],
    ['Damage close-ups', 'Ato suggests where to look'],
    ['Cold start and scanner', '15 seconds of sound, then read codes'],
    ['Underside', '4 photos with the phone on a low stand'],
  ];
  return (
    <motion.div className="cap-card card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={spring}>
      <span className="eyebrow">Today · Job 3 of 7</span>
      <h1>{lotName(LOT)}</h1>
      <p className="cap-where"><MapPin size={14} /> {LOT.city}, {LOT.state} yard · Row F, bay 12 · Lot {LOT.number}</p>
      <img className="cap-job-img" src={photoSrc('rear34')} alt="" />
      <ul className="cap-list">
        {list.map(([a, b], i) => <li key={a}><span className="cap-num">{i + 1}</span><span><strong>{a}</strong><small>{b}</small></span></li>)}
      </ul>
      <p className="fine">About 12 minutes. Ato builds the 3D model and the repair estimate from your photos, so you only shoot.</p>
      <button type="button" className="btn btn-primary btn-lg" onClick={() => { sfx.tap(); onStart(); }}><Camera size={18} /> Start the walk-around</button>
    </motion.div>
  );
}

function Walk({ onDone }: { onDone: () => void }) {
  const n = SPIN.length;
  const [shots, setShots] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || shots >= n) return;
    const t = setTimeout(() => { sfx.shutter(); setShots((v) => v + 1); }, shots === 0 ? 600 : 260);
    return () => clearTimeout(t);
  }, [shots, paused, n]);
  const done = shots >= n;
  // The viewfinder shows the capturer's real photos as they walk round, never frames from the 3D model.
  const photo = PHOTOS[Math.min(PHOTOS.length - 1, Math.floor((Math.min(n - 1, shots) / n) * PHOTOS.length))];
  const R = 46;
  return (
    <div className="cap-step">
      <div className="viewfinder">
        <img src={photoSrc(photo.id)} alt="" />
        <div className="vf-frame" aria-hidden><i /><i /><i /><i /></div>
        <div className="vf-top">
          <span className="glass-note"><span className="rec" /> {done ? 'Walk-around done' : paused ? 'Paused' : 'Walk slowly around the car'}</span>
        </div>
        <div className="vf-guides">
          <span className="glass-note ok">Distance good</span>
          <span className="glass-note ok">Level</span>
        </div>
        <svg className="vf-ring" viewBox="0 0 100 100" aria-label={`${shots} of ${n} photos`}>
          {Array.from({ length: n }, (_, i) => {
            const a = (i / n) * Math.PI * 2 - Math.PI / 2;
            const x1 = 50 + Math.cos(a) * (R - 5), y1 = 50 + Math.sin(a) * (R - 5), x2 = 50 + Math.cos(a) * R, y2 = 50 + Math.sin(a) * R;
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className={i < shots ? 'on' : ''} />;
          })}
          <text x="50" y="49" textAnchor="middle" className="vf-count">{shots}</text>
          <text x="50" y="62" textAnchor="middle" className="vf-of">of {n}</text>
        </svg>
      </div>
      <p className="cap-hint">Keep the whole car in the frame. Ato takes a photo every 10° on its own.</p>
      <div className="cap-actions">
        {!done && <button type="button" className="btn btn-quiet" onClick={() => { sfx.tap(); setPaused((v) => !v); }}>{paused ? <><Play size={16} /> Resume</> : <><Pause size={16} /> Pause</>}</button>}
        <button type="button" className="btn btn-primary" disabled={!done} onClick={() => { sfx.tap(); onDone(); }}>{done ? 'Next: damage' : `${n - shots} to go`}</button>
      </div>
    </div>
  );
}

function Damage({ onDone }: { onDone: () => void }) {
  const items = FINDINGS.filter((f) => f.severity !== 'ok');
  const [state, setState] = useState<Record<string, 'yes' | 'no'>>({});
  const left = items.filter((f) => !state[f.id]).length;
  return (
    <div className="cap-step">
      <div className="cap-card card">
        <span className="eyebrow">Ato found {items.length} likely damage areas</span>
        <p className="cap-hint">Check each one on the car. Confirm it, or say it’s not damage. Tap a photo to retake a close-up.</p>
        <ul className="confirm-list">
          {items.map((f) => (
            <motion.li key={f.id} layout className={state[f.id] ? `is-${state[f.id]}` : ''} transition={spring}>
              {f.photo ? <img src={photoSrc(f.photo, true)} alt="" /> : <span className="confirm-noimg" aria-hidden>3D</span>}
              <span className="confirm-main"><SeverityDot severity={f.severity} no={f.no} size="sm" /><strong>{f.title}</strong></span>
              <span className="confirm-btns">
                {state[f.id] ? (
                  <motion.span className="confirm-done" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>{state[f.id] === 'yes' ? <><Check size={14} /> Confirmed</> : 'Not damage'}</motion.span>
                ) : (
                  <>
                    <button type="button" className="btn btn-quiet btn-sm" onClick={() => { sfx.tap(); setState((s) => ({ ...s, [f.id]: 'no' })); }}>No</button>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => { sfx.tap(); setState((s) => ({ ...s, [f.id]: 'yes' })); }}>Confirm</button>
                  </>
                )}
              </span>
            </motion.li>
          ))}
        </ul>
      </div>
      <div className="cap-actions">
        {left > 0 && <button type="button" className="btn btn-quiet" onClick={() => { sfx.tap(); setState(Object.fromEntries(items.map((f) => [f.id, 'yes']))); }}>Confirm all {left}</button>}
        <button type="button" className="btn btn-primary" disabled={left > 0} onClick={() => { sfx.tap(); onDone(); }}>{left > 0 ? `${left} left to check` : 'Next: engine'}</button>
      </div>
    </div>
  );
}

function Engine({ onDone }: { onDone: () => void }) {
  const [rec, setRec] = useState(0); // 0 idle, 0..1 recording, 1 done
  const [codes, setCodes] = useState<'idle' | 'reading' | 'done'>('idle');
  const raf = useRef(0);
  const record = () => {
    sfx.tap();
    const start = performance.now();
    const go = (t: number) => {
      const k = Math.min(1, (t - start) / 3200);
      setRec(k);
      if (k < 1) raf.current = requestAnimationFrame(go);
    };
    raf.current = requestAnimationFrame(go);
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const read = () => { sfx.tap(); setCodes('reading'); setTimeout(() => { setCodes('done'); sfx.notify(); }, 1600); };
  return (
    <div className="cap-step">
      <div className="cap-card card">
        <span className="eyebrow">1 · Cold start</span>
        <p className="cap-hint">Hold the phone near the open hood, start the engine and let it idle.</p>
        <div className="engine rec-wave">
          <button type="button" className={`play ${rec > 0 && rec < 1 ? 'live' : ''}`} onClick={record} disabled={rec > 0} aria-label="Record the engine"><Mic size={17} /></button>
          <div className="wave" aria-hidden>
            {ENGINE_PEAKS.map((p, i) => <span key={i} style={{ height: `${12 + p * 88}%` }} className={i / ENGINE_PEAKS.length <= rec ? 'past' : 'ghost'} />)}
          </div>
          <span className="engine-len">{rec >= 1 ? <Check size={15} /> : `0:${String(Math.round(rec * 12)).padStart(2, '0')}`}</span>
        </div>
      </div>
      <div className="cap-card card">
        <span className="eyebrow">2 · Scanner</span>
        <p className="cap-hint">Plug the scanner into the port under the dash. Ato reads the codes over Bluetooth.</p>
        {codes === 'done' ? (
          <ul className="codes">
            {CODES.map((c, i) => (
              <motion.li key={c.code} className={`tone-${c.tone}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: i * 0.08 }}>
                <code>{c.code}</code><span><strong>{c.meaning.split('. ')[0]}</strong></span><span className="code-sys">{c.system}</span>
              </motion.li>
            ))}
          </ul>
        ) : (
          <button type="button" className="btn btn-quiet" onClick={read} disabled={codes === 'reading'}>
            {codes === 'reading' ? <><span className="spinner" /> Reading codes…</> : <><Cpu size={16} /> Read codes</>}
          </button>
        )}
      </div>
      <div className="cap-actions">
        <button type="button" className="btn btn-primary" disabled={rec < 1 || codes !== 'done'} onClick={() => { sfx.tap(); onDone(); }}>Next: underside</button>
      </div>
    </div>
  );
}

function Under({ onDone }: { onDone: () => void }) {
  const spots = ['Front', 'Driver side', 'Passenger side', 'Rear'];
  const [got, setGot] = useState<string[]>([]);
  return (
    <div className="cap-step">
      <div className="cap-card card">
        <span className="eyebrow">Underside</span>
        <p className="cap-hint">Put the phone on the low stand, slide it under the car and tap each spot. The flash turns on by itself.</p>
        <div className="under-grid">
          {spots.map((s) => {
            const on = got.includes(s);
            return (
              <motion.button key={s} type="button" className={`under-shot ${on ? 'on' : ''}`} onClick={() => { if (!on) { sfx.shutter(); setGot((g) => [...g, s]); } }} whileTap={{ scale: 0.97 }}>
                <AnimatePresence mode="popLayout" initial={false}>
                  {on ? <motion.span key="y" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={spring}><Check size={20} /></motion.span> : <motion.span key="n"><ScanLine size={20} /></motion.span>}
                </AnimatePresence>
                <span>{s}</span>
              </motion.button>
            );
          })}
        </div>
      </div>
      <div className="cap-actions">
        <button type="button" className="btn btn-primary" disabled={got.length < spots.length} onClick={() => { sfx.tap(); onDone(); }}><Upload size={16} /> Upload and build</button>
      </div>
    </div>
  );
}

const BUILD = [
  'Uploading 48 photos',
  'Lining the photos up in 3D',
  'Building the 3D model',
  'Blurring plates and faces',
  'Writing the repair estimate',
];

function Build({ onView }: { onView: () => void }) {
  const [p, setP] = useState(0);
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    const go = (t: number) => {
      const k = Math.min(1, (t - start) / 7000);
      setP(k);
      setFrame(Math.floor((t - start) / 140) % SPIN.length);
      if (k < 1) raf = requestAnimationFrame(go); else sfx.win();
    };
    raf = requestAnimationFrame(go);
    return () => cancelAnimationFrame(raf);
  }, []);
  const at = Math.min(BUILD.length - 1, Math.floor(p * BUILD.length));
  const done = p >= 1;
  return (
    <div className="cap-step">
      <div className="viewfinder build">
        <img src={spinSrc(frame)} alt="" style={{ filter: `blur(${(1 - p) * 14}px) saturate(${0.3 + p * 0.7})`, opacity: 0.35 + p * 0.65 }} />
        <div className="build-grid" style={{ opacity: 1 - p }} aria-hidden />
      </div>
      <div className="cap-card card">
        <ul className="build-list">
          {BUILD.map((b, i) => (
            <li key={b} className={i < at || done ? 'done' : i === at ? 'now' : ''}>
              <span className="build-mark">{i < at || done ? <Check size={12} strokeWidth={3} /> : i === at ? <span className="spinner" /> : null}</span>
              {b}
            </li>
          ))}
        </ul>
        <div className="build-bar"><span style={{ transform: `scaleX(${p})` }} /></div>
        <AnimatePresence>
          {done && (
            <motion.div className="build-done" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={spring}>
              <p><strong>Listing ready.</strong> 409,000-point 3D model, 360° view, {FINDINGS.filter((f) => f.severity !== 'ok').length} damage pins and a repair estimate, all from your photos.</p>
              <button type="button" className="btn btn-primary btn-lg" onClick={() => { sfx.tap(); onView(); }}>See it as a bidder</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export function Capture({ onView }: { onView: () => void }) {
  const [step, setStep] = useState<Step>('job');
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, [step]);
  return (
    <main className="capture">
      {step !== 'job' && <Stepper step={step} />}
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={spring}>
          {step === 'job' && <Job onStart={() => setStep('walk')} />}
          {step === 'walk' && <Walk onDone={() => setStep('damage')} />}
          {step === 'damage' && <Damage onDone={() => setStep('engine')} />}
          {step === 'engine' && <Engine onDone={() => setStep('under')} />}
          {step === 'under' && <Under onDone={() => setStep('build')} />}
          {step === 'build' && <Build onView={onView} />}
        </motion.div>
      </AnimatePresence>
    </main>
  );
}
