// After you win: one sheet that follows the car home. Pay into escrow, watch it get picked up
// and driven to you, confirm it arrived as described, and the escrow pays the seller.
// Then leave a review, which goes on the seller's profile.

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, Lock, ShieldCheck, Star, Truck, X } from 'lucide-react';
import { lotBySlug } from '../data/lots';
import { REVIEW_TAGS, SELLERS, sellerFor, type Seller } from '../data/people';
import { lotName, photoUrl } from '../data/types';
import { STAGES, STAGE_MS, advanceOrder, available, canPay, confirmDelivery, leaveReview, leftToPay, payEscrow, useAuction, type Order, type Stage } from '../lib/auction';
import { ESCROW_PROGRAM, solAddress } from '../lib/chain';
import { total, usd } from '../lib/money';
import { orderSheet, openSeller, sellerSheet } from '../lib/sheets';
import { sfx } from '../lib/sound';
import { EASE, EASE_OUT, softSpring } from './Bits';
import { openWallet } from './Chrome';
import { Receipt, type ReceiptData } from './Receipt';
import { Sticker } from './Stickers';

/* ---------- the sheet itself: from the right on a laptop, from the bottom on a phone ---------- */

const away = () => (window.matchMedia('(max-width: 760px)').matches ? { x: 0, y: '104%', opacity: 0.6 } : { x: '104%', y: 0, opacity: 0.6 });

