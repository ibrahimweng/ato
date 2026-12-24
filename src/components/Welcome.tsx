// First visit: one intro page with the clay car forming out of ASCII. Then people browse freely.
// The first time they bid or watch a car, a four-page sign-up opens: account, about you,
// ID and selfie, done. Then they land right back where they were.

import { memo, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, IdCard, Lock, Mail, ScanFace, ShieldCheck, X } from 'lucide-react';
import { brandPhoto } from '../data/brand';
import { closeSignup, finishSignup, markIntroSeen, openSignup, useAccount, type User } from '../lib/account';
import { short, solAddress } from '../lib/chain';
import { lotBySlug } from '../data/lots';
import { lotName } from '../data/types';
import { sfx } from '../lib/sound';
import { AsciiMark } from './Ascii';
import { EASE, EASE_OUT, softSpring } from './Bits';
import { ClayCar } from './ClayCar';
import { Logo } from './Chrome';
import { Sticker, stickerUrl } from './Stickers';

const rise = (d: number) => ({ initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, ease: EASE_OUT, delay: d } });

/* ---------- the intro, once ---------- */

const CAR_STICKERS = [
  { url: stickerUrl('fix'), side: 'left' as const, x: 0.26, y: 0.46, size: 0.66, rot: -12 },
  { url: stickerUrl('beaten'), side: 'left' as const, x: 0.72, y: 0.58, size: 0.8, rot: 6 },
  { url: stickerUrl('handy'), side: 'right' as const, x: 0.45, y: 0.52, size: 0.8, rot: -6 },
];

/** Keeps the latest callback without restarting timers on every render. */
function useLatest<T>(v: T) {
  const r = useRef(v);
  r.current = v;
  return r;
}

export const Intro = memo(function Intro() {
  const acct = useAccount();
  const [ready, setReady] = useState(false);
  const [onReady] = useState(() => () => setReady(true));
  const show = !acct.introSeen;
  useEffect(() => {
    if (!show) return;
    document.documentElement.classList.add('sheet-open');
    return () => document.documentElement.classList.remove('sheet-open');
  }, [show]);
  return createPortal(
    <AnimatePresence>
      {show && (
        <motion.div className="intro" role="dialog" aria-modal="true" aria-labelledby="intro-h" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.5, ease: EASE } }}>
          <div className="intro-top"><Logo /><button type="button" className="tiny-link" onClick={() => { sfx.tap(); openSignup('menu'); }}>Sign in</button></div>
          <div className="intro-grid">
            <div className="intro-car">
              <ClayCar
                className="intro-clay"
                play
                onReady={onReady}
                stickers={CAR_STICKERS}
              />
              <motion.span className="intro-hint" initial={{ opacity: 0 }} animate={{ opacity: ready ? 1 : 0 }} transition={{ duration: 0.6, ease: EASE }}>Drag to turn</motion.span>
            </div>
            <div className="intro-text">
              <motion.div {...rise(0.2)}><AsciiMark className="intro-ascii" /></motion.div>
              <motion.h1 id="intro-h" {...rise(0.9)}>Handy is the new cool.</motion.h1>
              <motion.p {...rise(1.0)}>Damaged cars, captured on site with every dent pinned. Bid, fix it yourself, drive it home.</motion.p>
              <motion.div className="intro-photos" {...rise(1.1)} aria-hidden>
                {[1, 2, 4].map((n, i) => (
                  <figure key={n} className={`ph-${i}`}><img src={brandPhoto(n).src} alt="" /></figure>
                ))}
                <span className="intro-photo-sticker"><Sticker name="tenmm" size={74} rot={10} /></span>
              </motion.div>
              <motion.div className="intro-cta" {...rise(1.2)}>
                <button type="button" className="btn btn-primary btn-lg" onClick={() => { sfx.tap(); markIntroSeen(); }}>Browse cars <ArrowRight size={16} /></button>
              </motion.div>
              <motion.ul className="intro-proof" {...rise(1.3)}>
                <li><Check size={13} /> Captured on site</li>
                <li><Check size={13} /> Every dent pinned</li>
                <li><Check size={13} /> Escrow until delivery</li>
              </motion.ul>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
});

