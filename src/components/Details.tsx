import { memo, useState } from 'react';
import { motion } from 'motion/react';
import { Camera, Check, FileText, Gauge, Hand, Heart, MapPin, ShieldCheck, Timer, Truck, X } from 'lucide-react';
import { LOT, MEDIA } from '../data/lot';
import { useAuction } from '../lib/auction';
import { fees, nextBid, total, usd } from '../lib/money';
import { sfx } from '../lib/sound';
import { BidHistory } from './Bid';
import { Rolling } from './Bits';
import { DAMAGE_NO } from './Gallery';

const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-40px' },
  transition: { type: 'spring', stiffness: 260, damping: 30 },
} as const;

export function TitleBlock() {
  const [watching, setWatching] = useState(false);
  return (
    <section className="title-block">
      <div className="title-meta">
        <span><MapPin size={14} /> {LOT.yard} yard</span>
        <span>Lot {LOT.number}</span>
      </div>
      <div className="title-row">
        <h1>{LOT.title}</h1>
        <motion.button
          type="button"
          className={`watch-btn ${watching ? 'is-on' : ''}`}
          whileTap={{ scale: 0.85 }}
          onClick={() => { sfx.tap(); setWatching((w) => !w); }}
          aria-pressed={watching}
        >
          <motion.span animate={watching ? { scale: [1, 1.5, 1], rotate: [0, -12, 0] } : { scale: 1 }} transition={{ duration: 0.4 }}>
            <Heart size={18} fill={watching ? 'currentColor' : 'none'} />
          </motion.span>
          {watching ? 'Watching' : 'Watch'}
        </motion.button>
      </div>
      <div className="chips">
        {LOT.chips.map((c, i) => (
          <motion.span key={c.label} className={`chip chip-${c.tone}`} initial={{ opacity: 0, scale: 0.6, rotate: -6 }} animate={{ opacity: 1, scale: 1, rotate: i % 2 ? 1.5 : -1.5 }} transition={{ type: 'spring', stiffness: 400, damping: 16, delay: 0.1 + i * 0.06 }}>
            {c.tone === 'ok' ? <Check size={14} strokeWidth={3} /> : <span className="chip-dot" />}{c.label}
          </motion.span>
        ))}
        <span className="chip chip-plain"><Gauge size={14} /> {LOT.odometer.toLocaleString('en-US')} mi</span>
      </div>
    </section>
  );
}

/** Is it a good deal? Your total plus repairs, against what it's worth fixed. */
export function DealMeter() {
  const a = useAuction();
  const at = a.leader === 'you' ? a.current : nextBid(a.current);
  const pay = total(at);
  const left = Math.max(0, LOT.retailValue - pay - LOT.repairEstimate);
  const pct = (n: number) => `${(n / LOT.retailValue) * 100}%`;
  return (
    <motion.section className="card deal" {...reveal}>
      <div className="section-head">
        <h2>Is it a good deal?</h2>
        <span className="muted small">Updates as people bid</span>
      </div>
      <div className="deal-bar" role="img" aria-label={`Your total ${usd(pay)}, repairs ${usd(LOT.repairEstimate)}, leaving ${usd(left)} of the ${usd(LOT.retailValue)} value`}>
        <motion.span className="deal-pay" animate={{ width: pct(pay) }} transition={{ type: 'spring', stiffness: 200, damping: 28 }} />
        <motion.span className="deal-fix" animate={{ width: pct(LOT.repairEstimate) }} />
        <motion.span className="deal-left" animate={{ width: pct(left) }} transition={{ type: 'spring', stiffness: 200, damping: 28 }} />
      </div>
      <div className="deal-legend">
        <div><span className="sw sw-pay" /><span>You pay (at {usd(at)})</span><Rolling value={pay} /></div>
        <div><span className="sw sw-fix" /><span>Repair estimate</span><b>{usd(LOT.repairEstimate)}</b></div>
        <div><span className="sw sw-left" /><span>Left over</span><Rolling value={left} /></div>
      </div>
      <p className="small muted">Worth about <b>{usd(LOT.retailValue)}</b> once fixed, based on recent sales of clean 2007 Shelby GTs.</p>
    </motion.section>
  );
}

export const Findings = memo(function Findings({ onJump }: { onJump: (mediaIndex: number, pinId: string) => void }) {
  const all = MEDIA.flatMap((m, i) => (m.kind === 'photo' ? m.pins.map((p) => ({ ...p, media: i, where: m.label })) : []));
  const damage = all.filter((p) => p.tone === 'damage');
  const ok = all.filter((p) => p.tone === 'ok');
  const Row = ({ p }: { p: (typeof all)[number] }) => (
    <li>
      <motion.button type="button" className={`finding finding-${p.tone}`} whileHover={{ x: 3 }} whileTap={{ scale: 0.97 }} onClick={() => { sfx.tap(); onJump(p.media, p.id); }}>
        <span className={`pin pin-${p.tone} pin-static`}>{p.tone === 'damage' ? DAMAGE_NO.get(p.id) : <Check size={13} strokeWidth={3.2} />}</span>
        <span className="finding-text"><strong>{p.title}</strong><span>{p.note}</span></span>
        <span className="finding-where"><Camera size={13} /> {p.where}</span>
      </motion.button>
    </li>
  );
  return (
    <motion.section className="card" {...reveal}>
      <div className="section-head">
        <h2>Every dent, pinned</h2>
        <span className="muted small">Tap one to see it on the photo</span>
      </div>
      <div className="findings">
        <div>
          <h3 className="findings-title tone-damage">Damage we found · {damage.length}</h3>
          <ul>{damage.map((p) => <Row key={p.id} p={p} />)}</ul>
        </div>
        <div>
          <h3 className="findings-title tone-ok">Checked and fine · {ok.length}</h3>
          <ul>{ok.map((p) => <Row key={p.id} p={p} />)}</ul>
        </div>
      </div>
    </motion.section>
  );
});

