// Every car on Ato. The BMW is the featured one; the rest use real free-licence
// photos of real wrecks with made-up auction details (see CREDITS.md).

import { BMW } from './bmw';
import { flickr, type Credit, type Finding, type Lot, type Photo } from './types';

const ph = (slug: string, i: number, w: number, h: number, label: string, group: Photo['group'], pins?: Photo['pins']): Photo => ({
  id: `${slug}-${i}`, src: `/lots/${slug}/${i}`, w, h, label, group, pins,
});

let n = 0;
const f = (id: string, title: string, part: string, note: string, severity: Finding['severity'], action: Finding['action'], parts: number, hours: number, photo?: string): Finding =>
  ({ id, no: ++n, title, part, note, severity, action, parts, hours, photo });
const reset = () => { n = 0; };

const many = (titles: string[], author: string, user: string, ids: string[], sa: boolean): Credit[] =>
  ids.map((id, i) => flickr(titles[i] ?? titles[0], author, user, id, sa));

// ---------- 2002 Subaru WRX ----------
reset();
const WRX: Lot = {
  slug: 'subaru-wrx-2002', number: '48-3316', year: 2002, make: 'Subaru', model: 'Impreza WRX',
  trim: 'Sedan · 2.0L turbo flat-4 · 5-speed manual', body: 'Sedan', engine: '2.0L turbo flat-4 (EJ205) · 227 hp',
  gearbox: '5-speed manual', drive: 'All-wheel drive', color: 'Platinum Silver', odometer: 68210, vin: 'JF1GD29682G•••••',
  city: 'Columbus', state: 'OH', damage: 'Rollover', damage2: 'Roof', title: 'Salvage', runs: 'Starts', keys: true, airbags: 'Intact',
  retail: 9500, startBid: 1450, endsIn: 690, listed: 30, watching: 22, seedBids: 10,
  photos: [
    ph('wrx', 1, 1024, 768, 'Front left, whole car', 'outside', { r_roof: [46, 28], r_glass: [40, 40], r_hood: [27, 46], r_front: [33, 65] }),
    ph('wrx', 2, 1024, 768, 'Rear left corner', 'damage', { r_quarter: [43, 55], r_glass: [33, 38] }),
    ph('wrx', 3, 1024, 768, 'Rear, roof pushed down', 'outside', { r_roof: [45, 16], k_rear: [50, 62] }),
    ph('wrx', 4, 1024, 768, 'Right side, whole car', 'outside', { k_right: [42, 45] }),
    ph('wrx', 5, 1024, 768, 'Front right, close', 'damage', { r_fender: [66, 60] }),
    ph('wrx', 6, 1024, 768, 'Left rear quarter, close', 'damage', { r_quarter: [52, 48] }),
  ],
  findings: [
    f('r_roof', 'Roof crushed', 'Roof skin, A and B pillars', 'Rolled onto its roof. Pillars bent but not torn. Needs a roof section.', 'severe', 'Replace', 1600, 26, 'wrx-1'),
    f('r_quarter', 'Left rear quarter pushed in', 'Quarter panel, left', 'Deep fold behind the rear door. Pull on a bench, then fill.', 'severe', 'Repair', 0, 12, 'wrx-2'),
    f('r_glass', 'Windshield and rear glass broken', 'Windshield, rear window', 'Both laminated sheets cracked. Seals are fine.', 'moderate', 'Replace', 520, 3, 'wrx-1'),
    f('r_hood', 'Hood buckled', 'Hood with scoop', 'Bent at the front edge. Bolt-on part.', 'moderate', 'Replace', 380, 2, 'wrx-1'),
    f('r_front', 'Bumper and left headlight', 'Front bumper cover, left headlight', 'Cover split at the corner. Headlight lens cracked.', 'moderate', 'Replace', 640, 3.5, 'wrx-1'),
    f('r_fender', 'Right fender and headlight', 'Fender, right; headlight, right', 'Folded at the headlight. Bolt-on.', 'moderate', 'Replace', 460, 3, 'wrx-5'),
    f('k_rear', 'Rear end straight', 'Trunk, bumper, taillights', 'Trunk opens and shuts. Lights work.', 'ok', 'Fine', 0, 0, 'wrx-3'),
    f('k_right', 'Right doors fine', 'Both right doors', 'Open and close. Glass intact.', 'ok', 'Fine', 0, 0, 'wrx-4'),
  ],
  extra: [{ title: 'Paint and materials', note: 'Roof, left rear, front corners', action: 'Repair', parts: 1400, hours: 14 }],
  summary: 'Rolled once at low speed. Roof and corners took it; the turbo motor starts and the AWD drivetrain is intact.',
  codes: [], codesClean: ['engine', 'gearbox', 'ABS'],
  history: [
    { when: '2002', what: 'Sold new in Ohio', note: 'Two owners.' },
    { when: 'Nov 2026', what: 'Rollover', note: 'Single-car, low speed. Only accident on record.' },
  ],
  captured: 'Dec 16, 2026', capturePhotos: 40,
  credits: many(['2003 Rollover 01', '2003 Rollover 04', '2003 Rollover 06', '2003 Rollover 03', '2003 Rollover 13', '2003 Rollover 26'], 'msprague', 'msprague',
    ['21540833', '21541304', '21541555', '21541147', '21542275', '21543394'], true),
};