/* ---------- the sign-up, four pages ---------- */

const QUOTES = [
  { photo: 9, text: 'Bought a rolled WRX for $2,100. Six weekends later it’s my daily.', who: 'M. T.', where: 'Stockton, CA' },
  { photo: 6, text: 'The pins told me exactly which parts to order before the truck even showed up.', who: 'D. R.', where: 'Reno, NV' },
  { photo: 7, text: 'Escrow is the reason I trusted a salvage auction for the first time.', who: 'A. P.', where: 'Austin, TX' },
  { photo: 10, text: 'First project car. Already back on the road, and I did the work.', who: 'R. M.', where: 'Phoenix, AZ' },
];
const STEPS = ['Account', 'About you', 'ID and selfie', 'Done'];

const age = (dob: string) => {
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return 0;
  const n = new Date();
  return n.getFullYear() - d.getFullYear() - (n < new Date(n.getFullYear(), d.getMonth(), d.getDate()) ? 1 : 0);
};

function CodeInput({ onDone }: { onDone: () => void }) {
  const [code, setCode] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  const done = useLatest(onDone);
  useEffect(() => { ref.current?.focus(); }, []);
  useEffect(() => { if (code.length === 6) { const t = setTimeout(() => done.current(), 380); return () => clearTimeout(t); } }, [code, done]);
  return (
    <div className="code">
      <label className="code-boxes" onClick={() => ref.current?.focus()}>
        <input ref={ref} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} aria-label="6-digit code" />
        {Array.from({ length: 6 }, (_, i) => <span key={i} className={`${i < code.length ? 'on' : ''} ${i === code.length ? 'at' : ''}`}>{code[i] ?? ''}</span>)}
      </label>
      <button type="button" className="tiny-link" onClick={() => { sfx.tap(); setCode('246810'); }}>Demo: fill the code</button>
    </div>
  );
}

type Check = 'idle' | 'busy' | 'done';

function IdCheck({ first, last, onDone }: { first: string; last: string; onDone: (city: string) => void }) {
  const [lic, setLic] = useState<Check>('idle');
  const [face, setFace] = useState<Check>('idle');
  const city = 'Austin, TX';
  const run = (set: (c: Check) => void, then?: () => void) => { sfx.tap(); set('busy'); setTimeout(() => { set('done'); sfx.bid(); then?.(); }, 1900); };
  const done = useLatest(onDone);
  useEffect(() => { if (lic === 'done' && face === 'done') { const t = setTimeout(() => done.current(city), 900); return () => clearTimeout(t); } }, [lic, face, done]);
  return (
    <div className="idcheck">
      <div className={`id-card is-${lic}`}>
        <div className="id-frame lic" aria-hidden>
          <IdCard size={30} />
          {lic === 'busy' && <i className="scan-line" />}
          {lic === 'done' && <span className="id-ok"><Check size={16} /></span>}
        </div>
        <div className="id-main">
          <strong>Driver’s licence</strong>
          <small>{lic === 'done' ? `${first} ${last} · ${city} · read` : lic === 'busy' ? 'Reading the front and the barcode…' : 'Front and back, in good light'}</small>
        </div>
        {lic === 'idle' && <button type="button" className="btn btn-primary btn-sm" onClick={() => run(setLic)}>Scan</button>}
      </div>
      <div className={`id-card is-${face} ${lic !== 'done' ? 'is-wait' : ''}`}>
        <div className="id-frame face" aria-hidden>
          <ScanFace size={28} />
          {face === 'busy' && <svg className="face-ring" viewBox="0 0 44 44"><circle cx="22" cy="22" r="20" /></svg>}
          {face === 'done' && <span className="id-ok"><Check size={16} /></span>}
        </div>
        <div className="id-main">
          <strong>Selfie</strong>
          <small>{face === 'done' ? 'It’s you. Your face matches the licence.' : face === 'busy' ? 'Hold still, then turn your head a little…' : 'A quick video selfie, to match your licence'}</small>
        </div>
        {face === 'idle' && <button type="button" className="btn btn-primary btn-sm" disabled={lic !== 'done'} onClick={() => run(setFace)}>Start</button>}
      </div>
      <AnimatePresence>
        {lic === 'done' && face === 'done' && (
          <motion.p className="id-address" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={softSpring}><ShieldCheck size={15} /> Address confirmed: {city}, from your licence.</motion.p>
        )}
      </AnimatePresence>
      <p className="hint fine"><Lock size={12} aria-hidden /> Checked by our ID partner. We keep the result, not the pictures: they’re deleted within 30 days. Demo: no camera is used and nothing leaves your browser.</p>
    </div>
  );
}

