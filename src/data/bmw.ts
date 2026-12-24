// The featured car: the one Ato has a 3D model of, a cold-start recording and an underside check.

import spinData from './gen/spin.json';
import pins3d from './gen/pins3d.json';
import enginePeaks from './gen/engine-peaks.json';
import { flickr, type Finding, type Lot, type Photo } from './types';

const FINDINGS: Finding[] = [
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

// Real photos of a similar E39 stand in for the capturer's photos.
const p = (id: string, w: number, h: number, label: string, group: Photo['group'], pins: Photo['pins']): Photo => ({ id, src: `/lot/photos/${id}`, w, h, label, group, pins });
const PHOTOS: Photo[] = [
  p('rear34', 735, 490, 'Rear left, whole car', 'outside', { k_rear: [70, 44], k_rearwheel: [40, 68], d_doorrear: [33, 47], d_doorfront: [17, 43] }),
  p('side', 784, 523, 'Driver side, doors open', 'damage', { d_doorrear: [28, 50], d_doorfront: [71, 52] }),
  p('front34', 774, 516, 'Front-left corner', 'damage', { d_fender: [22, 44], d_wheel: [19, 72], d_windshield: [62, 14], d_airbags: [73, 31] }),
  p('wheel', 784, 523, 'Front-left wheel, close', 'damage', { d_wheel: [45, 78], d_fender: [55, 40] }),
  p('roof', 660, 440, 'Roof cut and folded', 'damage', { d_roof: [61, 59], d_windshield: [54, 36] }),
  p('cabin', 797, 531, 'Cabin, airbags out', 'inside', { d_airbags: [39, 11] }),
];

const sb = (n: number, id: string) => flickr(`Totaled beamer ${n} (similar E39, stand-in)`, 'sblaufuss', 'sblaufuss', id, true);

export const BMW: Lot = {
  slug: 'bmw-m5-2003',
  number: '48-2207',
  year: 2003,
  make: 'BMW',
  model: 'M5',
  trim: 'E39 sedan · 4.9L V8 · 6-speed manual',
  body: 'Sedan',
  engine: '4.9L V8 (S62) · 394 hp',
  gearbox: '6-speed manual',
  drive: 'Rear-wheel drive',
  color: 'Carbon Black metallic',
  odometer: 112480,
  vin: 'WBSDE93483CF9•••••',
  city: 'Sacramento',
  state: 'CA',
  damage: 'Side',
  damage2: 'Roof',
  title: 'Salvage',
  runs: 'Runs and drives',
  keys: true,
  airbags: 'Deployed',
  retail: 27000,
  startBid: 6400,
  endsIn: 270,
  listed: 20,
  watching: 31,
  seedBids: 26,
  photos: PHOTOS,
  findings: FINDINGS,
  extra: [
    { title: 'Measure and pull on a frame bench', note: 'B-pillar base and left sill', action: 'Repair', parts: 0, hours: 4 },
    { title: 'Paint and materials', note: 'Left side, roof, pillars', action: 'Repair', parts: 2200, hours: 18 },
  ],
  summary: 'Hit on the driver side and front-left corner. The passenger side, rear and frame rails are straight, and the V8 runs.',
  codes: [
    { code: 'B0001', system: 'Airbags', meaning: 'Driver front airbag deployed', tone: 'bad' },
    { code: 'B0020', system: 'Airbags', meaning: 'Left side curtain airbag deployed', tone: 'bad' },
    { code: 'U0155', system: 'Body wiring', meaning: 'Lost contact with the instrument cluster. Likely the door harness, cut with the pillars.', tone: 'warn' },
  ],
  codesClean: ['engine', 'gearbox', 'ABS'],
  underside: [
    { id: 'rail-l', label: 'Left frame rail', status: 'Straight', tone: 'good' },
    { id: 'rail-r', label: 'Right frame rail', status: 'Straight', tone: 'good' },
    { id: 'sill-l', label: 'Left sill and floor', status: 'Pushed in at B-pillar', tone: 'bad' },
    { id: 'subframe', label: 'Front subframe', status: 'Straight, mounts intact', tone: 'good' },
    { id: 'oilpan', label: 'Oil pan and gearbox', status: 'Dry, no leaks', tone: 'good' },
    { id: 'exhaust', label: 'Exhaust', status: 'Intact', tone: 'good' },
    { id: 'tank', label: 'Fuel tank', status: 'No damage', tone: 'good' },
  ],
  history: [
    { when: '2003', what: 'Sold new in California', note: 'One of about 2,500 M5s sold in the US that year.' },
    { when: '2014', what: 'Second owner', note: 'Dealer service records through 2023.' },
    { when: 'Nov 2026', what: 'Driver-side collision', note: 'Rescue crew removed the roof. Only accident on record.' },
    { when: 'Dec 2026', what: 'Salvage title issued', note: 'No flood, fire or odometer problems reported.' },
  ],
  partsOut: [
    { part: 'S62 V8 engine', value: 7000 },
    { part: '6-speed gearbox', value: 2400 },
    { part: 'Rear differential', value: 800 },
    { part: 'Passenger-side doors and panels', value: 1500 },
    { part: 'Seats and interior', value: 1200 },
    { part: 'Wheels, lights and trim', value: 2000 },
  ],
  captured: 'Dec 18, 2026',
  capturePhotos: 48,
  has3d: true,
  engineAudio: { src: '/lot/engine-start.m4a', length: '0:12' },
  video: null,
  credits: [
    { what: '3D model', title: 'Wrecked 2003 BMW M5', author: 'Sircher on Sketchfab', url: 'https://sketchfab.com/3d-models/3d7710b71a0f4bf6b9fa49477411680a', license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' },
    sb(6, '4266254659'), sb(2, '4267001156'), sb(5, '4267001048'), sb(1, '4266254893'), sb(3, '4266254755'), sb(4, '4266254743'),
    { what: 'Engine sound (another BMW M engine)', title: 'Car, BMW M6, Start, Idle, Accelerate', author: 'Kinoton on Freesound', url: 'https://freesound.org/people/Kinoton/sounds/478597/', license: 'CC0', licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/' },
  ],
};

// ---------- what only the BMW has ----------
type PinPos = [number, number, number];
export const SPIN = spinData as unknown as { az: number; pins: Record<string, PinPos> }[];
export const spinSrc = (i: number) => `/lot/spin/${String(i).padStart(2, '0')}.webp`;
export const PINS_3D = pins3d as unknown as Record<string, [number, number, number]>;
export const ENGINE_PEAKS = enginePeaks as number[];
/** The 3D frame shown before the model loads, and on the BMW's card in the list. */
export const POSTER = SPIN.reduce((best, f, i) => (Math.abs(f.az - 140) < Math.abs(SPIN[best].az - 140) ? i : best), 0);
