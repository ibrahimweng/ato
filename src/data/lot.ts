// The demo listing: one real scanned car with made-up auction details.
// Everything a repair buyer needs to decide lives here, so every screen agrees.

import spinData from './gen/spin.json';
import pins3d from './gen/pins3d.json';
import enginePeaks from './gen/engine-peaks.json';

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
  /** Photo that shows it best. Without one, it is shown on the 3D model. */
  photo?: PhotoId;
};

export const LABOR_RATE = 68;

export const LOT = {
  number: '48-2207',
  year: 2003,
  make: 'BMW',
  model: 'M5',
  title: '2003 BMW M5',
  trim: 'E39 sedan · 4.9L V8 · 6-speed manual',
  yard: 'Sacramento, CA',
  odometer: 112480,
  vin: 'WBSDE93483CF9•••••',
  startingBid: 6400,
  captured: 'Dec 18, 2026',
  capturePhotos: 48,
  /** A walkaround video, when the capturer shot one. This car has none. */
  video: null as null | { src: string; poster: string },
  chips: [
    { label: 'Salvage title', tone: 'neutral' },
    { label: 'Starts and runs', tone: 'good' },
    { label: 'Keys', tone: 'good' },
    { label: '112,480 mi', tone: 'neutral' },
    { label: 'Driver-side impact', tone: 'bad' },
  ] as { label: string; tone: 'good' | 'bad' | 'neutral' }[],
};

export const FINDINGS: Finding[] = [
  { id: 'd_roof', no: 1, title: 'Roof cut away', part: 'Roof skin, A, B and C pillars', note: 'Rescue crew cut the roof off to reach the driver. Pillars are cut cleanly, so a donor roof section can be welded in.', severity: 'severe', action: 'Replace', parts: 2400, hours: 32, photo: 'roof' },
  { id: 'd_doorfront', no: 2, title: 'Driver front door crushed', part: 'Front door shell, left', note: 'Pushed in about 6 inches at the handle. Hinges held. Glass and regulator gone.', severity: 'severe', action: 'Replace', parts: 1150, hours: 6.5, photo: 'side' },
  { id: 'd_doorrear', no: 3, title: 'Driver rear door crushed', part: 'Rear door shell, left', note: 'Folded at the B-pillar. Check the pillar base and sill before you buy.', severity: 'severe', action: 'Replace', parts: 980, hours: 5, photo: 'side' },
  { id: 'd_wheel', no: 4, title: 'Front-left wheel pushed in', part: 'Control arms, tie rod, strut, wheel', note: 'Wheel is tucked under the fender. Expect a bent lower arm and tie rod. Subframe mount looks intact.', severity: 'severe', action: 'Replace', parts: 2160, hours: 6.3, photo: 'wheel' },
  { id: 'd_fender', no: 5, title: 'Front-left fender crumpled', part: 'Fender, left', note: 'Bolt-on panel. Headlight on this side still works.', severity: 'moderate', action: 'Replace', parts: 420, hours: 3, photo: 'front34' },
  { id: 'd_windshield', no: 6, title: 'Windshield shattered', part: 'Windshield', note: 'Laminated glass, cracked across. Frame is part of the roof repair.', severity: 'moderate', action: 'Replace', parts: 380, hours: 1.5, photo: 'roof' },
  { id: 'd_airbags', no: 7, title: 'Airbags deployed', part: 'Driver airbag, left curtain, belt pretensioner', note: 'Driver front and left curtain bags fired. Scanner codes B0001 and B0020 match. Dash and seats are untouched.', severity: 'severe', action: 'Replace', parts: 1900, hours: 3, photo: 'cabin' },
  { id: 'd_quarter', no: 8, title: 'Left rear quarter creased', part: 'Quarter panel, left', note: 'Shallow crease above the wheel arch. Pull and fill, no cutting.', severity: 'moderate', action: 'Repair', parts: 0, hours: 7 },
  { id: 'd_rearglass', no: 9, title: 'Rear glass broken', part: 'Rear window', note: 'Broken out during the rescue. Seal channel is fine.', severity: 'moderate', action: 'Replace', parts: 290, hours: 1.2 },
  { id: 'k_front', no: 10, title: 'Radiator support straight', part: 'Radiator support, hood latch, grille', note: 'The corner took the hit. The core support and latch measure straight.', severity: 'ok', action: 'Fine', parts: 0, hours: 0 },
  { id: 'k_pass', no: 11, title: 'Passenger side straight', part: 'Both right doors and panels', note: 'Doors open and close. Gaps are even.', severity: 'ok', action: 'Fine', parts: 0, hours: 0 },
  { id: 'k_rear', no: 12, title: 'Rear end clean', part: 'Trunk, bumper, taillights', note: 'Trunk opens. No rear impact.', severity: 'ok', action: 'Fine', parts: 0, hours: 0, photo: 'rear34' },
  { id: 'k_rearwheel', no: 13, title: 'Rear wheels fine', part: 'Both rear wheels and tires', note: '18-inch wheels, no curb rash. Tires hold air.', severity: 'ok', action: 'Fine', parts: 0, hours: 0, photo: 'rear34' },
];

