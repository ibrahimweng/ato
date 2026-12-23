import { AnimatePresence, motion } from 'motion/react';
import { rival } from '../data/lot';
import { clock } from '../lib/hooks';
import { usd } from '../lib/money';
import { SOFT_CLOSE } from '../lib/auction';

const DIGITS = '0123456789';
export const spring = { type: 'spring' as const, stiffness: 420, damping: 36, mass: 0.9 };
export const softSpring = { type: 'spring' as const, stiffness: 260, damping: 30 };
/** The calm spring for big moves: the ring, the buy bar growing. */
export const glide = { type: 'spring' as const, stiffness: 170, damping: 26, mass: 1 };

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
            <motion.span className="rolling-track" initial={false} animate={{ y: `${-Number(c) * 10}%` }} transition={{ type: 'spring', stiffness: 220, damping: 28 }}>
              {DIGITS.split('').map((d) => <span key={d}>{d}</span>)}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}

/** Time left. Calm until the last 20 seconds, then it says "Going once". */
export function Countdown({ endAt, now, extendedAt }: { endAt: number; now: number; extendedAt: number }) {
  const left = Math.max(0, endAt - now);
  const final = left <= SOFT_CLOSE;
  const label = left <= 0 ? 'Sold' : left <= 5000 ? 'Going twice' : left <= 10000 ? 'Going once' : final ? 'Final seconds' : 'Ends in';
  const frac = final ? left / SOFT_CLOSE : Math.min(1, left / 90_000);
  const flash = now - extendedAt < 1800;
  return (
    <div className={`countdown ${final ? 'final' : ''} ${left <= 10000 ? 'going' : ''}`}>
      <span className="countdown-label">{label}</span>
      <span className="countdown-time" aria-live="off">{clock(left)}</span>
      <span className="countdown-bar" aria-hidden><motion.span initial={false} animate={{ scaleX: frac }} transition={{ duration: 0.25, ease: 'linear' }} /></span>
      <AnimatePresence>
        {flash && <motion.span className="countdown-flash" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>+20s</motion.span>}
      </AnimatePresence>
    </div>
  );
}

export type Standing = 'none' | 'winning' | 'outbid';

/** One quiet line that says where you stand. */
export function StandingLine({ standing, bids }: { standing: Standing; bids: number }) {
  const text = { none: bids ? 'Not bidding' : 'You haven’t bid yet', winning: 'You’re winning', outbid: 'You’ve been outbid' }[standing];
  return (
    <div className="standing-slot" aria-live="polite">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={standing} className={`standing standing-${standing}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={spring}>
          <i aria-hidden />{text}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

export function Avatar({ by, size = 28 }: { by: string; size?: number }) {
  if (by === 'you') return <span className="avatar avatar-you" style={{ width: size, height: size }} aria-hidden>You</span>;
  const r = rival(by);
  const initials = r.name.replace('Bidder ', '').slice(-2);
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