export const Signup = memo(function Signup() {
  const acct = useAccount();
  const open = !!acct.signup;
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [method, setMethod] = useState<User['method']>('email');
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState<null | 'apple' | 'google'>(null);
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [dob, setDob] = useState('');
  const [city, setCity] = useState('');
  useEffect(() => {
    if (!open) return;
    setStep(0); setSent(false); setBusy(null);
    document.documentElement.classList.add('sheet-open');
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') closeSignup(); };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); document.documentElement.classList.remove('sheet-open'); };
  }, [open]);
  const go = (n: number) => { setDir(n > step ? 1 : -1); setStep(n); };
  const okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  const years = age(dob);
  const okAbout = first.trim().length > 0 && last.trim().length > 0 && years >= 18 && years < 110;
  const car = acct.signup?.car ? lotBySlug(acct.signup.car) : undefined;
  const q = QUOTES[step];
  const social = (m: 'apple' | 'google') => {
    sfx.tap(); setBusy(m); setMethod(m);
    setTimeout(() => { setEmail(m === 'apple' ? 'you@icloud.com' : 'you@gmail.com'); setBusy(null); go(1); }, 900);
  };
  const back = acct.signup?.reason === 'bid' ? 'Back to your bid' : acct.signup?.reason === 'watch' ? 'Back to the cars' : 'Start browsing';

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="signup-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.4 } }} transition={{ duration: 0.4, ease: EASE }}>
          <motion.div className="signup" role="dialog" aria-modal="true" aria-label="Sign up for Ato" initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.99 }} transition={{ duration: 0.6, ease: EASE_OUT }}>
            <aside className="signup-side" aria-hidden>
              <AnimatePresence initial={false}>
                <motion.img key={q.photo} src={brandPhoto(q.photo).src} alt="" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.9, ease: EASE }} />
              </AnimatePresence>
              <div className="signup-logo"><Logo /></div>
              <AnimatePresence mode="wait" initial={false}>
                <motion.figure key={step} className="quote" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.5, ease: EASE_OUT }}>
                  <span className="tag">Sample</span>
                  <blockquote>“{q.text}”</blockquote>
                  <figcaption><span className="quote-av">{q.who.replace(/[ .]/g, '')}</span>{q.who} · {q.where}</figcaption>
                </motion.figure>
              </AnimatePresence>
              <span className="signup-sticker"><Sticker name={step === 3 ? 'club' : 'fix'} size={step === 3 ? 150 : 104} rot={step === 3 ? -6 : 8} /></span>
            </aside>

            <section className="signup-main">
              <div className="signup-top">
                {step > 0 && step < 3 ? <button type="button" className="icon-btn ghost" onClick={() => { sfx.tap(); go(step - 1); }} aria-label="Back"><ArrowLeft size={16} /></button> : <span />}
                <ol className="steps-dots" aria-label={`Step ${step + 1} of 4: ${STEPS[step]}`}>
                  {STEPS.map((s, i) => <li key={s} className={i <= step ? 'on' : ''}><i /></li>)}
                </ol>
                <button type="button" className="icon-btn ghost" onClick={() => { sfx.tap(); closeSignup(); }} aria-label="Close"><X size={16} /></button>
              </div>

              <AnimatePresence mode="wait" initial={false} custom={dir}>
                <motion.div key={step} className="signup-page" custom={dir} initial={{ opacity: 0, x: 24 * dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 * dir, transition: { duration: 0.18 } }} transition={{ duration: 0.45, ease: EASE_OUT }}>
                  {step === 0 && (
                    <>
                      <span className="eyebrow">{car ? `To bid on the ${lotName(car)}` : 'Join Ato'}</span>
                      <h2>Make your account</h2>
                      <p className="signup-sub">One minute. You’ll be back {acct.signup?.reason === 'bid' ? 'at your bid' : 'where you were'} right after.</p>
                      {!sent ? (
                        <>
                          <div className="social">
                            <button type="button" className="btn btn-primary btn-lg" disabled={!!busy} onClick={() => social('apple')}>{busy === 'apple' ? 'Connecting…' : 'Continue with Apple'}</button>
                            <button type="button" className="btn btn-quiet btn-lg" disabled={!!busy} onClick={() => social('google')}>{busy === 'google' ? 'Connecting…' : 'Continue with Google'}</button>
                          </div>
                          <div className="or"><span>or with email</span></div>
                          <label className="field">
                            <span className="field-label">Email</span>
                            <span className="field-box"><Mail size={16} aria-hidden /><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" onKeyDown={(e) => { if (e.key === 'Enter' && okEmail) { sfx.tap(); setMethod('email'); setSent(true); } }} /></span>
                          </label>
                          <button type="button" className="btn btn-primary btn-lg" disabled={!okEmail} onClick={() => { sfx.tap(); setMethod('email'); setSent(true); }}>Send me a code</button>
                          <p className="hint fine">No passwords. We email a 6-digit code each time you sign in.</p>
                        </>
                      ) : (
                        <>
                          <p className="signup-sub">We sent a code to <b>{email}</b>.</p>
                          <CodeInput onDone={() => go(1)} />
                          <button type="button" className="tiny-link" onClick={() => { sfx.tap(); setSent(false); }}>Use a different email</button>
                        </>
                      )}
                    </>
                  )}

                  {step === 1 && (
                    <>
                      <span className="eyebrow">About you</span>
                      <h2>As it says on your licence</h2>
                      <p className="signup-sub">Titles are issued in your legal name, so it has to match your ID.</p>
                      <div className="field-row">
                        <label className="field"><span className="field-label">First name</span><span className="field-box"><input value={first} onChange={(e) => setFirst(e.target.value)} autoComplete="given-name" autoFocus /></span></label>
                        <label className="field"><span className="field-label">Last name</span><span className="field-box"><input value={last} onChange={(e) => setLast(e.target.value)} autoComplete="family-name" /></span></label>
                      </div>
                      <label className="field">
                        <span className="field-label">Date of birth</span>
                        <span className="field-box"><input type="date" value={dob} onChange={(e) => setDob(e.target.value)} autoComplete="bday" max={new Date().toISOString().slice(0, 10)} /></span>
                      </label>
                      {dob && years < 18 && <p className="hint bad">You need to be 18 or older to bid on Ato.</p>}
                      <button type="button" className="btn btn-primary btn-lg" disabled={!okAbout} onClick={() => { sfx.tap(); go(2); }}>Continue</button>
                    </>
                  )}

                  {step === 2 && (
                    <>
                      <span className="eyebrow">ID and selfie</span>
                      <h2>Confirm it’s you</h2>
                      <p className="signup-sub">Every bidder is a real person who lives where they say. It keeps the auctions fair, and the sellers honest too.</p>
                      <IdCheck first={first || 'Alex'} last={last || 'Rivera'} onDone={(c) => { setCity(c); go(3); }} />
                    </>
                  )}

                  {step === 3 && (
                    <>
                      <AsciiMark className="signup-ascii" />
                      <h2>You’re in, {first || 'friend'}.</h2>
                      <p className="signup-sub">Verified in {city || 'the US'}. Your wallet is ready on Solana: <code>{short(solAddress(`ato-${email}`), 4, 4)}</code>. Add USDC or USDT when you’re ready to pay.</p>
                      <button type="button" className="btn btn-solar btn-lg" onClick={() => { sfx.win(); finishSignup({ method, email, first: first || 'Alex', last: last || 'Rivera', dob, verified: true, city: city || 'Austin, TX' }); }}>{back} <ArrowRight size={16} /></button>
                    </>
                  )}
                </motion.div>
              </AnimatePresence>
              <p className="signup-legal">By continuing you agree to the Terms and Privacy policy. You must be 18 or older and live in the US.</p>
            </section>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
});
