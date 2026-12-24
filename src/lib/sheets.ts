// Which sheet is open: the car you won (its escrow and delivery), a seller's profile, the legal modal.
import { signal } from './signal';

export const orderSheet = signal<string | null>(null);
export const sellerSheet = signal<string | null>(null);
export const legalSheet = signal<null | 'terms' | 'privacy' | 'credits'>(null);

export const openOrder = (slug: string) => orderSheet.set(slug);
export const openSeller = (id: string) => sellerSheet.set(id);
export const openLegal = (tab: 'terms' | 'privacy' | 'credits' = 'terms') => legalSheet.set(tab);