export const Condition = memo(function Condition() {
  return (
    <motion.section className="card" {...reveal}>
      <div className="section-head"><h2>Condition check</h2><span className="muted small">At the yard, Dec 18</span></div>
      <div className="condition">
        {LOT.condition.map((c) => (
          <div key={c.label} className={`cond ${c.ok ? 'is-ok' : 'is-no'}`}>
            <span className="cond-icon">{c.ok ? <Check size={16} strokeWidth={3} /> : <X size={16} strokeWidth={3} />}</span>
            <strong>{c.label}</strong>
            <span>{c.note}</span>
          </div>
        ))}
      </div>
    </motion.section>
  );
});

export const History = memo(function History() {
  return (
    <motion.section className="card" {...reveal}>
      <div className="section-head"><h2>History</h2><span className="muted small"><FileText size={13} /> From the vehicle history report</span></div>
      <ol className="timeline">
        {LOT.history.map((h, i) => (
          <motion.li key={h.when} initial={{ opacity: 0, x: -12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08, type: 'spring', stiffness: 300, damping: 30 }}>
            <span className="timeline-when">{h.when}</span>
            <strong>{h.what}</strong>
            <span>{h.note}</span>
          </motion.li>
        ))}
      </ol>
    </motion.section>
  );
});

export const Specs = memo(function Specs() {
  return (
    <motion.section className="card" {...reveal}>
      <div className="section-head"><h2>The car</h2></div>
      <dl className="specs">
        {LOT.specs.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
      </dl>
    </motion.section>
  );
});

export function Fees() {
  const a = useAuction();
  const at = a.leader === 'you' ? a.current : nextBid(a.current);
  return (
    <motion.section className="card" {...reveal}>
      <div className="section-head"><h2>What you'll pay</h2><span className="muted small">No surprises at checkout</span></div>
      <ul className="fee-list static">
        <li><span>Winning bid (if it ends at {usd(at)})</span><b>{usd(at)}</b></li>
        {fees(at).map((f) => <li key={f.label}><span>{f.label}<em>{f.hint}</em></span><b>{usd(f.amount)}</b></li>)}
        <li className="fee-sum"><span>Total</span><Rolling value={total(at)} /></li>
        <li className="fee-note">Sales tax depends on your state and is added at checkout.</li>
      </ul>
    </motion.section>
  );
}

export function LiveBids() {
  const a = useAuction();
  return (
    <motion.section className="card" {...reveal}>
      <div className="section-head"><h2>Live bids</h2><span className="muted small">{a.bids.length} so far</span></div>
      <BidHistory bids={a.bids} now={a.now} limit={8} />
    </motion.section>
  );
}

const TRUST = [
  { icon: ShieldCheck, tone: 'mint', title: 'We hold, we don’t charge', body: 'Bidding holds 10% of your bid. It comes back the moment you’re outbid.' },
  { icon: Timer, tone: 'sun', title: 'No last-second sniping', body: 'A bid in the final 20 seconds resets the clock to 20 seconds.' },
  { icon: Camera, tone: 'lilac', title: 'Every dent pinned', body: 'Our yard team marks damage on the photos, and what’s fine too.' },
  { icon: Hand, tone: 'peach', title: 'No accidental bids', body: 'You press and hold to bid, and see the full price before you do.' },
] as const;

export const Trust = memo(function Trust() {
  return (
    <motion.section className="trust" {...reveal}>
      <h2>How Ato keeps it fair</h2>
      <div className="trust-grid">
        {TRUST.map((t, i) => (
          <motion.div key={t.title} className={`trust-card tone-${t.tone}`} style={{ rotate: i % 2 ? 1.2 : -1.2 }} whileHover={{ rotate: 0, y: -4 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }}>
            <t.icon size={22} strokeWidth={2.4} />
            <strong>{t.title}</strong>
            <span>{t.body}</span>
          </motion.div>
        ))}
      </div>
    </motion.section>
  );
});

export const Pickup = memo(function Pickup() {
  return (
    <motion.section className="card pickup" {...reveal}>
      <Truck size={26} />
      <div>
        <strong>Pick it up or ship it</strong>
        <span>Collect from the {LOT.yard} yard within 5 business days, or have it shipped from $480.</span>
      </div>
    </motion.section>
  );
});

export const Footer = memo(function Footer({ onReplay }: { onReplay: () => void }) {
  return (
    <footer className="footer">
      <p><b>This is a prototype.</b> The bids, bidders and money are not real, and the listing details are made up.</p>
      <p>
        Photos: “Wrecked Shelby Mustang” and “Shelby Mustang” by{' '}
        <a href="https://www.flickr.com/photos/aresauburnphotos/" target="_blank" rel="noreferrer">aresauburn™</a> on Flickr,{' '}
        <a href="https://creativecommons.org/licenses/by-sa/2.0/" target="_blank" rel="noreferrer">CC BY-SA 2.0</a>.
        Cropped, plates blurred, and cut into a walkaround video, shared under the same license.
      </p>
      <button type="button" className="link-btn" onClick={() => { sfx.tap(); onReplay(); }}>Replay the auction</button>
    </footer>
  );
});