export const findingById = (id: string) => FINDINGS.find((f) => f.id === id);

/** Work that is not tied to one pin. */
export const EXTRA_LINES = [
  { title: 'Measure and pull on a frame bench', note: 'B-pillar base and left sill', action: 'Repair' as Action, parts: 0, hours: 4 },
  { title: 'Paint and materials', note: 'Left side, roof, pillars', action: 'Repair' as Action, parts: 2200, hours: 18 },
];

export const ESTIMATE = [
  ...FINDINGS.filter((f) => f.severity !== 'ok').map((f) => ({ title: f.part, note: f.title, action: f.action, parts: f.parts, hours: f.hours })),
  ...EXTRA_LINES,
];
export const REPAIR_PARTS = ESTIMATE.reduce((s, l) => s + l.parts, 0);
export const REPAIR_HOURS = ESTIMATE.reduce((s, l) => s + l.hours, 0);
export const REPAIR_LABOR = Math.round(REPAIR_HOURS * LABOR_RATE);
export const REPAIR_TOTAL = REPAIR_PARTS + REPAIR_LABOR;

/** Fault codes read with a scanner at capture. */
export const CODES = [
  { code: 'B0001', system: 'Airbags', meaning: 'Driver front airbag deployed', tone: 'bad' as const },
  { code: 'B0020', system: 'Airbags', meaning: 'Left side curtain airbag deployed', tone: 'bad' as const },
  { code: 'U0155', system: 'Body wiring', meaning: 'Lost contact with the instrument cluster. Likely the door harness, cut with the pillars.', tone: 'warn' as const },
];
export const CODES_CLEAN = ['engine', 'gearbox', 'ABS'];

/** Checked from under the car, with the phone on a low stand. */
export const UNDERSIDE = [
  { id: 'rail-l', label: 'Left frame rail', status: 'Straight', tone: 'good' as const },
  { id: 'rail-r', label: 'Right frame rail', status: 'Straight', tone: 'good' as const },
  { id: 'sill-l', label: 'Left sill and floor', status: 'Pushed in at B-pillar', tone: 'bad' as const },
  { id: 'subframe', label: 'Front subframe', status: 'Straight, mounts intact', tone: 'good' as const },
  { id: 'oilpan', label: 'Oil pan and gearbox', status: 'Dry, no leaks', tone: 'good' as const },
  { id: 'exhaust', label: 'Exhaust', status: 'Intact', tone: 'good' as const },
  { id: 'tank', label: 'Fuel tank', status: 'No damage', tone: 'good' as const },
];

export const SPECS: [string, string][] = [
  ['Engine', '4.9L V8 (S62) · 394 hp'],
  ['Gearbox', '6-speed manual'],
  ['Drive', 'Rear-wheel drive'],
  ['Odometer', '112,480 mi (actual)'],
  ['Color', 'Carbon Black metallic'],
  ['VIN', LOT.vin],
  ['Title', 'Salvage (California)'],
  ['Keys', '1 key, works'],
];

