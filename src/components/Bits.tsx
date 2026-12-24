import { AnimatePresence, motion } from 'motion/react';
import { rival } from '../data/people';
import { usd } from '../lib/money';
import { SOFT_CLOSE, type Standing } from '../lib/auction';

const DIGITS = '0123456789';

// Motion: every move eases in and out. No springs, no bounce.
type Bezier = [number, number, number, number];
export const EASE: Bezier = [0.65, 0, 0.35, 1];
export const EASE_OUT: Bezier = [0.22, 1, 0.36, 1];
/** Small things: buttons, labels, chips. */
export const spring = { duration: 0.32, ease: EASE };
/** Cards and pop-overs. */
export const softSpring = { duration: 0.42, ease: EASE };
/** Big moves: the gallery, the bid panel growing. */
export const glide = { duration: 0.56, ease: EASE };

/** A number whose digits roll like an odometer when it changes. Dollars unless told otherwise. */
export function Rolling({ value, className, format = usd }: { value: number; className?: string; format?: (n: number) => string }) {
  const text = format(value);
  const chars = text.split('');
  return (
    <span className={`rolling ${className ?? ''}`} data-value={text}>
      <span className="sr-only">{text}</span>
      {chars.map((c, i) => {
        const key = chars.length - i; // keyed from the right, so new digits slide in on the left
        if (!DIGITS.includes(c)) return <span key={`s${key}`} className="rolling-sym" aria-hidden>{c}</span>;
        return (
          <span key={`d${key}`} className="rolling-col" aria-hidden>
            <motion.span className="rolling-track" initial={false} animate={{ y: `${-Number(c) * 10}%` }} transition={{ duration: 0.6, ease: EASE }}>
              {DIGITS.split('').map((d) => <span key={d}>{d}</span>)}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}

/** Time left, short: 0:42, 14:05, 2h 43m, 1d 3h. */
export function timeLeft(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s >= 86400) return `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h`;
  if (s >= 3600) return `${Math.floor(s / 3600)}h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}m`;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** How urgent the clock is, for color. */
export const urgency = (ms: number) => (ms <= 10_000 ? 'going' : ms <= SOFT_CLOSE ? 'final' : ms <= 3_600_000 ? 'soon' : 'calm');

/** Time left. Calm until the last 20 seconds, then it says "Going once". */
export function Countdown({ endAt, now, extendedAt, closed }: { endAt: number; now: number; extendedAt: number; closed?: boolean }) {
  const left = closed ? 0 : Math.max(0, endAt - now);
  const final = left <= SOFT_CLOSE;
  const label = left <= 0 ? 'Closed' : left <= 5000 ? 'Going twice' : left <= 10000 ? 'Going once' : final ? 'Final seconds' : 'Ends in';
  const short = left < 15 * 60_000;
  const frac = final ? left / SOFT_CLOSE : Math.min(1, left / (15 * 60_000));
  const flash = now - extendedAt < 1800;
  return (
    <div className={`countdown ${final ? 'final' : ''} ${left <= 10000 ? 'going' : ''}`}>
      <span className="countdown-label">{label}</span>
      <span className="countdown-time" aria-live="off">{timeLeft(left)}</span>
      {short && <span className="countdown-bar" aria-hidden><motion.span initial={false} animate={{ scaleX: frac }} transition={{ duration: 0.3, ease: 'linear' }} /></span>}
      <AnimatePresence>
        {flash && <motion.span className="countdown-flash" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={spring}>+20s</motion.span>}
      </AnimatePresence>
    </div>
  );
}

/** One quiet line that says where you stand. */
export function StandingLine({ standing, bids, won = false }: { standing: Standing; bids: number; won?: boolean }) {
  const text = won ? 'You won' : { none: bids ? 'Not bidding' : 'You haven’t bid yet', winning: 'You’re winning', outbid: 'You’ve been outbid' }[standing];
  return (
    <div className="standing-slot" aria-live="polite">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={won ? 'won' : standing} className={`standing standing-${standing}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={spring}>
          <i aria-hidden />{text}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

export function Avatar({ by, size = 28 }: { by: string; size?: number }) {
  if (by === 'you') return <span className="avatar avatar-you" style={{ width: size, height: size }} aria-hidden>You</span>;
  const initials = rival(by).name.slice(-2);
  return <span className="avatar" style={{ width: size, height: size }} aria-hidden>{initials}</span>;
}

export function SeverityDot({ severity, no, size = 'md' }: { severity: 'severe' | 'moderate' | 'ok'; no?: number; size?: 'sm' | 'md' }) {
  return <span className={`sev-dot sev-${severity} sev-${size}`} aria-hidden>{no ?? ''}</span>;
}

/** A section that folds away. Used for anything that is useful but not decisive. */
export function Fold({ title, meta, children, defaultOpen = false, id }: { title: string; meta?: string; children: React.ReactNode; defaultOpen?: boolean; id?: string }) {
  return (
    <details className="fold" open={defaultOpen} id={id}>
      <summary>
        <span className="fold-title">{title}</span>
        {meta && <span className="fold-meta">{meta}</span>}
        <span className="fold-chev" aria-hidden />
      </summary>
      <div className="fold-body">{children}</div>
    </details>
  );
}