// ---------- 2003 Lexus IS 300 ----------
reset();
const IS300: Lot = {
  slug: 'lexus-is300-2003', number: '48-1874', year: 2003, make: 'Lexus', model: 'IS 300',
  trim: 'Sedan · 3.0L inline-6 · 5-speed automatic', body: 'Sedan', engine: '3.0L inline-6 (2JZ-GE) · 215 hp',
  gearbox: '5-speed automatic', drive: 'Rear-wheel drive', color: 'Solar Yellow', odometer: 141300, vin: 'JTHBD192730•••••',
  city: 'Charlotte', state: 'NC', damage: 'Side', title: 'Salvage', runs: 'Runs and drives', keys: true, airbags: 'Deployed',
  retail: 8800, startBid: 1250, endsIn: 16000, listed: 26, watching: 17, seedBids: 4,
  photos: [
    ph('is300', 1, 1024, 680, 'Driver side, whole car', 'outside', { l_rear: [55, 57], l_front: [44, 50], l_quarter: [70, 52] }),
    ph('is300', 3, 1024, 680, 'Driver side doors, close', 'damage', { l_pillar: [24, 62], l_rear: [56, 60], l_rocker: [42, 86] }),
    ph('is300', 2, 1024, 680, 'Passenger side', 'outside', { k_right: [45, 50] }),
    ph('is300', 5, 820, 1024, 'Rear', 'outside', { k_rear: [55, 62] }),
    ph('is300', 4, 1024, 680, 'Cabin', 'inside', { k_cabin: [56, 50] }),
  ],
  findings: [
    f('l_rear', 'Driver rear door crushed', 'Rear door shell, left', 'Pushed in about 5 inches. Hinges held.', 'severe', 'Replace', 890, 5, 'is300-1'),
    f('l_pillar', 'B-pillar pushed in', 'B-pillar, left', 'Bent at the base. Pull and section on a bench.', 'severe', 'Repair', 0, 14, 'is300-3'),
    f('l_front', 'Front door edge bent', 'Front door, left', 'Rear edge folded where it meets the pillar. Repairable.', 'moderate', 'Repair', 0, 4, 'is300-1'),
    f('l_rocker', 'Rocker panel creased', 'Rocker, left', 'Crease under both doors. Pull and fill.', 'moderate', 'Repair', 0, 6, 'is300-3'),
    f('l_quarter', 'Left rear quarter dented', 'Quarter panel, left', 'Shallow dent ahead of the wheel arch.', 'moderate', 'Repair', 0, 5, 'is300-1'),
    f('l_bag', 'Left curtain airbag deployed', 'Curtain airbag, left', 'Fired with the impact. Code B0020 matches.', 'severe', 'Replace', 1100, 2.5),
    f('k_right', 'Passenger side straight', 'Both right doors and panels', 'Even gaps. Doors open and close.', 'ok', 'Fine', 0, 0, 'is300-2'),
    f('k_rear', 'Rear end clean', 'Trunk, bumper, lights', 'No rear impact.', 'ok', 'Fine', 0, 0, 'is300-5'),
    f('k_cabin', 'Cabin clean', 'Dash, seats, shifter', 'Dash, seats and console untouched.', 'ok', 'Fine', 0, 0, 'is300-4'),
  ],
  extra: [{ title: 'Paint and materials', note: 'Left side', action: 'Repair', parts: 900, hours: 10 }],
  summary: 'T-boned on the driver side at the B-pillar. The 2JZ runs and drives, and the front, rear and passenger side are straight.',
  codes: [{ code: 'B0020', system: 'Airbags', meaning: 'Left side curtain airbag deployed', tone: 'bad' }],
  codesClean: ['engine', 'gearbox', 'ABS'],
  history: [
    { when: '2003', what: 'Sold new in North Carolina', note: 'Three owners. Timing belt done at 98k.' },
    { when: 'Oct 2026', what: 'Side impact', note: 'Hit at an intersection. Only accident on record.' },
  ],
  partsOut: [
    { part: '2JZ-GE engine', value: 1600 },
    { part: '5-speed automatic', value: 700 },
    { part: 'Passenger doors and panels', value: 600 },
    { part: 'Wheels and lights', value: 700 },
  ],
  captured: 'Dec 15, 2026', capturePhotos: 38,
  credits: many(['DSC_0245', 'DSC_0262', 'DSC_0246', 'DSC_0283', 'DSC_0247'], 'LJWhitmire', 'twopoos',
    ['5386963692', '5386359653', '5386358767', '5386965980', '5386963908'], true),
};