function Sheet({ open, label, onClose, children, wide = false }: { open: boolean; label: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.receipt-scrim')) onClose(); };
    window.addEventListener('keydown', key);
    document.documentElement.classList.add('sheet-open');
    return () => { window.removeEventListener('keydown', key); document.documentElement.classList.remove('sheet-open'); };
  }, [open, onClose]);
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div key="scrim" className="side-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease: EASE }} onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
          <motion.aside className={`side-sheet ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={label} initial={away()} animate={{ x: 0, y: 0, opacity: 1 }} exit={away()} transition={{ duration: 0.56, ease: EASE }}>
            <button type="button" className="icon-btn side-x" onClick={onClose} aria-label="Close"><X size={16} /></button>
            {children}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* ---------- where the car is ---------- */

const HEAD: Record<Stage, [string, string]> = {
  unpaid: ['Pay to lock it in', 'Pay the rest within 2 days. It goes into escrow, not to the seller.'],
  escrow: ['Your money is safe in escrow', 'Ato Haul is on its way to the yard to pick it up.'],
  pickup: ['Picked up from the yard', 'The driver checked it against the 3D scan and the pins.'],
  transit: ['On the way to you', 'Truck 14 is bringing it to your door.'],
  delivered: ['It’s here. Check it over.', 'Walk around it with the pins. If it matches, release the money.'],
  released: ['Done. The seller is paid.', 'Escrow sent the money the moment you confirmed. Time to fix it.'],
  reviewed: ['Thanks for the review', 'It’s on the seller’s profile, at the top.'],
};

const at = (s: Stage) => STAGES.indexOf(s);
const clockTime = (t: number) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

/** The route from the yard to you, with the truck moving along it. */
function Route({ o, now, city }: { o: Order; now: number; city: string }) {
  const k = at(o.stage);
  let p = 0;
  if (o.stage === 'pickup') p = 0.06;
  else if (o.stage === 'transit') p = 0.08 + 0.86 * Math.min(1, (now - o.stageAt) / (STAGE_MS.transit ?? 1));
  else if (k >= at('delivered')) p = 1;
  return (
    <div className="route" aria-label={p >= 1 ? 'Delivered' : `About ${Math.round(p * 100)}% of the way`}>
      <span className="route-end"><i />{city} yard</span>
      <div className="route-line">
        <motion.span className="route-done" initial={false} animate={{ width: `${p * 100}%` }} transition={{ duration: 0.4, ease: 'linear' }} />
        <motion.span className="route-truck" initial={false} animate={{ left: `${p * 100}%` }} transition={{ duration: 0.4, ease: 'linear' }}><Truck size={14} /></motion.span>
      </div>
      <span className="route-end you"><i />You</span>
    </div>
  );
}

function Stars({ value, onPick, size = 26 }: { value: number; onPick?: (n: number) => void; size?: number }) {
  return (
    <span className="stars" role={onPick ? 'radiogroup' : 'img'} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => onPick ? (
        <button key={n} type="button" role="radio" aria-checked={n === value} aria-label={`${n} star${n > 1 ? 's' : ''}`} className={n <= value ? 'on' : ''} onClick={() => { sfx.tap(); onPick(n); }}><Star size={size} /></button>
      ) : <i key={n} className={n <= value ? 'on' : ''}><Star size={size} /></i>)}
    </span>
  );
}

function ReviewForm({ slug, seller }: { slug: string; seller: Seller }) {
  const [stars, setStars] = useState(5);
  const [tags, setTags] = useState<string[]>(['As described']);
  const [text, setText] = useState('');
  return (
    <div className="review-form">
      <span className="eyebrow">Review {seller.name.replace('Verified ', '')}</span>
      <Stars value={stars} onPick={setStars} />
      <div className="chips">
        {REVIEW_TAGS.map((t) => (
          <button key={t} type="button" className={`chip ${tags.includes(t) ? 'on' : ''}`} onClick={() => { sfx.tap(); setTags((v) => v.includes(t) ? v.filter((x) => x !== t) : [...v, t]); }}>{t}</button>
        ))}
      </div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="How was the car, the pickup, the title?" rows={3} maxLength={280} />
      <button type="button" className="btn btn-primary" onClick={() => leaveReview(slug, { stars, tags, text: text.trim() || 'Car was as described. Easy pickup.' })}>Post review</button>
    </div>
  );
}

export function OrderSheet() {
  const slug = orderSheet.use();
  const st = useAuction();
  const o = slug ? st.orders[slug] : undefined;
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const close = () => orderSheet.set(null);
  if (slug && !o) return null;
  const lot = slug ? lotBySlug(slug)! : null;
  const seller = slug ? sellerFor(slug) : null;
  const k = o ? at(o.stage) : 0;
  const left = slug ? leftToPay(st, slug) : 0;
  const short = Math.max(0, left - available(st));
  const steps: { s: Stage; title: string; sub: string; tx?: string; txTitle?: string }[] = lot && o ? [
    { s: 'escrow', title: 'Paid into escrow', sub: 'Held on Solana by the Ato escrow', tx: o.payTx, txTitle: 'Escrow payment' },
    { s: 'pickup', title: `Picked up in ${lot.city}`, sub: 'Checked against the scan' },
    { s: 'transit', title: 'On the way', sub: 'Ato Haul · Truck 14 · about 2 days' },
    { s: 'delivered', title: 'Delivered', sub: 'You check it over' },
    { s: 'released', title: 'Paid to the seller', sub: 'Escrow released when you confirmed', tx: o.releaseTx, txTitle: 'Escrow release' },
    { s: 'reviewed', title: 'Review posted', sub: 'On the seller’s profile' },
  ] : [];

  return (
    <>
      <Sheet open={!!(slug && o)} label="Your car" onClose={close}>
        {lot && o && seller && (
          <div className="order">
            <header className="order-head">
              <img src={photoUrl(lot.photos[0], 's')} alt="" />
              <span>
                <span className="eyebrow">Lot {lot.number} · Yours</span>
                <strong>{lotName(lot)}</strong>
                <button type="button" className="seller-link" onClick={() => { sfx.tap(); openSeller(seller.id); }}>
                  <ShieldCheck size={13} aria-hidden /> {seller.name} · <Star size={12} className="star-on" aria-hidden /> {seller.rating} <ArrowRight size={12} aria-hidden />
                </button>
              </span>
            </header>

            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div key={o.stage} className="order-now" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8, transition: { duration: 0.2 } }} transition={{ duration: 0.5, ease: EASE_OUT }}>
                <h2>{HEAD[o.stage][0]}</h2>
                <p>{HEAD[o.stage][1]}</p>
              </motion.div>
            </AnimatePresence>

            {o.stage !== 'unpaid' && <Route o={o} now={st.now} city={lot.city} />}

            {o.stage === 'unpaid' && (
              <div className="order-pay">
                <dl className="calc">
                  <div><dt>Winning bid</dt><dd>{usd(st.lots[slug!].current)}</dd></div>
                  <div><dt>Fees</dt><dd>{usd(total(st.lots[slug!].current) - st.lots[slug!].current)}</dd></div>
                  {st.lots[slug!].you.held > 0 && <div><dt>Already held</dt><dd>−{usd(st.lots[slug!].you.held)}</dd></div>}
                  <div className="sum"><dt>Left to pay</dt><dd>{usd(left)}</dd></div>
                </dl>
                {canPay(st, slug!) ? (
                  <button type="button" className="btn btn-solar btn-lg" onClick={() => payEscrow(slug!)}><Lock size={16} /> Pay {usd(left)} into escrow</button>
                ) : (
                  <>
                    <button type="button" className="btn btn-primary btn-lg" onClick={() => { close(); setTimeout(() => openWallet('in', short), 300); }}>Add {usd(short)} to your wallet</button>
                    <p className="hint">You have {usd(available(st))} free. Add USDC or USDT on Solana, then pay from here.</p>
                  </>
                )}
              </div>
            )}

            {o.stage !== 'unpaid' && (
              <ol className="order-steps">
                {steps.map((x) => {
                  const done = k >= at(x.s);
                  const now = o.stage === x.s;
                  return (
                    <li key={x.s} className={`${done ? 'done' : ''} ${now ? 'now' : ''}`}>
                      <span className="step-dot" aria-hidden>{done && !now ? <Check size={11} /> : null}</span>
                      <span className="step-main">
                        <strong>{x.title}</strong>
                        <small>{x.sub}{done && x.tx && <> · <button type="button" className="tx-link" onClick={() => { sfx.tap(); setReceipt({ title: x.txTitle!, amount: o.total, coin: 'USDC', sig: x.tx!, at: o.stageAt, from: x.s === 'escrow' ? solAddress('ato-demo-buyer') : ESCROW_PROGRAM, to: x.s === 'escrow' ? 'Ato escrow' : solAddress(seller.id) }); }}>Receipt</button></>}</small>
                      </span>
                      {now && x.s !== 'reviewed' && x.s !== 'released' && x.s !== 'delivered' && <span className="step-when">{clockTime(o.stageAt)}</span>}
                    </li>
                  );
                })}
              </ol>
            )}

            {(o.stage === 'escrow' || o.stage === 'pickup' || o.stage === 'transit') && (
              <div className="order-foot">
                <p className="hint"><Lock size={13} aria-hidden /> {usd(o.total)} stays in escrow until you confirm the car arrived as described.</p>
                <button type="button" className="tx-link" onClick={() => { sfx.tap(); advanceOrder(slug!); }}>Demo: skip ahead</button>
              </div>
            )}

            {o.stage === 'delivered' && (
              <div className="order-act">
                <button type="button" className="btn btn-solar btn-lg" onClick={() => confirmDelivery(slug!)}><Check size={17} /> It matches. Pay the seller</button>
                <p className="hint">Something wrong? Don’t confirm. Tell us within 48 hours and the money stays in escrow while we sort it out.</p>
              </div>
            )}

            {o.stage === 'released' && <ReviewForm slug={slug!} seller={seller} />}

            {o.stage === 'reviewed' && o.review && (
              <div className="order-act">
                <div className="my-review"><Stars value={o.review.stars} size={16} /><p>“{o.review.text}”</p></div>
                <button type="button" className="btn btn-quiet" onClick={() => { sfx.tap(); openSeller(seller.id); }}>See it on the seller’s profile <ArrowRight size={15} /></button>
              </div>
            )}

            {(o.stage === 'released' || o.stage === 'reviewed') && (
              <motion.div className="order-sticker" initial={{ opacity: 0, scale: 0.5, rotate: -24 }} animate={{ opacity: 1, scale: 1, rotate: -8 }} transition={{ type: 'spring', stiffness: 240, damping: 15, delay: 0.3 }} aria-hidden>
                <Sticker name="built" size={170} />
                <small>Sticker earned · first fix</small>
              </motion.div>
            )}
          </div>
        )}
      </Sheet>
      <Receipt data={receipt} onClose={() => setReceipt(null)} />
    </>
  );
}

/* ---------- a seller's profile, with reviews ---------- */

export function SellerSheet() {
  const id = sellerSheet.use();
  const st = useAuction();
  const seller = SELLERS.find((x) => x.id === id);
  const mine = Object.values(st.orders).filter((o) => o.review && sellerFor(o.slug).id === id);
  const count = seller ? seller.reviews.length + mine.length : 0;
  return (
    <Sheet open={!!seller} label={seller?.name ?? 'Seller'} onClose={() => sellerSheet.set(null)}>
      {seller && (
        <div className="seller">
          <header className="seller-head">
            <span className="seller-mark" aria-hidden><ShieldCheck size={22} /></span>
            <span className="eyebrow">Verified seller · since {seller.since}</span>
            <h2>{seller.name}</h2>
            <div className="seller-stats">
              <span><strong>{seller.rating}</strong><small><Star size={11} className="star-on" aria-hidden /> rating</small></span>
              <span><strong>{seller.sold + mine.length}</strong><small>cars sold</small></span>
              <span><strong>{count}</strong><small>reviews</small></span>
            </div>
            <p className="hint">Every seller on Ato is checked before they list. Every car is captured on site, and buyers pay into escrow, so the seller is paid only after delivery.</p>
          </header>
          <ul className="reviews">
            {mine.map((o) => (
              <motion.li key={o.slug} className="is-mine" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={softSpring}>
                <div className="rev-top"><Stars value={o.review!.stars} size={13} /><span className="tag you">You</span><small>Just now</small></div>
                <p>{o.review!.text}</p>
                <small className="rev-who">{lotName(lotBySlug(o.slug)!)}{o.review!.tags.length ? ` · ${o.review!.tags.join(' · ')}` : ''}</small>
              </motion.li>
            ))}
            {seller.reviews.map((r) => (
              <li key={r.id}>
                <div className="rev-top"><Stars value={r.stars} size={13} /><span className="tag">Sample</span><small>{r.ago}</small></div>
                <p>{r.text}</p>
                <small className="rev-who">{r.who}, {r.city} · {r.car}</small>
              </li>
            ))}
          </ul>
          <p className="hint fine">Sample reviews show how reviews will look. Real ones come only from buyers who paid through escrow.</p>
        </div>
      )}
    </Sheet>
  );
}
