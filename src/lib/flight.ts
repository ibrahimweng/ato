// The photo you tap on a car card flies into place on the car page.
// The card leaves its position here; the gallery picks it up when it opens.

export type Flight = { slug: string; src: string; rect: { left: number; top: number; width: number; height: number } };

let pending: Flight | null = null;

export const launch = (f: Flight) => { pending = { ...f, rect: { ...f.rect } }; };

export function land(slug: string): Flight | null {
  const f = pending;
  pending = null;
  return f && f.slug === slug ? f : null;
}

/** True while a card's photo is on its way to this car's page. */
export const incoming = (slug: string) => pending?.slug === slug;