// ---------- 1991 Chevrolet Camaro RS convertible ----------
reset();
const CAMARO: Lot = {
  slug: 'chevrolet-camaro-1991', number: '48-0952', year: 1991, make: 'Chevrolet', model: 'Camaro RS',
  trim: 'Convertible · 5.0L V8 · 4-speed automatic', body: 'Convertible', engine: '5.0L V8 (305) · 170 hp',
  gearbox: '4-speed automatic', drive: 'Rear-wheel drive', color: 'Bright Red', odometer: 96400, vin: '1G1FP33E2ML•••••',
  city: 'Atlanta', state: 'GA', damage: 'Paint', damage2: 'Front end', title: 'Clean', runs: 'Runs and drives', keys: true, airbags: 'None fitted',
  retail: 11500, startBid: 2100, endsIn: 5400, listed: 14, watching: 26, seedBids: 14,
  photos: [
    ph('camaro', 1, 1023, 687, 'Front left, whole car', 'outside', { c_fascia: [62, 72], c_lamp: [50, 58], c_side: [26, 56] }),
    ph('camaro', 2, 1023, 687, 'Front, hood paint', 'damage', { c_hood: [45, 40], c_fascia: [55, 74] }),
    ph('camaro', 3, 1023, 687, 'Rear left, top up', 'outside', { k_top: [55, 22] }),
    ph('camaro', 4, 1023, 687, 'Rear right', 'outside', { k_rear: [35, 58] }),
  ],
  findings: [
    f('c_hood', 'Hood paint lifting', 'Hood, clear coat', 'Clear coat peeled and the base coat is going. No dents under it.', 'moderate', 'Repair', 0, 6, 'camaro-2'),
    f('c_fascia', 'Front fascia cracked', 'Front bumper cover', 'Cracked under the left driving light. Cheap reproduction part.', 'moderate', 'Replace', 420, 2.5, 'camaro-1'),
    f('c_lamp', 'Left headlight door sticks', 'Headlight bezel, left', 'Lens scuffed and the bezel binds. Adjust or replace.', 'moderate', 'Repair', 60, 1.5, 'camaro-1'),
    f('c_side', 'Faded paint on fenders and doors', 'Left fender and door', 'Sun damage on the top surfaces. Sand and refinish.', 'moderate', 'Repair', 0, 10, 'camaro-1'),
    f('k_top', 'Soft top intact', 'Top, rear window, frame', 'No tears. Rear window clear. Frame goes up and down.', 'ok', 'Fine', 0, 0, 'camaro-3'),
    f('k_rear', 'Rear end straight', 'Deck lid, bumper, lights', 'No impact. All lights work.', 'ok', 'Fine', 0, 0, 'camaro-4'),
  ],
  extra: [{ title: 'Full respray', note: 'Same red, single stage', action: 'Repair', parts: 1600, hours: 14 }],
  summary: 'Sun and weather killed the paint; the body underneath is straight and the V8 runs well. A paint job away from a clean RS.',
  codes: [], codesClean: [], codesNote: 'Built before scanner ports (OBD-I). The check engine light is off.',
  history: [
    { when: '1991', what: 'Sold new in Georgia', note: 'Garage-kept until 2015.' },
    { when: '2015 to 2026', what: 'Parked outside', note: 'Paint failed. No accidents on record.' },
  ],
  captured: 'Dec 18, 2026', capturePhotos: 36,
  credits: many(['I-WRECK Camaro Convertible #1', 'I-WRECK Camaro Convertible #2', 'I-WRECK Camaro Convertible #6', 'I-WRECK Camaro Convertible #4'], 'artistmac', 'artistmac',
    ['15003180502', '14816949088', '14817027557', '14980560686'], true),
};

// ---------- 1989 Chevrolet Corvette ----------
reset();
const VETTE: Lot = {
  slug: 'chevrolet-corvette-1989', number: '47-8821', year: 1989, make: 'Chevrolet', model: 'Corvette',
  trim: 'C4 coupe · 5.7L V8 · 4-speed automatic', body: 'Coupe', engine: '5.7L V8 (L98) · 240 hp',
  gearbox: '4-speed automatic', drive: 'Rear-wheel drive', color: 'Black', odometer: 88900, vin: '1G1YY2186K5•••••',
  city: 'Houston', state: 'TX', damage: 'Front end', title: 'Salvage', runs: 'Starts', keys: true, airbags: 'None fitted',
  retail: 13500, startBid: 1900, endsIn: 60000, listed: 8, watching: 19, seedBids: 3,
  photos: [
    ph('vette', 1, 1024, 768, 'Front left, close', 'damage', { v_fascia: [72, 58], v_hood: [52, 30], v_lamps: [42, 40], v_fender: [28, 48], v_rad: [60, 52] }),
    ph('vette', 2, 1024, 768, 'Driver side, whole car', 'outside', { k_side: [45, 40], k_rear: [12, 42] }),
  ],
  findings: [
    f('v_fascia', 'Front fascia torn off', 'Front bumper cover and impact bar', 'Cover split and the impact bar is bent back.', 'severe', 'Replace', 1350, 6, 'vette-1'),
    f('v_hood', 'Clamshell hood crushed', 'Hood', 'Folded in two. Fiberglass, so replace, don’t repair.', 'severe', 'Replace', 1650, 4, 'vette-1'),
    f('v_rad', 'Radiator and condenser', 'Radiator, AC condenser', 'Pushed into the fan. Coolant lost.', 'severe', 'Replace', 610, 3, 'vette-1'),
    f('v_lamps', 'Pop-up headlights', 'Headlight buckets, both', 'Left bucket cracked. Right one lifts but sits crooked.', 'moderate', 'Replace', 520, 3, 'vette-1'),
    f('v_fender', 'Left fender split', 'Front fender, left', 'Cracked at the wheel arch.', 'moderate', 'Replace', 480, 3, 'vette-1'),
    f('k_side', 'Doors and sides fine', 'Both doors, rockers', 'No damage behind the front wheels.', 'ok', 'Fine', 0, 0, 'vette-2'),
    f('k_rear', 'Rear end clean', 'Rear fascia, glass hatch', 'Hatch glass intact.', 'ok', 'Fine', 0, 0, 'vette-2'),
  ],
  extra: [{ title: 'Paint and materials', note: 'Front clip', action: 'Repair', parts: 900, hours: 9 }],
  summary: 'Nose-first hit. Everything ahead of the front wheels is replaceable bolt-on fiberglass; the frame horns measure straight.',
  codes: [], codesClean: [], codesNote: 'Built before scanner ports (OBD-I). It starts and idles; it wasn’t driven because the radiator is out.',
  history: [
    { when: '1989', what: 'Sold new in Texas', note: 'Two owners.' },
    { when: 'Dec 2026', what: 'Front-end collision', note: 'Only accident on record.' },
  ],
  partsOut: [
    { part: 'L98 V8 engine', value: 2200 },
    { part: '4-speed automatic', value: 600 },
    { part: 'Doors, glass, targa top', value: 1400 },
    { part: 'Wheels and interior', value: 1100 },
  ],
  captured: 'Dec 19, 2026', capturePhotos: 34,
  credits: many(['1989 Corvette C4 Coupe - Wrecked. Dec 21, 2008.'], 'TexasDarkHorse', 'utahdarkhorse', ['3312531292', '3311702483'], false),
};

