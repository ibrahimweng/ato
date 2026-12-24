// An on-chain receipt: what moved, from where to where, and its Solana signature.
// In the demo nothing is on a real network, so it opens here instead of on Solscan.

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import type { Coin } from '../lib/auction';
import { ESCROW_PROGRAM, short } from '../lib/chain';
import { usd } from '../lib/money';
import { sfx } from '../lib/sound';
import { EASE_OUT, softSpring } from './Bits';

export type ReceiptData = { title: string; amount: number; coin: Coin; sig: string; at: number; from: string; to: string };

const when = (t: number) => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export function Receipt({ data, onClose }: { data: ReceiptData | null; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!data) return;
    setCopied(false);
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [data, onClose]);
  const addr = (a: string) => (a.length > 30 ? short(a, 6, 6) : a);
  return createPortal(
    <AnimatePresence>
      {data && (
        <motion.div className="receipt-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: EASE_OUT }} onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
          <motion.div className="receipt-card" role="dialog" aria-label={data.title} initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.99 }} transition={softSpring}>
            <div className="receipt-top">
              <span className="eyebrow">Receipt · Solana</span>
              <button type="button" className="icon-btn ghost" onClick={onClose} aria-label="Close"><X size={15} /></button>
            </div>
            <div className="receipt-amt">
              <strong>{usd(data.amount)}</strong>
              <span><i className={`coin-dot ${data.coin.toLowerCase()}`} aria-hidden />{data.amount.toLocaleString('en-US')} {data.coin}</span>
            </div>
            <span className="receipt-status"><Check size={13} /> Finalized</span>
            <dl className="receipt-rows">
              <div><dt>What</dt><dd>{data.title}</dd></div>
              <div><dt>From</dt><dd className="mono">{addr(data.from)}</dd></div>
              <div><dt>To</dt><dd className="mono">{addr(data.to)}</dd></div>
              {data.to === 'Ato escrow' && <div><dt>Escrow</dt><dd className="mono">{short(ESCROW_PROGRAM, 6, 6)}</dd></div>}
              <div><dt>When</dt><dd>{when(data.at)}</dd></div>
              <div><dt>Fee</dt><dd>Under $0.01, paid by Ato</dd></div>
              <div>
                <dt>Signature</dt>
                <dd className="mono">
                  {short(data.sig, 8, 8)}
                  <button type="button" className="icon-btn ghost tiny" aria-label="Copy signature" onClick={() => { navigator.clipboard?.writeText(data.sig).catch(() => {}); sfx.tap(); setCopied(true); }}>
                    {copied ? <Check size={13} /> : <Copy size={13} />}
                  </button>
                </dd>
              </div>
            </dl>
            <p className="receipt-note"><ExternalLink size={13} aria-hidden /> In the live app this opens on Solscan, the public Solana explorer. This demo uses no real network.</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
