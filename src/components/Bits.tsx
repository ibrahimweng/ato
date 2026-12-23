import { AnimatePresence, motion } from 'motion/react';
import { Check, Sparkles, Zap } from 'lucide-react';
import { rival } from '../data/lot';
import { clock } from '../lib/hooks';
import { usd } from '../lib/money';
import { SOFT_CLOSE } from '../lib/auction';

const DIGITS = '0123456789';

/** A dollar amount whose digits roll like an odometer when it changes. */
export function Rolling({ value, className }: { value: number; className?: string }) {
  const text = usd(value);
  const chars = text.split('');
  return (
    <span className={`rolling ${className ?? ''}`} data-value={text}>
      <span className="sr-only">{text}</span>
      {chars.map((c, i) => {
        const key = chars.length - i; // key from the right so new digits slide in on the left
        if (!DIGITS.includes(c)) return <span key={`s${key}`} className="rolling-sym" aria-hidden>{c}</span>;
        return (
          <span key={`d${key}`} className="rolling-col" aria-hidden>
            <motion.span
              className="rolling-track"
              initial={false}
              animate={{ y: `${-Number(c) * 10}%` }}
              transition={{ type: 'spring', stiffness: 260, damping: 26, mass: 0.8 }}
            >
              {DIGITS.split('').map((d) => <span key={d}>{d}</span>)}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}

/** Time left, with a ring that empties. Goes orange in the final 20 seconds. */
export function Countdown({ endAt, now, extendedAt, size = 64 }: { endAt: number; now: number; extendedAt: number; size?: number }) {
  const left = Math.max(0, endAt - now);
  const final = left <= SOFT_CLOSE;
  const frac = final ? left / SOFT_CLOSE : Math.min(1, left / 90_000);
  const r = size / 2 - 5;
  const c = 2 * Math.PI * r;
  const tone = left <= 5000 ? 'hot' : final ? 'warm' : 'calm';
  const label = left <= 0 ? 'Sold' : left <= 5000 ? 'Going twice…' : left <= 10000 ? 'Going once…' : 'Ends in';
  const flash = now - extendedAt < 1600;
  return (
    <div className={`countdown ${tone} ${left <= 10000 ? 'going' : ''}`}>
      <div className="countdown-ring" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
          <circle cx={size / 2} cy={size / 2} r={r} className="ring-bg" />
          <circle cx={size / 2} cy={size / 2} r={r} className="ring-fg" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
        </svg>
        <span className="countdown-time" aria-live="off">{clock(left)}</span>
        <AnimatePresence>
          {flash && (
            <motion.span className="countdown-flash" initial={{ opacity: 0, y: 6, scale: 0.6 }} animate={{ opacity: 1, y: -4, scale: 1 }} exit={{ opacity: 0, y: -14 }} transition={{ type: 'spring', stiffness: 500, damping: 22 }}>
              +time
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <motion.span key={label} className="countdown-label" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>{label}</motion.span>
    </div>
  );
}

export type Standing = 'watching' | 'winning' | 'outbid';

/** The sticker that tells you, at a glance, where you stand. */
export function Sticker({ standing, watching, tilt = -3 }: { standing: Standing; watching: number; tilt?: number }) {
  const content = {
    watching: { icon: <span className="live-dot" />, text: `Live · ${watching} watching` },
    winning: { icon: <Check size={16} strokeWidth={3} />, text: "You're winning!" },
    outbid: { icon: <Zap size={16} strokeWidth={2.6} />, text: 'Outbid! Bid again' },
  }[standing];
  return (
    <div className="sticker-slot" aria-live="polite">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={standing}
          className={`sticker sticker-${standing}`}
          initial={{ rotateX: -90, scale: 0.7, opacity: 0 }}
          animate={standing === 'outbid'
            ? { rotateX: 0, scale: 1, opacity: 1, rotate: [tilt, tilt - 5, tilt + 5, tilt - 3, tilt] }
            : { rotateX: 0, scale: 1, opacity: 1, rotate: tilt }}
          exit={{ rotateX: 90, scale: 0.7, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 18, rotate: { duration: 0.5 } }}
        >
          {content.icon}
          <span>{content.text}</span>
          {standing === 'winning' && <Sparkles size={14} className="sticker-spark" />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export function Avatar({ by, size = 34 }: { by: string; size?: number }) {
  if (by === 'you') return <span className="avatar avatar-you" style={{ width: size, height: size }}>You</span>;
  const r = rival(by);
  return <span className="avatar" style={{ width: size, height: size, background: r.color }} aria-hidden>{r.emoji}</span>;
}