// ---------- 2008 Ford Shelby GT500 ----------
reset();
const GT500: Lot = {
  slug: 'ford-shelby-gt500-2008', number: '48-4410', year: 2008, make: 'Ford', model: 'Shelby GT500',
  trim: 'Coupe · 5.4L supercharged V8 · 6-speed manual', body: 'Coupe', engine: '5.4L supercharged V8 · 500 hp',
  gearbox: '6-speed manual', drive: 'Rear-wheel drive', color: 'Performance White', odometer: 23600, vin: '1ZVHT88S285•••••',
  city: 'Phoenix', state: 'AZ', damage: 'Front end', title: 'Salvage', runs: 'Starts', keys: true, airbags: 'Intact',
  retail: 38000, startBid: 9800, endsIn: 9800, listed: 22, watching: 48, seedBids: 18,
  photos: [
    ph('gt500', 1, 1024, 768, 'Front, on the carrier', 'damage', { g_cover: [30, 56], g_support: [40, 50], g_lamps: [24, 47], g_hood: [42, 38], g_fender: [60, 50], g_cooler: [50, 58] }),
    ph('gt500', 2, 1024, 768, 'Right side, on the carrier', 'outside', { k_side: [64, 62] }),
    ph('gt500', 3, 1024, 768, 'Rear, on the carrier', 'outside', { k_rear: [62, 56] }),
  ],
  findings: [
    f('g_cover', 'Bumper cover and grille gone', 'Front bumper cover, grille, cobra badge', 'Torn off at the crash. Parts are easy to find.', 'severe', 'Replace', 1250, 3, 'gt500-1'),
    f('g_support', 'Radiator support bent', 'Radiator support', 'Pushed back at the center. The frame rails look straight.', 'severe', 'Replace', 420, 6, 'gt500-1'),
    f('g_cooler', 'Intercooler and condenser', 'Heat exchanger, AC condenser', 'Both bent. The supercharger is untouched.', 'moderate', 'Replace', 640, 2.5, 'gt500-1'),
    f('g_lamps', 'Headlights', 'Headlights, both', 'Left lens shattered, right mount broken.', 'moderate', 'Replace', 780, 1.5, 'gt500-1'),
    f('g_hood', 'Hood buckled', 'Hood with vents', 'Bent at the front edge.', 'moderate', 'Replace', 690, 2, 'gt500-1'),
    f('g_fender', 'Right fender creased', 'Front fender, right', 'Creased ahead of the wheel.', 'moderate', 'Replace', 380, 2.5, 'gt500-1'),
    f('k_side', 'Sides straight', 'Doors, quarters, rockers', 'Stripes and paint are clean behind the front wheels.', 'ok', 'Fine', 0, 0, 'gt500-2'),
    f('k_rear', 'Rear end clean', 'Deck lid, bumper, exhaust', 'No damage.', 'ok', 'Fine', 0, 0, 'gt500-3'),
  ],
  extra: [{ title: 'Paint and stripes', note: 'Front clip, restripe', action: 'Repair', parts: 1300, hours: 10 }],
  summary: 'Low-mileage GT500 with a front-end hit. The damage stops at the radiator support; engine, supercharger and gearbox are untouched.',
  codes: [{ code: 'P0117', system: 'Engine', meaning: 'Coolant temperature sensor signal low. The plug tore off with the radiator.', tone: 'warn' }],
  codesClean: ['gearbox', 'ABS', 'airbags'],
  history: [
    { when: '2008', what: 'Sold new in Arizona', note: 'One owner. Weekend car.' },
    { when: 'Dec 2026', what: 'Front-end collision', note: 'Only accident on record.' },
  ],
  partsOut: [
    { part: 'Supercharged 5.4L V8', value: 9000 },
    { part: 'TR-6060 gearbox', value: 2800 },
    { part: 'Shelby interior', value: 1800 },
    { part: 'Wheels and rear body', value: 2600 },
  ],
  captured: 'Dec 17, 2026', capturePhotos: 44,
  credits: many(['Wrecked Shelby Mustang', 'Shelby Mustang', 'Shelby Mustang'], 'aresauburn™', 'aresauburnphotos',
    ['2274754661', '2274732661', '2275529718'], true),
};

