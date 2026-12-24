// Pretend Solana details for the demo: addresses, transaction signatures and explorer links.
// Nothing here touches a real network.

const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

function b58(n: number, seed?: string) {
  let h = 2166136261;
  if (seed) for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const rnd = seed ? () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; } : Math.random;
  let out = '';
  for (let i = 0; i < n; i++) out += B58[Math.floor(rnd() * 58)];
  return out;
}

/** A wallet address, the same every time for the same seed. */
export const solAddress = (seed: string) => b58(44, seed);
/** A transaction signature. */
export const solSig = () => b58(88);
/** "7Hk2…9fK2" */
export const short = (s: string, a = 4, b = 4) => (s.length > a + b + 1 ? `${s.slice(0, a)}…${s.slice(-b)}` : s);
/** Where the receipt would be on a public explorer. */
export const explorerTx = (sig: string) => `https://solscan.io/tx/${sig}?cluster=devnet`;
/** A Solana address is 32 to 44 base58 characters. */
export const isSolAddress = (s: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s.trim());
/** The escrow program that holds the money. Made up for the demo. */
export const ESCROW_PROGRAM = solAddress('ato-escrow-program');
