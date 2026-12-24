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

/** Past wallet activity, shown under this visit's own. */
export const WALLET_HISTORY = [
  { id: 'h1', label: 'Added from bank', sub: 'Checking ••42', amount: 2000, ago: '5d' },
  { id: 'h2', label: 'Won and paid', sub: 'Lot 46-1180 · 2006 Lexus IS 250', amount: -3180, ago: '3w' },
  { id: 'h3', label: 'Added from bank', sub: 'Checking ••42', amount: 5180, ago: '4w' },
];

/** The bank account money comes from and goes back to. */
export const BANK = 'Checking ••42';