// ---------- 1997 Chevrolet K1500 Z71 ----------
reset();
const TRUCK: Lot = {
  slug: 'chevrolet-k1500-z71-1997', number: '48-2763', year: 1997, make: 'Chevrolet', model: 'K1500 Z71',
  trim: 'Extended cab · 5.7L V8 · 4-speed automatic', body: 'Pickup', engine: '5.7L V8 (Vortec 350) · 255 hp',
  gearbox: '4-speed automatic', drive: 'Four-wheel drive', color: 'Emerald Green', odometer: 189400, vin: '2GCEK19R6V1•••••',
  city: 'Denver', state: 'CO', damage: 'Front end', title: 'Clean', runs: 'Runs and drives', keys: true, airbags: 'Intact',
  retail: 9800, startBid: 1600, endsIn: 31000, listed: 11, watching: 21, seedBids: 10,
  photos: [
    ph('truck', 1, 1023, 685, 'Right side, whole truck', 'outside', { k_cab: [40, 42] }),
    ph('truck', 2, 1023, 685, 'Front left', 'damage', { t_lamp: [10, 48] }),
    ph('truck', 3, 1023, 685, 'Front-left corner, close', 'damage', { t_grille: [8, 28], t_support: [27, 24], t_lamp: [36, 48], t_bumper: [45, 66], t_fender: [62, 18], t_wheel: [74, 74] }),
    ph('truck', 5, 1023, 685, 'Front', 'damage', { t_bumper: [55, 66] }),
    ph('truck', 4, 1023, 685, 'Bed and rear', 'outside', { k_bed: [70, 55] }),
  ],
  findings: [
    f('t_support', 'Radiator support pushed back', 'Core support, left side', 'Bent back about an inch at the left corner. Radiator holds coolant.', 'severe', 'Replace', 310, 5, 'truck-3'),
    f('t_lamp', 'Left headlight and signal gone', 'Headlight and turn signal, left', 'Broken out. Wiring is intact.', 'moderate', 'Replace', 180, 1, 'truck-3'),
    f('t_bumper', 'Front bumper bent', 'Chrome bumper and valance', 'Folded at the left end.', 'moderate', 'Replace', 260, 1.5, 'truck-3'),
    f('t_grille', 'Grille and header panel', 'Grille, header panel', 'Cracked on the left side.', 'moderate', 'Replace', 220, 1.5, 'truck-3'),
    f('t_fender', 'Left fender', 'Front fender, left', 'Crease at the front edge.', 'moderate', 'Replace', 240, 2.5, 'truck-3'),
    f('t_wheel', 'Check left front alignment', 'Steering and suspension, left', 'Drives straight on the yard. Check the idler arm and alignment.', 'moderate', 'Check', 0, 1.5, 'truck-3'),
    f('k_cab', 'Cab and doors straight', 'Cab, doors, rockers', 'Doors open and close. Cab corners are solid.', 'ok', 'Fine', 0, 0, 'truck-1'),
    f('k_bed', 'Bed and tailgate clean', 'Bed, tailgate, rear bumper', 'No damage. Z71 decals intact.', 'ok', 'Fine', 0, 0, 'truck-4'),
  ],
  extra: [{ title: 'Paint and materials', note: 'Left front corner', action: 'Repair', parts: 450, hours: 5 }],
  summary: 'Light front-left hit on a solid Z71. Bolt-on parts plus a core support; the Vortec 350 and 4WD work.',
  codes: [], codesClean: ['engine', 'gearbox', 'ABS'],
  history: [
    { when: '1997', what: 'Sold new in Colorado', note: 'Three owners. Ranch truck.' },
    { when: 'Dec 2026', what: 'Front-left collision', note: 'Clean title kept: damage under the state threshold.' },
  ],
  captured: 'Dec 18, 2026', capturePhotos: 41,
  credits: many(['DSC_0082_01', 'DSC_0084_01', 'DSC_0085_01', 'DSC_0079_01', 'DSC_0092_01'], 'tsuacctnt', 'cedwardmoran',
    ['4950954457', '4951550320', '4951552564', '4950947633', '4950975065'], false),
};

