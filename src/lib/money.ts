// Money rules for the demo auction. One place, so every screen agrees.

export const usd = (n: number) => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');

/** The smallest step a bid can go up by. */
export const increment = (current: number) => (current < 10000 ? 100 : 250);

export const nextBid = (current: number) => current + increment(current);

/** We hold 10% of your bid (or your max), at least $300. */
export const holdFor = (amount: number) => Math.max(300, Math.round(amount * 0.1));

/** How much you could bid with what's in your wallet. */
export const buyingPower = (available: number) => Math.floor(available / 0.1);

export type FeeLine = { label: string; amount: number; hint: string };

export const fees = (bid: number): FeeLine[] => [
  { label: 'Buyer fee', amount: Math.max(300, Math.round(bid * 0.09)), hint: '9% of the price, at least $300' },
  { label: 'Online bidding', amount: 79, hint: 'Flat fee' },
  { label: 'Yard gate', amount: 95, hint: 'Paid when you collect' },
  { label: 'Title and paperwork', amount: 85, hint: 'Salvage title transfer' },
];

export const feeTotal = (bid: number) => fees(bid).reduce((s, f) => s + f.amount, 0);
export const total = (bid: number) => bid + feeTotal(bid);
