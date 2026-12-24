// The other bidders and your wallet. Made up for the demo.

export const RIVALS = [
  { id: 'r4821', name: 'Bidder 4821', city: 'Fresno, CA' },
  { id: 'r1190', name: 'Bidder 1190', city: 'Reno, NV' },
  { id: 'r3307', name: 'Bidder 3307', city: 'Portland, OR' },
  { id: 'r5512', name: 'Bidder 5512', city: 'Boise, ID' },
  { id: 'r2046', name: 'Bidder 2046', city: 'Austin, TX' },
  { id: 'r7731', name: 'Bidder 7731', city: 'Tulsa, OK' },
  { id: 'r6158', name: 'Bidder 6158', city: 'Dayton, OH' },
  { id: 'r9402', name: 'Bidder 9402', city: 'Mesa, AZ' },
];
export const rival = (id: string) => RIVALS.find((r) => r.id === id) ?? RIVALS[0];

export const WALLET = 4000;

/** Past wallet activity, shown under this visit's own. Stablecoins on Solana, shown in dollars. */
export const WALLET_HISTORY = [
  { id: 'h1', label: 'Deposit · USDC', sub: 'Solana · 3vQp…h8Xe', amount: 2000, ago: '5d' },
  { id: 'h2', label: 'Paid into escrow', sub: 'Lot 46-1180 · 2006 Lexus IS 250', amount: -3180, ago: '3w' },
  { id: 'h3', label: 'Deposit · USDT', sub: 'Solana · 9aLm…Tq4r', amount: 5180, ago: '4w' },
];

/* ---------- sellers ---------- */

export type SellerReview = { id: string; stars: number; text: string; who: string; city: string; ago: string; car: string; tags: string[] };
export type Seller = { id: string; name: string; since: string; sold: number; rating: number; reviews: SellerReview[] };

/** Every seller on Ato is verified. Names stay private: a seller is a number. Sample reviews. */
export const SELLERS: Seller[] = [
  {
    id: 's204', name: 'Verified seller 204', since: '2024', sold: 212, rating: 4.8,
    reviews: [
      { id: 'v1', stars: 5, text: 'Car was exactly as pinned. The frame note was spot on, saved me a trip.', who: 'Marcus T.', city: 'Stockton, CA', ago: '2w', car: '2005 Honda Civic', tags: ['As described', 'Easy pickup'] },
      { id: 'v2', stars: 5, text: 'Keys, title, all there. Escrow released the day it hit my driveway.', who: 'Dani R.', city: 'Reno, NV', ago: '1mo', car: '2011 Mazda 3', tags: ['Fast title'] },
      { id: 'v3', stars: 4, text: 'One extra scratch on the bumper not in the photos. Small stuff, still a great buy.', who: 'Kev O.', city: 'Fresno, CA', ago: '2mo', car: '2008 Toyota Camry', tags: ['Good value'] },
    ],
  },
  {
    id: 's118', name: 'Verified seller 118', since: '2025', sold: 87, rating: 4.7,
    reviews: [
      { id: 'v4', stars: 5, text: 'Starts and drives, like it said. Drove it onto the trailer myself.', who: 'Ana P.', city: 'Austin, TX', ago: '3w', car: '2012 Ford Focus', tags: ['As described'] },
      { id: 'v5', stars: 4, text: 'Pickup window was tight but the yard was helpful.', who: 'Jay W.', city: 'Dallas, TX', ago: '2mo', car: '2009 Nissan Altima', tags: ['Easy pickup'] },
    ],
  },
  {
    id: 's351', name: 'Verified seller 351', since: '2023', sold: 340, rating: 4.9,
    reviews: [
      { id: 'v6', stars: 5, text: 'Every dent was in the 3D scan. No surprises at all.', who: 'Rosa M.', city: 'Phoenix, AZ', ago: '1w', car: '2014 Subaru Outback', tags: ['As described', 'Fast title'] },
      { id: 'v7', stars: 5, text: 'Bought my first project car here. Already back on the road.', who: 'Theo K.', city: 'Denver, CO', ago: '1mo', car: '2007 Acura TSX', tags: ['Good value'] },
    ],
  },
];
/** Which seller listed a car: spread across the three, the same car always the same seller. */
export const sellerFor = (slug: string) => SELLERS[[...slug].reduce((t, c) => t + c.charCodeAt(0), 0) % SELLERS.length];
export const REVIEW_TAGS = ['As described', 'Easy pickup', 'Fast title', 'Good value', 'Great seller'];