// ---------- 2019 Tesla Model 3 ----------
reset();
const TESLA: Lot = {
  slug: 'tesla-model-3-2019', number: '48-5098', year: 2019, make: 'Tesla', model: 'Model 3',
  trim: 'Long Range · dual motor · AWD', body: 'Sedan', engine: 'Dual electric motors · 346 hp · 75 kWh',
  gearbox: 'Single-speed', drive: 'All-wheel drive', color: 'Deep Blue metallic', odometer: 41200, vin: '5YJ3E1EB5KF•••••',
  city: 'Los Angeles', state: 'CA', damage: 'Side', title: 'Salvage', runs: 'Runs and drives', keys: true, airbags: 'Deployed',
  retail: 24500, startBid: 5400, endsIn: 2900, listed: 18, watching: 39, seedBids: 16,
  photos: [
    ph('tesla', 1, 1024, 638, 'Driver side, at the scene', 'damage', { e_rear: [60, 59], e_front: [46, 57], e_sill: [53, 66], k_front: [20, 58] }),
  ],
  findings: [
    f('e_rear', 'Driver rear door crushed', 'Rear door, left', 'Pushed in at the handle. Glass broken.', 'severe', 'Replace', 1150, 4, 'tesla-1'),
    f('e_sill', 'B-pillar and sill', 'B-pillar base, rocker, left', 'Sill dented in. The battery pack sits behind it and tested fine.', 'severe', 'Repair', 0, 12, 'tesla-1'),
    f('e_front', 'Driver front door creased', 'Front door, left', 'Crease along the bottom edge.', 'moderate', 'Replace', 980, 4, 'tesla-1'),
    f('e_bag', 'Left curtain airbag deployed', 'Curtain airbag, left', 'Fired with the impact.', 'severe', 'Replace', 1350, 2.5),
    f('k_front', 'Front end clean', 'Bumper, lights, hood', 'No damage ahead of the front door.', 'ok', 'Fine', 0, 0, 'tesla-1'),
  ],
  extra: [
    { title: 'Battery isolation test', note: 'Required before a repaired EV goes back on the road', action: 'Check', parts: 0, hours: 2 },
    { title: 'Paint and materials', note: 'Left side', action: 'Repair', parts: 950, hours: 10 },
  ],
  summary: 'Side hit at the driver’s doors. The battery pack tested at 91% health with no isolation faults, and it drives.',
  codes: [{ code: 'B0020', system: 'Airbags', meaning: 'Left side curtain airbag deployed', tone: 'bad' }],
  codesClean: ['drive units', 'battery', 'ABS'],
  history: [
    { when: '2019', what: 'Sold new in California', note: 'One owner.' },
    { when: 'Dec 2026', what: 'Side impact', note: 'Only accident on record.' },
  ],
  partsOut: [
    { part: 'Battery pack (91% health)', value: 6500 },
    { part: 'Front and rear drive units', value: 4200 },
    { part: 'Glass roof and interior', value: 1800 },
  ],
  captured: 'Dec 19, 2026', capturePhotos: 42,
  credits: [flickr('Tesla accident', 'fourbyfourblazer', 'chrisyarzab', '50880568461', false)],
};

// ---------- 2009 Audi A8 L ----------
reset();
const A8: Lot = {
  slug: 'audi-a8-2009', number: '47-9930', year: 2009, make: 'Audi', model: 'A8 L',
  trim: 'Sedan · 4.2L V8 · 6-speed automatic · quattro', body: 'Sedan', engine: '4.2L V8 · 350 hp',
  gearbox: '6-speed automatic', drive: 'All-wheel drive', color: 'Ibis White', odometer: 98700, vin: 'WAUMV94E19N•••••',
  city: 'Newark', state: 'NJ', damage: 'Front end', title: 'Salvage', runs: 'Runs and drives', keys: true, airbags: 'Intact',
  retail: 16000, startBid: 2400, endsIn: 42000, listed: 6, watching: 14, seedBids: 3,
  photos: [
    ph('a8', 1, 1024, 683, 'Front', 'damage', { a_cover: [22, 64], a_lamp: [12, 46], a_hood: [32, 30], a_grille: [56, 52], k_lamp: [85, 48] }),
  ],
  findings: [
    f('a_lamp', 'Left headlight smashed', 'Xenon headlight, left', 'Housing broken. Expensive part, so check the price before you bid.', 'severe', 'Replace', 1450, 1.5, 'a8-1'),
    f('a_cover', 'Bumper cover torn', 'Front bumper cover, left', 'Torn at the left corner. Paint transfer from the other car.', 'severe', 'Replace', 980, 2.5, 'a8-1'),
    f('a_hood', 'Hood creased', 'Aluminum hood', 'Crease near the left edge. Aluminum, so replace.', 'moderate', 'Replace', 890, 2, 'a8-1'),
    f('a_grille', 'Grille scuffed', 'Single-frame grille', 'Scraped. Still mounted.', 'moderate', 'Replace', 420, 1, 'a8-1'),
    f('k_lamp', 'Right side fine', 'Headlight and fender, right', 'Light works. No damage on the right.', 'ok', 'Fine', 0, 0, 'a8-1'),
  ],
  extra: [{ title: 'Paint and materials', note: 'Front clip', action: 'Repair', parts: 700, hours: 8 }],
  summary: 'Front-left corner hit at city speed. Expensive lights, but the structure behind the bumper is straight and it drives.',
  codes: [{ code: 'U0121', system: 'Brakes', meaning: 'Lost contact with the ABS module. Likely the front harness, pinched in the crash.', tone: 'warn' }],
  codesClean: ['engine', 'gearbox', 'airbags'],
  history: [
    { when: '2009', what: 'Sold new in New Jersey', note: 'Dealer serviced.' },
    { when: 'Dec 2026', what: 'Front-left collision', note: 'Only accident on record.' },
  ],
  captured: 'Dec 20, 2026', capturePhotos: 39,
  credits: [flickr('Wrecked Audi car', 'Ivan Radic', '26344495@N05', '32420828307', false)],
};

