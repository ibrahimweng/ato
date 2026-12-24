// Terms, privacy and credits: one small modal behind a tiny footer link, never on the page itself.

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { BRAND_PHOTOS } from '../data/brand';
import { LOTS } from '../data/lots';
import { lotName } from '../data/types';
import { legalSheet } from '../lib/sheets';
import { sfx } from '../lib/sound';
import { EASE_OUT, softSpring, spring } from './Bits';

const TABS = [
  { id: 'terms', label: 'Terms' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'credits', label: 'Credits' },
] as const;

function Terms() {
  return (
    <div className="legal-text">
      <p className="legal-lead">The short version. Ato is a prototype: no real cars, money or coins move.</p>
      <h3>Bidding</h3>
      <ul>
        <li>A bid is a promise to buy. If you win, you pay within 2 days.</li>
        <li>Ato holds 10% of your bid (at least $300) from your wallet. It comes back the moment you’re outbid or the auction ends without you.</li>
        <li>A bid in the last 20 seconds puts the clock back to 20 seconds, so nobody wins by sniping.</li>
      </ul>
      <h3>Paying and escrow</h3>
      <ul>
        <li>Your wallet holds dollars as USDC or USDT on Solana. Send only those coins, only on Solana.</li>
        <li>When you pay, the money goes into an escrow contract, not to the seller. It’s released when you confirm the car arrived as described, or 48 hours after delivery if you report nothing.</li>
        <li>Report a problem within 48 hours and the money stays in escrow while we sort it out.</li>
        <li>Fees: buyer fee 9% (at least $300), online bidding $79, yard gate $95, title $85.</li>
      </ul>
      <h3>The cars</h3>
      <ul>
        <li>Cars are sold as is, with the damage shown in the capture. Estimates are a guide, not a quote.</li>
        <li>Salvage and rebuilt titles follow your state’s rules. Some need an inspection before the car goes back on the road.</li>
      </ul>
      <h3>You</h3>
      <ul>
        <li>You must be 18 or older and live in the United States, and you confirm who you are with an ID and a selfie before you bid.</li>
      </ul>
    </div>
  );
}

function Privacy() {
  return (
    <div className="legal-text">
      <p className="legal-lead">We ask for as little as we can, and we never sell it.</p>
      <h3>What we keep</h3>
      <ul>
        <li>Your name, date of birth and email, your wallet address, and your bids and purchases.</li>
        <li>Your ID and selfie are used once, to confirm you’re a real person who lives where you say. We keep the result, not the pictures: they’re deleted within 30 days.</li>
      </ul>
      <h3>Who sees what</h3>
      <ul>
        <li>Other bidders and sellers see a bidder number, never your name.</li>
        <li>Payments on Solana are public, like any blockchain. Your name is never put on-chain.</li>
        <li>The haulier gets your delivery address, only for the trip.</li>
      </ul>
      <h3>Your choices</h3>
      <ul>
        <li>Download or delete your account at any time.</li>
        <li>In this demo nothing leaves your browser. What you type stays in this browser, and “Start again” clears it.</li>
      </ul>
    </div>
  );
}

function CreditsAll() {
  return (
    <div className="legal-text credits-all">
      <p className="legal-lead">Real photos of real wrecks, used under Creative Commons. Plates and people blurred, colors softened. The auctions around them are made up.</p>
      {LOTS.map((l) => (
        <section key={l.slug}>
          <h3>{lotName(l)}</h3>
          <ul>
            {l.credits.map((c) => (
              <li key={c.url}>{c.what}: “{c.title}” by {c.author} · <a href={c.url} target="_blank" rel="noreferrer">source</a> · <a href={c.licenseUrl} target="_blank" rel="noreferrer">{c.license}</a></li>
            ))}
          </ul>
          {l.slug === 'bmw-m5-2003' && <p className="fine">The photos are of a similar E39, standing in for the capturer’s. The engine sound is another BMW M engine.</p>}
        </section>
      ))}
      <section>
        <h3>People in the shop</h3>
        <ul>
          {BRAND_PHOTOS.map((p) => <li key={p.src}>Photo by {p.author} on {p.site} · <a href={p.page} target="_blank" rel="noreferrer">source</a></li>)}
        </ul>
      </section>
      <section>
        <h3>Type and code</h3>
        <ul>
          <li>Geist and Geist Mono, SIL Open Font License.</li>
          <li>React, Motion, three.js, Spark and Lucide icons, each under its own open-source license.</li>
        </ul>
      </section>
    </div>
  );
}

export function LegalModal() {
  const tab = legalSheet.use();
  useEffect(() => {
    if (!tab) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') legalSheet.set(null); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [tab]);
  return createPortal(
    <AnimatePresence>
      {tab && (
        <motion.div className="receipt-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: EASE_OUT }} onPointerDown={(e) => { if (e.target === e.currentTarget) legalSheet.set(null); }}>
          <motion.div className="legal" role="dialog" aria-modal="true" aria-label="Terms, privacy and credits" initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.99 }} transition={softSpring}>
            <div className="legal-top">
              <div className="seg legal-tabs" role="tablist">
                {TABS.map((t) => (
                  <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'on' : ''} onClick={() => { sfx.tap(); legalSheet.set(t.id); }}>
                    {tab === t.id && <motion.span layoutId="legal-tab" className="seg-pill" transition={spring} />}
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>
              <button type="button" className="icon-btn ghost" onClick={() => legalSheet.set(null)} aria-label="Close"><X size={15} /></button>
            </div>
            <div className="legal-body">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ duration: 0.35, ease: EASE_OUT }}>
                  {tab === 'terms' && <Terms />}
                  {tab === 'privacy' && <Privacy />}
                  {tab === 'credits' && <CreditsAll />}
                </motion.div>
              </AnimatePresence>
            </div>
            <p className="legal-foot">Updated December 2026 · A prototype, not legal advice.</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
