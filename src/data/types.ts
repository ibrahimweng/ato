// The shape of a listing. Every car on Ato is described the same way, so the list,
// the car page, the bid panel and the wallet all agree.

export type Severity = 'severe' | 'moderate' | 'ok';
export type Action = 'Replace' | 'Repair' | 'Check' | 'Fine';

export type Finding = {
  id: string;
  no: number;
  title: string;
  part: string;
  note: string;
  severity: Severity;
  action: Action;
  parts: number;
  hours: number;
  /** Photo that shows it best. Without one, it is shown on the 3D model if there is one. */
  photo?: string;
};

export type PhotoGroup = 'outside' | 'damage' | 'inside' | 'underside';

export type Photo = {
  id: string;
  /** Path without the size suffix: `${src}.webp`, `${src}-m.webp` (640 px), `${src}-s.webp` (240 px). */
  src: string;
  w: number;
  h: number;
  label: string;
  group: PhotoGroup;
  /** Damage pins on this photo, as [x%, y%] of the whole photo. */
  pins?: Record<string, [number, number]>;
};

export type Damage = 'Front end' | 'Side' | 'Rear end' | 'Rollover' | 'Roof' | 'Paint' | 'All over';
export type TitleKind = 'Salvage' | 'Clean' | 'Rebuildable';
export type Runs = 'Runs and drives' | 'Starts' | 'Won’t start';

export type Line = { title: string; note: string; action: Action; parts: number; hours: number };
export type Code = { code: string; system: string; meaning: string; tone: 'bad' | 'warn' };
export type UnderItem = { id: string; label: string; status: string; tone: 'good' | 'bad' };
export type Credit = { what: string; title: string; author: string; url: string; license: string; licenseUrl: string };

export type Lot = {
  slug: string;
  number: string;
  year: number;
  make: string;
  model: string;
  /** One short line under the name: body, engine, gearbox. */
  trim: string;
  body: string;
  engine: string;
  gearbox: string;
  drive: string;
  color: string;
  odometer: number;
  vin: string;
  city: string;
  state: string;
  damage: Damage;
  damage2?: Damage;
  title: TitleKind;
  runs: Runs;
  keys: boolean;
  airbags: 'Intact' | 'Deployed' | 'None fitted';
  /** What it sells for once fixed, roughly. */
  retail: number;
  /** The price when the page opens. */
  startBid: number;
  /** Seconds from the page opening until bidding closes. */
  endsIn: number;
  /** Hours since it was listed. */
  listed: number;
  watching: number;
  seedBids: number;
  photos: Photo[];
  findings: Finding[];
  extra: Line[];
  /** One or two plain sentences on what happened and what's fine. */
  summary: string;
  codes: Code[];
  codesClean: string[];
  /** Said instead of the codes when none could be read. */
  codesNote?: string;
  underside?: UnderItem[];
  history: { when: string; what: string; note: string }[];
  partsOut?: { part: string; value: number }[];
  captured: string;
  capturePhotos: number;
  /** Only the cars Ato has a 3D model of. */
  has3d?: boolean;
  engineAudio?: { src: string; length: string };
  video?: { src: string; poster: string } | null;
  credits: Credit[];
};

export const LABOR_RATE = 68;

export const lotName = (l: Lot) => `${l.year} ${l.make} ${l.model}`;

export const photoUrl = (p: Photo, size: 'l' | 'm' | 's' = 'l') => `${p.src}${size === 'l' ? '' : `-${size}`}.webp`;

/** The repair estimate: one line per damaged part, plus work that isn't tied to one part. */
export function estimate(l: Lot) {
  const lines: Line[] = [
    ...l.findings.filter((f) => f.severity !== 'ok').map((f) => ({ title: f.part, note: f.title, action: f.action, parts: f.parts, hours: f.hours })),
    ...l.extra,
  ];
  const parts = lines.reduce((s, x) => s + x.parts, 0);
  const hours = lines.reduce((s, x) => s + x.hours, 0);
  const labor = Math.round(hours * LABOR_RATE);
  return { lines, parts, hours, labor, total: parts + labor };
}

export function specs(l: Lot): [string, string][] {
  return [
    ['Engine', l.engine],
    ['Gearbox', l.gearbox],
    ['Drive', l.drive],
    ['Odometer', `${l.odometer.toLocaleString('en-US')} mi (actual)`],
    ['Color', l.color],
    ['VIN', l.vin],
    ['Title', `${l.title} (${l.state})`],
    ['Keys', l.keys ? 'Yes, works' : 'No key'],
  ];
}

const CC_BY = 'https://creativecommons.org/licenses/by/2.0/';
const CC_BY_SA = 'https://creativecommons.org/licenses/by-sa/2.0/';
/** A Flickr photo credit. */
export const flickr = (title: string, author: string, user: string, id: string, sa: boolean): Credit => ({
  what: 'Photo',
  title,
  author,
  url: `https://www.flickr.com/photos/${user}/${id}/`,
  license: sa ? 'CC BY-SA 2.0' : 'CC BY 2.0',
  licenseUrl: sa ? CC_BY_SA : CC_BY,
});