// ---------- 2009 MINI Cooper S ----------
reset();
const MINI: Lot = {
  slug: 'mini-cooper-s-2009', number: '48-6127', year: 2009, make: 'MINI', model: 'Cooper S',
  trim: 'Hardtop · 1.6L turbo · 6-speed manual', body: 'Hatchback', engine: '1.6L turbo inline-4 · 172 hp',
  gearbox: '6-speed manual', drive: 'Front-wheel drive', color: 'Chili Red', odometer: 77300, vin: 'WMWMF73599T•••••',
  city: 'Tampa', state: 'FL', damage: 'Front end', title: 'Salvage', runs: 'Won’t start', keys: false, airbags: 'Deployed',
  retail: 7800, startBid: 800, endsIn: 80000, listed: 4, watching: 9, seedBids: 2,
  photos: [
    ph('mini', 1, 1023, 577, 'Driver side, on the tow truck', 'damage', { m_corner: [27, 42], m_lamp: [17, 38], m_susp: [38, 58], m_door: [50, 47], k_rear: [72, 48] }),
  ],
  findings: [
    f('m_corner', 'Front-left corner crushed', 'Fender, apron, bumper support', 'Pushed back to the wheel. The left frame tip is bent.', 'severe', 'Replace', 1250, 8, 'mini-1'),
    f('m_susp', 'Left front suspension', 'Strut, control arm, wheel', 'Wheel sits back in the arch.', 'severe', 'Replace', 780, 4, 'mini-1'),
    f('m_bags', 'Front airbags deployed', 'Driver and passenger airbags, dash', 'Both front bags fired.', 'severe', 'Replace', 1400, 3),
    f('m_lamp', 'Left headlight and grille', 'Headlight, grille, left', 'Broken.', 'moderate', 'Replace', 520, 1.5, 'mini-1'),
    f('m_door', 'Driver door gap', 'Door, left', 'Door opens but the front gap is tight. Check after the pull.', 'moderate', 'Check', 0, 1, 'mini-1'),
    f('k_rear', 'Rear half clean', 'Rear doors, hatch, lights', 'No damage behind the B-pillar.', 'ok', 'Fine', 0, 0, 'mini-1'),
  ],
  extra: [{ title: 'Frame pull', note: 'Left frame tip', action: 'Repair', parts: 0, hours: 5 }],
  summary: 'Hard front-left hit with both front airbags out. No key, and it won’t start. A parts car or a big project.',
  codes: [
    { code: 'B0001', system: 'Airbags', meaning: 'Driver front airbag deployed', tone: 'bad' },
    { code: 'B0010', system: 'Airbags', meaning: 'Passenger front airbag deployed', tone: 'bad' },
  ],
  codesClean: ['gearbox', 'ABS'],
  history: [
    { when: '2009', what: 'Sold new in Florida', note: 'Two owners.' },
    { when: 'Dec 2026', what: 'Front-end collision', note: 'Towed from the scene.' },
  ],
  partsOut: [
    { part: '1.6L turbo engine', value: 1200 },
    { part: '6-speed gearbox', value: 600 },
    { part: 'Rear hatch, lights, seats', value: 900 },
  ],
  captured: 'Dec 21, 2026', capturePhotos: 30,
  credits: [flickr('MINI Wrecked', 'KE4SFQ', 'kevcyn', '6772041437', false)],
};

