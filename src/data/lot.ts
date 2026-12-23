// Everything about the one car in this prototype. The photos are real
// (see CREDITS.md); the listing details are made up for the demo.

export type PinTone = 'damage' | 'ok';

export type Pin = {
  id: string;
  /** Position on the photo, in percent of its width and height. */
  x: number;
  y: number;
  tone: PinTone;
  title: string;
  note: string;
};

export type Media =
  | { kind: 'photo'; id: string; src: string; small: string; thumb: string; alt: string; label: string; pins: Pin[] }
  | { kind: 'video'; id: string; src: string; poster: string; thumb: string; alt: string; label: string; length: string };

const car = (name: string) => `/car/${name}`;

export const MEDIA: Media[] = [
  {
    kind: 'photo',
    id: 'front',
    src: car('front.jpg'),
    small: car('front-640.jpg'),
    thumb: car('front-thumb.jpg'),
    alt: 'Front three-quarter view of the white Shelby GT on a car carrier, with its front bumper, grille and headlights missing',
    label: 'Front',
    pins: [
      { id: 'd1', x: 39, y: 57, tone: 'damage', title: 'Bumper, grille and headlights gone', note: 'Removed after the crash. The A/C condenser and radiator are exposed but look intact.' },
      { id: 'd2', x: 29, y: 44, tone: 'damage', title: 'Hood buckled at the front edge', note: 'The leading edge is creased on the passenger side. Plan on a new hood.' },
      { id: 'd3', x: 55, y: 53, tone: 'damage', title: 'Headlight mounts bent', note: 'Driver-side mounting brackets are bent. Check the radiator support before buying.' },
      { id: 'k1', x: 70, y: 60, tone: 'ok', title: 'Wheel and tire fine', note: 'Original 18-inch wheel, no curb rash, tire holds air.' },
      { id: 'k2', x: 58, y: 33.5, tone: 'ok', title: 'Windshield intact', note: 'No cracks or chips.' },
    ],
  },
  {
    kind: 'photo',
    id: 'side',
    src: car('side.jpg'),
    small: car('side-640.jpg'),
    thumb: car('side-thumb.jpg'),
    alt: 'Driver side of the Shelby GT, doors and side stripe straight, front bumper missing',
    label: 'Side',
    pins: [
      { id: 'd1b', x: 6, y: 61, tone: 'damage', title: 'Front fascia missing', note: 'The same front-end damage, seen from the side.' },
      { id: 'k3', x: 20, y: 64, tone: 'ok', title: 'Front wheel fine', note: 'No visible bend or scrape.' },
      { id: 'k4', x: 52, y: 56, tone: 'ok', title: 'Doors and panels straight', note: 'Gaps are even and the Shelby side stripe is clean.' },
    ],
  },
  {
    kind: 'photo',
    id: 'rear',
    src: car('rear.jpg'),
    small: car('rear-640.jpg'),
    thumb: car('rear-thumb.jpg'),
    alt: 'Rear of the Shelby GT with stripes, GT badge, tail lights and exhaust all undamaged',
    label: 'Rear',
    pins: [
      { id: 'k5', x: 63, y: 47, tone: 'ok', title: 'Tail lights fine', note: 'Both lenses intact, no moisture inside.' },
      { id: 'k6', x: 64, y: 72, tone: 'ok', title: 'Rear bumper and exhaust fine', note: 'No dents. Original exhaust tips.' },
    ],
  },
  {
    kind: 'photo',
    id: 'closeup',
    src: car('closeup.jpg'),
    small: car('closeup-640.jpg'),
    thumb: car('closeup-thumb.jpg'),
    alt: 'Close-up of the front end: exposed condenser and radiator, bent headlight brackets',
    label: 'Close-up',
    pins: [
      { id: 'd4', x: 38, y: 40, tone: 'damage', title: 'Condenser exposed', note: 'Fins look straight. Pressure-test it before reusing.' },
      { id: 'd5', x: 73, y: 36, tone: 'damage', title: 'Bracket bent', note: 'Driver-side headlight bracket is folded back.' },
    ],
  },
  {
    kind: 'video',
    id: 'walk',
    src: car('walkaround.mp4'),
    poster: car('walkaround-poster.jpg'),
    thumb: car('walkaround-poster.jpg'),
    alt: 'Walkaround video of the Shelby GT',
    label: 'Walkaround',
    length: '0:14',
  },
];

export const LOT = {
  number: '48-2207',
  year: 2007,
  make: 'Ford',
  model: 'Mustang Shelby GT',
  title: '2007 Ford Mustang Shelby GT',
  yard: 'Sacramento, CA',
  odometer: 41280,
  startingBid: 6400,
  retailValue: 24800,
  repairEstimate: 7900,
  chips: [
    { label: 'Salvage title', tone: 'warn' as const },
    { label: 'Front-end damage', tone: 'warn' as const },
    { label: 'Engine starts', tone: 'ok' as const },
    { label: 'Keys included', tone: 'ok' as const },
  ],
  specs: [
    ['Engine', '4.6L V8 · 319 hp'],
    ['Gearbox', '5-speed manual'],
    ['Drive', 'Rear-wheel drive'],
    ['Odometer', '41,280 mi (actual)'],
    ['Color', 'Performance White, silver stripes'],
    ['VIN', '1ZVHT82H•••••4821'],
    ['Title', 'Salvage (California)'],
    ['Airbags', 'Not deployed'],
  ] as [string, string][],
  condition: [
    { label: 'Engine starts and idles', ok: true, note: 'Checked when the car arrived at the yard.' },
    { label: 'Rolls and steers', ok: true, note: 'Moves freely on all four wheels.' },
    { label: 'Safe to drive home', ok: false, note: 'No headlights or bumper. Tow it or ship it.' },
    { label: 'Airbags', ok: true, note: 'Not deployed. No warning light.' },
  ],
  history: [
    { when: '2007', what: 'Sold new in California', note: 'One of about 6,000 Shelby GTs built.' },
    { when: '2015', what: 'Second owner', note: 'Serviced at a Ford dealer, records available.' },
    { when: 'Nov 2026', what: 'Front-end collision', note: 'Insurer declared it a total loss. Only accident on record.' },
    { when: 'Dec 2026', what: 'Salvage title issued', note: 'No flood, fire or odometer problems reported.' },
  ],
};

export const RIVALS = [
  { id: 'fox', name: 'Fox 4821', emoji: '🦊', color: '#FFB36B', city: 'Fresno, CA' },
  { id: 'owl', name: 'Owl 1190', emoji: '🦉', color: '#B9A6FF', city: 'Reno, NV' },
  { id: 'frog', name: 'Frog 3307', emoji: '🐸', color: '#9BE7B0', city: 'Portland, OR' },
  { id: 'bear', name: 'Bear 5512', emoji: '🐻', color: '#F2C79B', city: 'Boise, ID' },
] as const;

export type RivalId = (typeof RIVALS)[number]['id'];
export const rival = (id: string) => RIVALS.find((r) => r.id === id) ?? RIVALS[0];

export const WALLET = 4000;