export const HISTORY = [
  { when: '2003', what: 'Sold new in California', note: 'One of about 2,500 M5s sold in the US that year.' },
  { when: '2014', what: 'Second owner', note: 'Dealer service records through 2023.' },
  { when: 'Nov 2026', what: 'Driver-side collision', note: 'Rescue crew removed the roof. Only accident on record.' },
  { when: 'Dec 2026', what: 'Salvage title issued', note: 'No flood, fire or odometer problems reported.' },
];

export const PARTS_OUT = [
  { part: 'S62 V8 engine', value: 7000 },
  { part: '6-speed gearbox', value: 2400 },
  { part: 'Rear differential', value: 800 },
  { part: 'Passenger-side doors and panels', value: 1500 },
  { part: 'Seats and interior', value: 1200 },
  { part: 'Wheels, lights and trim', value: 2000 },
];
export const PARTS_VALUE = PARTS_OUT.reduce((s, p) => s + p.value, 0);

// ---------- media ----------
// Real photos of a similar E39 stand in for the capturer's photos. Pins are [x%, y%] on each photo.
export type PhotoId = 'rear34' | 'side' | 'front34' | 'wheel' | 'cabin' | 'roof';
type PinPos = [number, number, number];

export const PHOTOS: { id: PhotoId; label: string; pins: Record<string, [number, number]> }[] = [
  { id: 'rear34', label: 'Rear left, whole car', pins: { k_rear: [70, 44], k_rearwheel: [40, 68], d_doorrear: [33, 47], d_doorfront: [17, 43] } },
  { id: 'side', label: 'Driver side, doors open', pins: { d_doorrear: [28, 50], d_doorfront: [71, 52] } },
  { id: 'front34', label: 'Front-left corner', pins: { d_fender: [22, 44], d_wheel: [19, 72], d_windshield: [62, 14], d_airbags: [73, 31] } },
  { id: 'wheel', label: 'Front-left wheel, close', pins: { d_wheel: [45, 78], d_fender: [55, 40] } },
  { id: 'cabin', label: 'Cabin, airbags out', pins: { d_airbags: [39, 11] } },
  { id: 'roof', label: 'Roof cut and folded', pins: { d_roof: [61, 59], d_windshield: [54, 36] } },
];
export const photoSrc = (id: PhotoId, thumb = false) => `/lot/photos/${id}${thumb ? '-thumb' : ''}.webp`;
export const photoById = (id: PhotoId) => PHOTOS.find((p) => p.id === id)!;

export const SPIN = spinData as unknown as { az: number; pins: Record<string, PinPos> }[];
export const spinSrc = (i: number) => `/lot/spin/${String(i).padStart(2, '0')}.webp`;
export const PINS_3D = pins3d as unknown as Record<string, [number, number, number]>;
export const ENGINE_PEAKS = enginePeaks as number[];

// ---------- people ----------
export const RIVALS = [
  { id: 'fox', name: 'Bidder 4821', city: 'Fresno, CA' },
  { id: 'owl', name: 'Bidder 1190', city: 'Reno, NV' },
  { id: 'frog', name: 'Bidder 3307', city: 'Portland, OR' },
  { id: 'bear', name: 'Bidder 5512', city: 'Boise, ID' },
];
export const rival = (id: string) => RIVALS.find((r) => r.id === id) ?? RIVALS[0];

export const WALLET = 4000;

/** Past wallet activity, shown under the live entries. */
export const WALLET_HISTORY = [
  { id: 'h1', label: 'Hold returned', sub: 'Lot 47-9915 · outbid', amount: 520, ago: '2d' },
  { id: 'h2', label: 'Added from bank', sub: 'Checking ••42', amount: 2000, ago: '5d' },
  { id: 'h3', label: 'Won and paid', sub: 'Lot 46-1180 · 2006 Lexus IS 250', amount: -3180, ago: '3w' },
];