// ---------- 2004 Honda Accord coupe ----------
reset();
const ACCORD: Lot = {
  slug: 'honda-accord-coupe-2004', number: '48-0418', year: 2004, make: 'Honda', model: 'Accord EX',
  trim: 'Coupe · 2.4L inline-4 · 5-speed automatic', body: 'Coupe', engine: '2.4L inline-4 · 160 hp',
  gearbox: '5-speed automatic', drive: 'Front-wheel drive', color: 'Satin Silver', odometer: 156800, vin: '1HGCM72624A•••••',
  city: 'Portland', state: 'OR', damage: 'Front end', title: 'Salvage', runs: 'Won’t start', keys: true, airbags: 'Deployed',
  retail: 6200, startBid: 450, endsIn: 23000, listed: 9, watching: 7, seedBids: 2,
  photos: [
    ph('accord', 1, 1024, 768, 'Front right', 'damage', { h_front: [72, 58], h_hood: [62, 40], h_fender: [47, 52], h_wheel: [52, 72], h_lamp: [86, 47], k_back: [18, 52] }),
  ],
  findings: [
    f('h_front', 'Front end crushed', 'Radiator support, bumper, radiator', 'Pushed back into the engine bay.', 'severe', 'Replace', 650, 8, 'accord-1'),
    f('h_wheel', 'Right front wheel pushed back', 'Control arm, tie rod, wheel', 'Wheel sits back in the arch.', 'severe', 'Replace', 680, 4, 'accord-1'),
    f('h_bags', 'Front airbags deployed', 'Driver and passenger airbags', 'Both front bags fired.', 'severe', 'Replace', 1100, 3),
    f('h_hood', 'Hood buckled', 'Hood', 'Folded in the middle.', 'moderate', 'Replace', 320, 1.5, 'accord-1'),
    f('h_fender', 'Right fender', 'Front fender, right', 'Crushed at the front.', 'moderate', 'Replace', 210, 2, 'accord-1'),
    f('h_lamp', 'Right headlight', 'Headlight, right', 'Broken.', 'moderate', 'Replace', 190, 0.8, 'accord-1'),
    f('k_back', 'Doors and rear fine', 'Doors, quarters, trunk', 'No damage behind the front wheels.', 'ok', 'Fine', 0, 0, 'accord-1'),
  ],
  extra: [{ title: 'Paint and materials', note: 'Front clip', action: 'Repair', parts: 500, hours: 6 }],
  summary: 'Hard front hit with both front airbags out. Fixing it costs about what it’s worth, so it’s best as a parts car.',
  codes: [
    { code: 'B0001', system: 'Airbags', meaning: 'Driver front airbag deployed', tone: 'bad' },
    { code: 'B0010', system: 'Airbags', meaning: 'Passenger front airbag deployed', tone: 'bad' },
  ],
  codesClean: ['gearbox'],
  history: [
    { when: '2004', what: 'Sold new in Oregon', note: 'Three owners.' },
    { when: 'Dec 2026', what: 'Front-end collision', note: 'Only accident on record.' },
  ],
  partsOut: [
    { part: '2.4L engine', value: 650 },
    { part: '5-speed automatic', value: 400 },
    { part: 'Doors, trunk, glass', value: 500 },
    { part: 'Wheels and interior', value: 350 },
  ],
  captured: 'Dec 20, 2026', capturePhotos: 32,
  credits: [flickr('Unknown Grief 5082', 'mliu92', 'mliu92', '4035629821', true)],
};

// ---------- 2010 Toyota Yaris ----------
reset();
const YARIS: Lot = {
  slug: 'toyota-yaris-2010', number: '47-7764', year: 2010, make: 'Toyota', model: 'Yaris',
  trim: 'Hatchback · 1.5L inline-4 · 4-speed automatic', body: 'Hatchback', engine: '1.5L inline-4 · 106 hp',
  gearbox: '4-speed automatic', drive: 'Front-wheel drive', color: 'Silver Streak', odometer: 112900, vin: 'JTDJT4K38A5•••••',
  city: 'Chicago', state: 'IL', damage: 'Side', title: 'Salvage', runs: 'Runs and drives', keys: true, airbags: 'Deployed',
  retail: 6500, startBid: 600, endsIn: 100000, listed: 2, watching: 6, seedBids: 1,
  photos: [
    ph('yaris', 1, 1024, 768, 'Right side, in the shop', 'damage', { y_door: [38, 60], y_pillar: [30, 45], y_rear: [20, 56], y_glass: [52, 38], y_front: [75, 62] }),
  ],
  findings: [
    f('y_door', 'Front door crushed', 'Front door, right', 'Pushed in at the handle. Glass gone.', 'severe', 'Replace', 540, 4, 'yaris-1'),
    f('y_pillar', 'B-pillar pushed in', 'B-pillar, right', 'Bent at the middle. Section or pull.', 'severe', 'Repair', 0, 12, 'yaris-1'),
    f('y_bag', 'Side airbag deployed', 'Seat side airbag, right', 'Fired with the impact.', 'severe', 'Replace', 480, 1.5),
    f('y_rear', 'Rear door dented', 'Rear door, right', 'Dent at the front edge. Repairable.', 'moderate', 'Repair', 0, 4, 'yaris-1'),
    f('y_glass', 'Windshield cracked', 'Windshield', 'Cracked from the right corner.', 'moderate', 'Replace', 260, 1.2, 'yaris-1'),
    f('y_front', 'Hood and bumper scuffed', 'Hood, front bumper', 'Light scrapes only.', 'moderate', 'Repair', 0, 3, 'yaris-1'),
  ],
  extra: [{ title: 'Paint and materials', note: 'Right side', action: 'Repair', parts: 600, hours: 8 }],
  summary: 'T-boned on the passenger side. The engine and gearbox are fine and it drives, but the B-pillar needs real work.',
  codes: [{ code: 'B0028', system: 'Airbags', meaning: 'Right seat side airbag deployed', tone: 'bad' }],
  codesClean: ['engine', 'gearbox', 'ABS'],
  history: [
    { when: '2010', what: 'Sold new in Illinois', note: 'Two owners.' },
    { when: 'Dec 2026', what: 'Side impact', note: 'Only accident on record.' },
  ],
  captured: 'Dec 21, 2026', capturePhotos: 33,
  credits: [flickr('Yaris After Crash', 'AndWat', 'andwat', '4445378017', true)],
};

export const LOTS: Lot[] = [BMW, WRX, TESLA, CAMARO, GT500, IS300, ACCORD, TRUCK, A8, VETTE, MINI, YARIS];
export const FEATURED = BMW;
export const lotBySlug = (slug: string) => LOTS.find((l) => l.slug === slug);

/** The photo shown on a car's card: its first photo. */
export const cover = (l: Lot) => l.photos[0];

export const MAKES = [...new Set(LOTS.map((l) => l.make))].sort();
