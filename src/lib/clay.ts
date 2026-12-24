// The clay car: a smooth matte model of a generic modern coupe, built from simple curves.
// No brand and no real model. Units are metres; x runs rear to front, y is up, z is the
// car's right side. Everything here is plain three.js so ClayCar.tsx can stay about motion.

import * as THREE from 'three';

type Pt = [number, number];

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** Smoothstep that also works when a > b (it then falls instead of rising). */
const sstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const spow = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e);

/** The project's two easings, as functions: cubic-bezier(0.65, 0, 0.35, 1) and (0.22, 1, 0.36, 1). */
export const easeInOut = (t: number) => {
  t = clamp01(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 5);

/** A smooth curve through points (sorted by x) that never overshoots them. */
function curve(pts: Pt[]): (x: number) => number {
  const n = pts.length;
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  const m: number[] = new Array(n).fill(0);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  return (x: number) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

/* ------------------------------------------------------------------ proportions */

export const CAR = {
  front: 2.3,
  rear: -2.3,
  axleF: 1.45,
  axleR: -1.37,
  wheelR: 0.36,
  archR: 0.398,
  tyreW: 0.27,
  /** The door area stickers are placed in: x runs front to rear, y window line to sill. */
  door: { front: 0.86, rear: -0.6, top: 0.74, bottom: 0.3 },
};

// Side profile of the lower body ("tub"): the hood, belt and deck along the centre line.
const tubTop = curve([[-2.3, 0.9], [-2.16, 0.955], [-2.0, 0.968], [-1.7, 0.962], [-1.37, 0.952], [-0.8, 0.928], [0, 0.9], [0.6, 0.875], [1.0, 0.85], [1.4, 0.808], [1.8, 0.744], [2.05, 0.68], [2.3, 0.596]]);
// The shoulder: the widest line along the side. Above it the body rolls in toward the glass.
const tubShoulder = curve([[-2.3, 0.74], [-1.9, 0.775], [-1.37, 0.775], [-0.7, 0.71], [0.3, 0.685], [1.0, 0.69], [1.4, 0.7], [1.9, 0.632], [2.3, 0.56]]);
const tubBottom = curve([[-2.3, 0.42], [-2.12, 0.35], [-1.85, 0.25], [-1.6, 0.205], [-1.0, 0.18], [0.5, 0.175], [1.1, 0.188], [1.8, 0.212], [2.1, 0.245], [2.3, 0.3]]);
const tubWidth = curve([[-2.3, 0.855], [-2.0, 0.905], [-1.37, 0.945], [-0.8, 0.915], [0, 0.9], [0.8, 0.905], [1.4, 0.928], [1.9, 0.89], [2.3, 0.81]]);

type Cap = { top: number; bottom: number; mid: number; p: number; plan: number; pPlan: number };
const NOSE: Cap = { top: 0.34, bottom: 0.26, mid: 0.4, p: 2.1, plan: 0.72, pPlan: 2.25 };
const TAIL: Cap = { top: 0.3, bottom: 0.14, mid: 0.64, p: 2.3, plan: 0.62, pPlan: 2.5 };
const N_UPPER = 2.5;
const TUCK = 0.03;
const CORNER = 0.07;

type Section = { x: number; yb: number; yS: number; yT: number; w: number; arch: number; round: number };

const capG = (s: number, p: number) => (s <= 0 ? 1 : Math.pow(Math.max(0, 1 - Math.pow(Math.min(s, 1), p)), 1 / p));

/** The tub's cross-section at x: bottom, shoulder, top, half width, and the arch cut (-1 if none). */
export function tubSection(x: number): Section {
  let yT = tubTop(x);
  let yS = tubShoulder(x);
  let yb = tubBottom(x);
  let w = tubWidth(x);
  // Soft fender flares over the wheels.
  w += 0.014 * Math.exp(-(((x - CAR.axleF) / 0.45) ** 2)) + 0.012 * Math.exp(-(((x - CAR.axleR) / 0.52) ** 2));
  // Round the nose and the tail, in side view and in plan.
  let round = 0;
  for (const [end, c, dir] of [[CAR.front, NOSE, 1], [CAR.rear, TAIL, -1]] as const) {
    const o = dir * (x - end); // <= 0 inside the car
    const gt = capG((o + c.top) / c.top, c.p);
    // As the section closes at the ends it turns into an ellipse, so the nose has no pinch.
    round = Math.max(round, sstep(-Math.max(c.top, c.bottom) * 1.1, 0, o));
    const gb = capG((o + c.bottom) / c.bottom, c.p);
    yT = c.mid + (yT - c.mid) * gt;
    yS = c.mid + (yS - c.mid) * gt;
    yb = c.mid - (c.mid - yb) * gb;
    w *= capG((o + c.plan) / c.plan, c.pPlan);
  }
  yS = Math.min(Math.max(yS, yb + 0.002), yT - 0.002);
  let arch = -1;
  for (const ax of [CAR.axleF, CAR.axleR]) {
    const dx = x - ax;
    if (Math.abs(dx) < CAR.archR) arch = Math.max(arch, CAR.wheelR + Math.sqrt(CAR.archR * CAR.archR - dx * dx));
  }
  return { x, yb, yS, yT, w, arch, round };
}

/** Front fender crests: the hood dips a little between them, over the front wheels. */
const crest = (x: number, r: number) => {
  const t = clamp01((r - 0.35) / 0.65);
  return 0.03 * Math.exp(-(((x - CAR.axleF) / 0.6) ** 2)) * Math.pow(Math.sin(Math.PI * Math.pow(t, 1.4)), 2);
};

/** Height of the tub's top surface at (x, |z|), or -1 past its side. */
export function tubSurfaceY(x: number, z: number) {
  const s = tubSection(x);
  const r = Math.abs(z) / Math.max(s.w, 1e-6);
  if (r >= 1) return -1;
  return s.yS + (s.yT - s.yS) * Math.pow(1 - Math.pow(r, N_UPPER), 1 / N_UPPER) + crest(x, r) * (1 - s.round);
}

/** Half width of the tub's side at height y. */
export function tubSideZ(x: number, y: number) {
  const s = tubSection(x);
  if (y >= s.yS) {
    const r = clamp01((y - s.yS) / Math.max(s.yT - s.yS, 1e-6));
    return s.w * Math.pow(1 - Math.pow(r, N_UPPER), 1 / N_UPPER);
  }
  const rc = Math.min(CORNER, (s.yS - s.yb) * 0.45, s.w * 0.45);
  const t = clamp01((y - s.yb - rc) / Math.max(s.yS - s.yb - rc, 1e-6));
  return s.w - TUCK * (1 - t) * (1 - t) - scoopDip(x, t);
}

/** A shallow scoop along the doors catches a soft shadow, so the side is not one flat slab. */
function scoopDip(x: number, t: number) {
  const depth = 0.016 * sstep(-1.05, -0.55, x) * sstep(1.05, 0.55, x);
  return depth * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.15)), 2);
}

/** Resample a dense polyline to `count` points, spaced by length plus bending (so corners get more).
 *  Also returns each new point's true distance along the line. */
function resample(pts: Pt[], count: number, bend: number): { pts: Pt[]; len: number[]; dense: number[] } {
  const acc = [0];
  const dense = [0];
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - pts[i - 1][0];
    const dy = pts[i][1] - pts[i - 1][1];
    let turn = 0;
    if (i > 1) {
      const a0 = Math.atan2(pts[i - 1][1] - pts[i - 2][1], pts[i - 1][0] - pts[i - 2][0]);
      const a1 = Math.atan2(dy, dx);
      turn = Math.abs(Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)));
    }
    const l = Math.hypot(dx, dy);
    acc.push(acc[i - 1] + l + bend * turn);
    dense.push(dense[i - 1] + l);
  }
  const total = acc[acc.length - 1];
  const out: Pt[] = [];
  const len: number[] = [];
  let j = 1;
  for (let k = 0; k < count; k++) {
    const target = (total * k) / (count - 1);
    while (j < acc.length - 1 && acc[j] < target) j++;
    const span = acc[j] - acc[j - 1] || 1;
    const t = clamp01((target - acc[j - 1]) / span);
    out.push([pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * t, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * t]);
    len.push(dense[j - 1] + (dense[j] - dense[j - 1]) * t);
  }
  return { pts: out, len, dense };
}

const DENSE = 200;
const K_LOW = 16;
const K_UP = 18;

/** Half contour of the tub at one station: bottom centre to top centre, as [z, y]. */
function tubContour(s: Section): Pt[] {
  const low: Pt[] = [];
  const up: Pt[] = [];
  const hU = Math.max(s.yT - s.yS, 1e-5);
  const rc = Math.max(1e-4, Math.min(CORNER, (s.yS - s.yb) * 0.45, s.w * 0.45));
  const tuck = Math.min(TUCK, s.w * 0.2);
  const zc = Math.max(0, s.w - tuck - rc);
  // Flat floor, a rounded sill corner, then the side rising to the shoulder with a slight tuck.
  const nF = 40;
  for (let i = 0; i < nF; i++) low.push([(zc * i) / nF, s.yb]);
  for (let i = 0; i < 40; i++) {
    const a = -Math.PI / 2 + (Math.PI / 2) * (i / 40);
    low.push([zc + Math.cos(a) * rc, s.yb + rc + Math.sin(a) * rc]);
  }
  for (let i = 0; i <= 80; i++) {
    const t = i / 80;
    low.push([s.w - tuck * (1 - t) * (1 - t) - scoopDip(s.x, t), s.yb + rc + t * Math.max(s.yS - s.yb - rc, 0)]);
  }
  for (let i = 0; i <= DENSE; i++) {
    const b = (Math.PI / 2) * (i / DENSE);
    const z = s.w * spow(Math.cos(b), 2 / N_UPPER);
    up.push([z, s.yS + hU * spow(Math.sin(b), 2 / N_UPPER) + crest(s.x, z / Math.max(s.w, 1e-6)) * (1 - s.round)]);
  }
  const a = resample(low, K_LOW + 1, 0.06).pts;
  const b = resample(up, K_UP + 1, 0.08).pts;
  const all = a.concat(b.slice(1));
  if (s.round > 0) {
    // Blend toward an ellipse through the same top, bottom and width, matched by length along the line.
    const len = [0];
    for (let k = 1; k < all.length; k++) len.push(len[k - 1] + Math.hypot(all[k][0] - all[k - 1][0], all[k][1] - all[k - 1][1]));
    const total = len[len.length - 1] || 1;
    const cy = (s.yT + s.yb) / 2;
    const ry = (s.yT - s.yb) / 2;
    const e = Math.min(1, s.round * 1.15);
    for (let k = 0; k < all.length; k++) {
      const a2 = -Math.PI / 2 + Math.PI * (len[k] / total);
      all[k][0] += (s.w * Math.cos(a2) - all[k][0]) * e;
      all[k][1] += (cy + ry * Math.sin(a2) - all[k][1]) * e;
    }
  }
  if (s.arch > 0) {
    // The wheel arch: everything under the arch line is pressed flat onto it, a crisp cut.
    let zEdge = 0;
    for (let k = 0; k < all.length - 1; k++) {
      const [z0, y0] = all[k];
      const [z1, y1] = all[k + 1];
      if ((y0 - s.arch) * (y1 - s.arch) <= 0 && y1 !== y0) { zEdge = z0 + ((s.arch - y0) / (y1 - y0)) * (z1 - z0); break; }
    }
    for (const p of all) if (p[1] < s.arch) { p[1] = s.arch; p[0] = Math.min(p[0], zEdge); }
  }
  return all;
}

function tubStations() {
  const xs: number[] = [];
  for (let x = CAR.rear; x <= CAR.front + 1e-6; x += 0.05) xs.push(x);
  // Denser at the rounded ends and around the arches, where the shape turns quickly.
  for (const [end, r, dir] of [[CAR.front, NOSE.top, -1], [CAR.rear, TAIL.top, 1]] as const) {
    for (let i = 0; i <= 16; i++) xs.push(end + dir * r * (1 - Math.cos((i / 16) * Math.PI / 2)));
  }
  for (const ax of [CAR.axleF, CAR.axleR]) {
    for (let i = -16; i <= 16; i++) xs.push(ax + CAR.archR * Math.sin((i / 16) * Math.PI / 2));
    for (const side of [-1, 1]) for (const o of [0.004, 0.012, 0.024]) xs.push(ax + side * (CAR.archR + o));
  }
  xs.push(CAR.front, CAR.rear);
  xs.sort((a, b) => a - b);
  const out: number[] = [];
  for (const x of xs) if (x >= CAR.rear && x <= CAR.front && (!out.length || x - out[out.length - 1] > 0.0015)) out.push(x);
  out[0] = CAR.rear;
  out[out.length - 1] = CAR.front;
  return out;
}

function gridIndex(rows: number, cols: number, wrap: boolean) {
  const idx: number[] = [];
  const span = wrap ? cols : cols - 1;
  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < span; j++) {
      const j1 = (j + 1) % cols;
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = i * cols + j1;
      const d = (i + 1) * cols + j1;
      idx.push(a, b, c, b, d, c);
    }
  }
  return idx;
}

/** The lower body: one smooth closed shape from nose to tail, wheel arches cut in. */
export function buildTub() {
  const xs = tubStations();
  const ring = 2 * (K_LOW + K_UP);
  const pos: number[] = [];
  for (const x of xs) {
    const half = tubContour(tubSection(x));
    const K = half.length - 1;
    for (let k = 0; k <= K; k++) pos.push(x, half[k][1], half[k][0]);
    for (let k = K - 1; k >= 1; k--) pos.push(x, half[k][1], -half[k][0]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(gridIndex(xs.length, ring, true));
  g.computeVertexNormals();
  // The two tips are single points: face them straight out.
  const n = g.getAttribute('normal') as THREE.BufferAttribute;
  for (let j = 0; j < ring; j++) {
    n.setXYZ(j, -1, 0, 0);
    n.setXYZ((xs.length - 1) * ring + j, 1, 0, 0);
  }
  return g;
}

/* ------------------------------------------------------------------ the cabin */

export const CABIN = { front: 1.04, rear: -2.04, header: 0.16, rearHeader: -0.98 };
const cabinTop = curve([[-2.04, 0.93], [-1.95, 0.975], [-1.75, 1.03], [-1.4, 1.12], [-1.0, 1.215], [-0.7, 1.258], [-0.4, 1.274], [-0.15, 1.266], [0.1, 1.228], [0.35, 1.13], [0.65, 1.0], [0.95, 0.862], [1.04, 0.82]]);
const ROOF_Y = 1.28;
const N_CAB = 4.4;
const K_CAB = 26;

function cabinWidth(x: number) {
  // Inset from the body side, and narrowing toward the tail like a boat.
  return (tubWidth(x) - 0.1) * (1 - 0.16 * sstep(-0.8, -2.04, x)) * (1 - 0.05 * sstep(0.2, 1.04, x));
}
const ROOF_K = 0.76;

/** The greenhouse: glass and pillars, sitting in the body. Its lower edge is hidden inside the tub. */
export function buildCabin() {
  const xs: number[] = [];
  for (let x = CABIN.rear; x <= CABIN.front + 1e-6; x += 0.035) xs.push(x);
  xs[xs.length - 1] = CABIN.front;
  const ring = 2 * K_CAB + 1;
  const pos: number[] = [];
  const cab: number[] = [];
  for (const x of xs) {
    const wB = cabinWidth(x);
    const seam = tubSurfaceY(x, wB);
    const yBot = seam - 0.05;
    const h = Math.max(cabinTop(x) - yBot, 0.002);
    const dense: Pt[] = [];
    for (let i = 0; i <= DENSE * 2; i++) {
      const a = (Math.PI / 2) * (i / (DENSE * 2));
      const y = yBot + h * spow(Math.sin(a), 2 / N_CAB);
      // Lean the sides in as they rise (tumblehome), so the roof is narrower than the belt.
      const lean = 1 - (1 - ROOF_K) * clamp01((y - seam) / (ROOF_Y - seam));
      dense.push([wB * spow(Math.cos(a), 2 / N_CAB) * lean, y]);
    }
    const r = resample(dense, K_CAB + 1, 0.12);
    const half = r.pts;
    // Where the side turns into the top (the roof rail), found smoothly along the dense line.
    let corner = 0;
    let prev = 0;
    for (let i = 1; i < dense.length; i++) {
      const ang = Math.atan2(dense[i][1] - dense[i - 1][1], dense[i][0] - dense[i - 1][0]);
      const v = Math.abs(ang) - 2.4; // about 137 degrees: midway between the leaning side and the flat top
      if (i > 1 && prev < 0 && v >= 0) { corner = r.dense[i - 1] + (r.dense[i] - r.dense[i - 1]) * (-prev / (v - prev)); break; }
      prev = v;
    }
    const order: number[] = [];
    for (let k = 0; k <= K_CAB; k++) order.push(k);
    for (let k = K_CAB - 1; k >= 0; k--) order.push(-k - 1);
    for (const o of order) {
      const k = o >= 0 ? o : -o - 1;
      const z = half[k][0] * (o >= 0 ? 1 : -1);
      const y = half[k][1];
      // Sweep the windshield's corners back and the rear glass corners forward (curved in plan).
      const rr = Math.min(1, Math.abs(z) / Math.max(wB, 1e-6));
      const px = x - 0.14 * rr * rr * sstep(-0.1, 0.55, x) + 0.1 * rr * rr * sstep(-1.1, -1.6, x);
      pos.push(px, y, z);
      // Glass masks use: signed length from the rail (+ down the side, - over the top), height above the body.
      cab.push(corner - r.len[k], y - Math.max(tubSurfaceY(px, z), seam - 0.2));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aCab', new THREE.Float32BufferAttribute(cab, 2));
  g.setIndex(gridIndex(xs.length, ring, false));
  g.computeVertexNormals();
  return g;
}

/** Is a point on the tub hidden under the cabin? Used when scattering glyphs. */
function underCabin(x: number, y: number, z: number) {
  if (x > CABIN.front - 0.02 || x < CABIN.rear + 0.02) return false;
  const wB = cabinWidth(x);
  if (Math.abs(z) > wB * 0.985) return false;
  return cabinTop(x) > y + 0.01;
}

/* ------------------------------------------------------------------ wheels */

function roundedRectLoop(r0: number, r1: number, hw: number, cOut: number, cIn: number): THREE.Vector2[] {
  // A tyre's cross-section as a rounded rectangle in (radius, axial), going round once.
  const pts: THREE.Vector2[] = [];
  const corner = (cx: number, cy: number, rad: number, a0: number, a1: number) => {
    for (let i = 0; i <= 6; i++) {
      const a = a0 + (a1 - a0) * (i / 6);
      pts.push(new THREE.Vector2(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad));
    }
  };
  corner(r0 + cIn, -hw + cIn, cIn, Math.PI, Math.PI * 1.5);
  corner(r1 - cOut, -hw + cOut, cOut, -Math.PI / 2, 0);
  corner(r1 - cOut, hw - cOut, cOut, 0, Math.PI / 2);
  corner(r0 + cIn, hw - cIn, cIn, Math.PI / 2, Math.PI);
  pts.push(pts[0].clone());
  return pts;
}

export function buildWheelParts() {
  const R = CAR.wheelR;
  const hw = CAR.tyreW / 2;
  const tyre = new THREE.LatheGeometry(roundedRectLoop(0.236, R, hw, 0.055, 0.012), 48);
  tyre.rotateX(Math.PI / 2);
  // Five soft spokes, cut out of a disc and given rounded edges.
  const rimR = 0.236;
  const face = new THREE.Shape();
  face.absarc(0, 0, rimR - 0.004, 0, Math.PI * 2, false);
  const spokes = 5;
  const sw = 0.03;
  const r1 = 0.07;
  const r2 = 0.198;
  for (let i = 0; i < spokes; i++) {
    const c = ((i + 0.5) / spokes) * Math.PI * 2 + Math.PI / 2;
    const a1 = Math.PI / spokes - Math.asin(sw / r1);
    const a2 = Math.PI / spokes - Math.asin(sw / r2);
    const hole = new THREE.Path();
    const p: Pt[] = [];
    const steps = 6;
    for (let k = 0; k <= steps; k++) { const a = c - a1 + (2 * a1 * k) / steps; p.push([Math.cos(a) * r1, Math.sin(a) * r1]); }
    for (let k = 0; k <= steps * 2; k++) { const a = c + a2 - (2 * a2 * k) / (steps * 2); p.push([Math.cos(a) * r2, Math.sin(a) * r2]); }
    // Round the four corners a little by averaging neighbours.
    const sm = p.map((q, k) => {
      const a = p[(k - 1 + p.length) % p.length];
      const b = p[(k + 1) % p.length];
      return [q[0] * 0.5 + (a[0] + b[0]) * 0.25, q[1] * 0.5 + (a[1] + b[1]) * 0.25] as Pt;
    });
    hole.moveTo(sm[0][0], sm[0][1]);
    for (let k = 1; k < sm.length; k++) hole.lineTo(sm[k][0], sm[k][1]);
    hole.closePath();
    face.holes.push(hole);
  }
  const rim = new THREE.ExtrudeGeometry(face, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.008, bevelSegments: 3, curveSegments: 30 });
  rim.translate(0, 0, hw - 0.075);
  // Hub cap.
  const cap = new THREE.SphereGeometry(0.052, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  cap.scale(1, 0.32, 1);
  cap.rotateX(Math.PI / 2);
  cap.translate(0, 0, hw - 0.075 + 0.034);
  // Dark barrel behind the spokes (brake and inner rim), so the holes read as depth.
  const barrel = new THREE.CylinderGeometry(rimR, rimR, 0.14, 40, 1, false);
  barrel.rotateX(Math.PI / 2);
  barrel.translate(0, 0, hw - 0.075 - 0.075);
  return { tyre, rim, cap, barrel };
}

/** Wheel centres: [x, y, z] for front right, front left, rear right, rear left. */
export function wheelCentres(): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (const ax of [CAR.axleF, CAR.axleR]) {
    const z = tubSection(ax + 0.39).w - 0.012 - CAR.tyreW / 2;
    const zz = Math.min(z, tubWidth(ax) - CAR.tyreW / 2 - 0.022);
    out.push([ax, CAR.wheelR, zz], [ax, CAR.wheelR, -zz]);
  }
  return out;
}

/** The dark inside of each wheel arch (a half tube across the car). */
export function buildArchLiner() {
  const g = new THREE.CylinderGeometry(CAR.archR - 0.006, CAR.archR - 0.006, 1.74, 40, 1, true, Math.PI / 2, Math.PI);
  g.rotateX(Math.PI / 2);
  return g;
}

/* ------------------------------------------------------------------ light */

/**
 * A small photo studio for reflections: bright softbox overhead, a grey horizon, a darker floor,
 * and two long strip lights at the sides. Matte clay picks up soft gradients from it, glass picks up
 * the strips. Returns the scene to bake with PMREMGenerator and a dispose function.
 */
export function makeStudio() {
  const scene = new THREE.Scene();
  const disposables: { dispose: () => void }[] = [];
  const dome = new THREE.SphereGeometry(50, 48, 24);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vDir;
      void main(){
        float y = vDir.y;
        vec3 floorC = vec3(0.16);
        vec3 horizon = vec3(0.46);
        vec3 sky = vec3(0.92);
        vec3 c = mix(floorC, horizon, smoothstep(-0.35, 0.02, y));
        c = mix(c, sky, smoothstep(0.05, 0.75, y));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  scene.add(new THREE.Mesh(dome, domeMat));
  disposables.push(dome, domeMat);
  const panel = (w: number, h: number, power: number, pos: [number, number, number], look: [number, number, number]) => {
    const g = new THREE.PlaneGeometry(w, h);
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(...pos);
    mesh.lookAt(...look);
    scene.add(mesh);
    disposables.push(g, m);
  };
  panel(14, 9, 3.2, [0, 16, 2], [0, 0, 0]);
  panel(22, 1.6, 2.2, [0, 3.2, 14], [0, 1.2, 0]);
  panel(22, 1.6, 1.6, [0, 3.2, -14], [0, 1.2, 0]);
  panel(1.8, 7, 1.4, [16, 4, 4], [0, 1, 0]);
  return { scene, dispose: () => disposables.forEach((d) => d.dispose()) };
}

/* ------------------------------------------------------------------ textures */

/** A soft contact shadow, drawn once on a canvas: a wide haze plus darker pools under each tyre. */
export function makeShadowTexture() {
  const W = 512;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  if (!g) return null;
  const sx = W / 6.2;
  const sz = H / 3.1;
  const blob = (x: number, z: number, rx: number, rz: number, a: number) => {
    g.save();
    g.translate(W / 2 + x * sx, H / 2 + z * sz);
    g.scale(rx * sx, rz * sz);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(0,0,0,${a})`);
    gr.addColorStop(0.45, `rgba(0,0,0,${a * 0.62})`);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, 0, 1, 0, Math.PI * 2);
    g.fill();
    g.restore();
  };
  // Broad haze in the car's footprint, made of overlapping soft discs along its length.
  for (let i = 0; i <= 12; i++) {
    const x = -2.05 + (4.1 * i) / 12;
    blob(x, 0, 0.95, 1.18, 0.085);
  }
  blob(0, 0, 2.9, 1.3, 0.16);
  blob(0, 0, 2.3, 0.86, 0.22);
  for (const [x, , z] of wheelCentres()) blob(x, z, 0.32, 0.17, 0.5);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return { texture: t, width: 6.2, depth: 3.1 };
}

export const GLYPHS = ['.', '-', ':', '=', '+', '/', '\\', '*', '1', '0', '#', 'A', 'T', 'O', '%', 'x'];
export const ATLAS_ROWS = 3;
const CELL = 64;

/**
 * The glyph atlas. Row 0: white glyphs (tinted ink in the shader). Row 1: solar glyphs with a thin
 * dark outline. Row 2: solar glyphs on a small dark chip. Solar stays readable on white either way.
 */
export function drawGlyphAtlas(canvas: HTMLCanvasElement) {
  const cols = GLYPHS.length;
  canvas.width = cols * CELL;
  canvas.height = ATLAS_ROWS * CELL;
  const g = canvas.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, canvas.width, canvas.height);
  const font = (px: number) => `600 ${px}px "Geist Mono Variable", "Geist Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  GLYPHS.forEach((ch, i) => {
    const cx = i * CELL + CELL / 2;
    // Row 0
    g.font = font(40);
    g.fillStyle = '#ffffff';
    g.fillText(ch, cx, CELL / 2 + 2);
    // Row 1
    const cy1 = CELL * 1.5 + 2;
    g.lineJoin = 'round';
    g.lineWidth = 7;
    g.strokeStyle = '#171717';
    g.strokeText(ch, cx, cy1);
    g.fillStyle = '#e4f222';
    g.fillText(ch, cx, cy1);
    // Row 2
    const x0 = i * CELL + 7;
    const y0 = CELL * 2 + 7;
    const s = CELL - 14;
    g.fillStyle = '#171717';
    g.beginPath();
    g.roundRect(x0, y0, s, s, 9);
    g.fill();
    g.font = font(32);
    g.fillStyle = '#e4f222';
    g.fillText(ch, cx, CELL * 2.5 + 2);
  });
}

/* ------------------------------------------------------------------ glyph points */

export type GlyphCloud = {
  target: Float32Array;
  normal: Float32Array;
  start: Float32Array;
  seed: Float32Array;
  kind: Float32Array;
  order: Float32Array;
  /** How dark the material under the glyph is (tyre, glass), so it gets denser characters. */
  tone: Float32Array;
  count: number;
};

/** Where the solid car appears first: from the nose back, with a little height mixed in. */
export const orderAt = (x: number, y: number) => clamp01(((CAR.front - x) / (CAR.front - CAR.rear)) * 0.82 + (1 - y / 1.35) * 0.18);

// A small seeded random, so the cloud is the same every visit.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Source = {
  mesh: THREE.Mesh;
  keep?: (p: THREE.Vector3, n: THREE.Vector3) => boolean;
  weight?: number;
  /** Darkness of the surface at a point; `cab` is the cabin's glass coordinates when present. */
  tone?: number | ((p: THREE.Vector3, cab: THREE.Vector2) => number);
};

/** Scatter evenly spaced points over the visible skin of the car. */
export function sampleGlyphCloud(sources: Source[], target: number, root: THREE.Object3D): GlyphCloud {
  const rand = rng(7);
  root.updateMatrixWorld(true);
  const toRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const cand: { p: THREE.Vector3; n: THREE.Vector3; t: number }[] = [];
  const ca = new THREE.Vector2();
  const cb = new THREE.Vector2();
  const cc = new THREE.Vector2();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const na = new THREE.Vector3();
  const nb = new THREE.Vector3();
  const nc = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const over = target * 6;
  // Area of each source, so every square metre gets the same share.
  type Tri = { areas: Float64Array; total: number };
  const tris: Tri[] = [];
  let all = 0;
  for (const s of sources) {
    const g = s.mesh.geometry;
    const pos = g.getAttribute('position');
    const idx = g.getIndex();
    const nTri = idx ? idx.count / 3 : pos.count / 3;
    const areas = new Float64Array(nTri);
    let total = 0;
    for (let t = 0; t < nTri; t++) {
      const i0 = idx ? idx.getX(t * 3) : t * 3;
      const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      a.fromBufferAttribute(pos, i0);
      b.fromBufferAttribute(pos, i1);
      c.fromBufferAttribute(pos, i2);
      total += e1.subVectors(b, a).cross(e2.subVectors(c, a)).length() / 2;
      areas[t] = total;
    }
    tris.push({ areas, total: total * (s.weight ?? 1) });
    all += total * (s.weight ?? 1);
  }
  sources.forEach((s, si) => {
    const g = s.mesh.geometry;
    const pos = g.getAttribute('position');
    const nor = g.getAttribute('normal');
    const cabA = g.getAttribute('aCab') as THREE.BufferAttribute | undefined;
    const idx = g.getIndex();
    const { areas, total } = tris[si];
    const raw = areas[areas.length - 1];
    const n = Math.round((over * total) / all);
    const m = new THREE.Matrix4().multiplyMatrices(toRoot, s.mesh.matrixWorld);
    const nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let k = 0; k < n; k++) {
      const r = rand() * raw;
      let lo = 0;
      let hi = areas.length - 1;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (areas[mid] < r) lo = mid + 1; else hi = mid; }
      const i0 = idx ? idx.getX(lo * 3) : lo * 3;
      const i1 = idx ? idx.getX(lo * 3 + 1) : lo * 3 + 1;
      const i2 = idx ? idx.getX(lo * 3 + 2) : lo * 3 + 2;
      let u = rand();
      let v = rand();
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const w = 1 - u - v;
      a.fromBufferAttribute(pos, i0);
      b.fromBufferAttribute(pos, i1);
      c.fromBufferAttribute(pos, i2);
      na.fromBufferAttribute(nor, i0);
      nb.fromBufferAttribute(nor, i1);
      nc.fromBufferAttribute(nor, i2);
      const p = new THREE.Vector3().addScaledVector(a, w).addScaledVector(b, u).addScaledVector(c, v).applyMatrix4(m);
      const nn = new THREE.Vector3().addScaledVector(na, w).addScaledVector(nb, u).addScaledVector(nc, v).applyMatrix3(nm).normalize();
      if (nn.y < -0.55) continue; // underneath: never seen
      if (s.keep && !s.keep(p, nn)) continue;
      let t = 0;
      if (typeof s.tone === 'number') t = s.tone;
      else if (s.tone) {
        const cab = new THREE.Vector2();
        if (cabA) {
          ca.fromBufferAttribute(cabA, i0);
          cb.fromBufferAttribute(cabA, i1);
          cc.fromBufferAttribute(cabA, i2);
          cab.addScaledVector(ca, w).addScaledVector(cb, u).addScaledVector(cc, v);
        }
        t = s.tone(p, cab);
      }
      cand.push({ p, n: nn, t });
    }
  });
  // Shuffle, then keep points that are not too close to one already kept (an even, calm spread).
  for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); const t = cand[i]; cand[i] = cand[j]; cand[j] = t; }
  const px = new Float32Array(cand.length * 3);
  cand.forEach((q, i) => { px[i * 3] = q.p.x; px[i * 3 + 1] = q.p.y; px[i * 3 + 2] = q.p.z; });
  const thin = (r: number) => {
    const cells = new Map<number, number[]>();
    const kept: number[] = [];
    const r2 = r * r;
    const key = (x: number, y: number, z: number) => (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) | 0;
    for (let i = 0; i < cand.length; i++) {
      const x = px[i * 3];
      const y = px[i * 3 + 1];
      const z = px[i * 3 + 2];
      const cx = Math.floor(x / r);
      const cy = Math.floor(y / r);
      const cz = Math.floor(z / r);
      let ok = true;
      for (let dx = -1; dx <= 1 && ok; dx++) for (let dy = -1; dy <= 1 && ok; dy++) for (let dz = -1; dz <= 1 && ok; dz++) {
        const list = cells.get(key(cx + dx, cy + dy, cz + dz));
        if (!list) continue;
        for (const j of list) {
          const ex = px[j * 3] - x;
          const ey = px[j * 3 + 1] - y;
          const ez = px[j * 3 + 2] - z;
          if (ex * ex + ey * ey + ez * ez < r2) { ok = false; break; }
        }
      }
      if (!ok) continue;
      kept.push(i);
      const k = key(cx, cy, cz);
      const list = cells.get(k);
      if (list) list.push(i); else cells.set(k, [i]);
    }
    return kept;
  };
  // The kept count goes as 1 / r^2, so a few steps land close to the target.
  let r = 0.06;
  let kept = thin(r);
  for (let it = 0; it < 4 && Math.abs(kept.length - target) > target * 0.025; it++) {
    r *= Math.sqrt(kept.length / target);
    kept = thin(r);
  }
  const pick = kept.map((i) => cand[i]);
  const count = pick.length;
  const out: GlyphCloud = {
    target: new Float32Array(count * 3),
    normal: new Float32Array(count * 3),
    start: new Float32Array(count * 3),
    seed: new Float32Array(count * 4),
    kind: new Float32Array(count),
    order: new Float32Array(count),
    tone: new Float32Array(count),
    count,
  };
  pick.forEach((q, i) => {
    out.target.set([q.p.x, q.p.y, q.p.z], i * 3);
    out.normal.set([q.n.x, q.n.y, q.n.z], i * 3);
    // Start: a loose, low cloud around the car, like dust off a workshop floor.
    const ang = rand() * Math.PI * 2;
    const rad = Math.sqrt(rand());
    const sx = q.p.x * 1.1 + Math.cos(ang) * rad * 1.05 + (rand() - 0.5) * 0.4;
    const sz = q.p.z * 1.5 + Math.sin(ang) * rad * 1.1;
    const sy = 0.02 + Math.pow(rand(), 1.8) * 0.95 + q.p.y * 0.2;
    out.start.set([sx, sy, sz], i * 3);
    out.seed.set([rand(), rand(), rand(), rand()], i * 4);
    const r = rand();
    out.kind[i] = r < 0.008 ? 2 : r < 0.04 ? 1 : 0;
    out.order[i] = orderAt(q.p.x, q.p.y);
    out.tone[i] = q.t;
  });
  return out;
}

export function glyphSources(tub: THREE.Mesh, cabin: THREE.Mesh, tyres: THREE.Mesh[], rims: THREE.Mesh[]): Source[] {
  return [
    { mesh: tub, keep: (p) => !underCabin(p.x, p.y, p.z) },
    {
      mesh: cabin,
      keep: (p) => {
        const ty = tubSurfaceY(p.x, p.z);
        return ty < 0 || p.y > ty + 0.004;
      },
      // Same glass layout as the cabin shader, roughly: glass gets denser glyphs.
      tone: (p, c) => {
        const d = c.x;
        const above = c.y;
        const side = d > 0.06 && above > 0.034 && p.x > -1.12 + (p.y - 0.95) * 0.95;
        const ws = d < -0.07 && p.x > CABIN.header && above > 0.022;
        const rg = d < -0.09 && p.x < CABIN.rearHeader && above > 0.03;
        return side || ws || rg ? 0.45 : 0;
      },
    },
    ...tyres.map((mesh) => ({ mesh, weight: 1.35, tone: 0.55, keep: (p: THREE.Vector3) => p.y > 0.04 })),
    ...rims.map((mesh) => ({ mesh, weight: 2.0, tone: 0.18, keep: (_p: THREE.Vector3, n: THREE.Vector3) => Math.abs(n.z) > 0.5 })),
  ];
}

/* ------------------------------------------------------------------ shaders */

export const GLYPH_VERT = /* glsl */ `
uniform float uTime;
uniform float uClock;
uniform float uPx;
uniform float uSize;
uniform vec3 uLight;
uniform float uStill;
uniform float uReveal;
attribute vec3 aNormal;
attribute vec3 aStart;
attribute vec4 aSeed;
attribute float aKind;
attribute float aOrder;
attribute float aTone;
varying float vAlpha;
varying float vGlyph;
varying float vKind;

float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float eInOut(float t) { return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) * 0.5; }

void main() {
  float delay = 0.05 + aOrder * 0.5 + aSeed.x * 0.2;
  float dur = 0.9 + aSeed.y * 0.32;
  float p = clamp((uTime - delay) / dur, 0.0, 1.0);
  float e = eInOut(p);
  float keeper = step(aSeed.w, 0.05);
  float after = max(uTime - delay - dur, 0.0);

  // Before it leaves, each glyph drifts and rises a little, like dust in a shop light.
  float waitT = min(uTime, delay + dur);
  vec3 from = aStart + vec3(sin(uClock * 0.55 + aSeed.z * 6.283) * 0.09, 0.09 * waitT, cos(uClock * 0.47 + aSeed.x * 6.283) * 0.09);
  vec3 to = position + aNormal * 0.012;
  vec3 dir = to - from;
  vec3 side = normalize(cross(dir, vec3(0.0, 1.0, 0.0)) + vec3(1e-4));
  float arc = sin(3.14159 * e);
  vec3 pos = mix(from, to, e) + side * arc * (aSeed.y - 0.5) * 0.8 + vec3(0.0, arc * 0.22 * aSeed.z, 0.0);

  // Once the car is solid, a few glyphs lift off the skin and hover close by.
  float lift = keeper * (1.0 - exp(-after * 0.7));
  pos += aNormal * lift * (0.12 + 0.34 * aSeed.z);
  pos += lift * (1.0 - uStill) * vec3(sin(uClock * 0.6 + aSeed.x * 20.0), sin(uClock * 0.8 + aSeed.y * 20.0), cos(uClock * 0.5 + aSeed.z * 20.0)) * 0.03;

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;

  // Shade with glyphs: light characters where the light falls, denser ones in shade and at the edges.
  vec3 nW = normalize(mat3(modelMatrix) * aNormal);
  vec3 nV = normalize(normalMatrix * aNormal);
  float facing = dot(nV, normalize(-mv.xyz));
  float lum = clamp(dot(nW, uLight) * 0.5 + 0.5, 0.0, 1.0);
  float ink = clamp((1.0 - lum) * 1.25 + pow(1.0 - abs(facing), 2.0) * 0.75 - 0.12 + aTone, 0.0, 1.0);

  float settled = floor(1.0 + ink * 9.99);
  if (aSeed.z > 0.93) settled = 11.0 + floor(hash11(aSeed.x * 91.0) * 2.99);
  float travel = floor(hash11(aSeed.z * 311.0 + floor(uClock * (3.0 + aSeed.y * 4.0) + aSeed.x * 7.0)) * 15.99);
  float hover = floor(hash11(aSeed.x * 57.0 + floor(uClock * 0.45 + aSeed.y * 9.0)) * 13.99);
  // Each glyph hands over to the solid clay as the reveal front passes it.
  float fade = clamp((uReveal * 1.35 - aOrder * 0.85 - 0.1) / 0.3, 0.0, 1.0);
  fade = fade * fade * (3.0 - 2.0 * fade);
  vGlyph = p < 0.9 ? travel : (fade > 0.5 && keeper > 0.5 && uStill < 0.5 ? hover : settled);
  vKind = aKind;

  float appear = smoothstep(0.0, 0.35, uTime - aSeed.x * 0.15);
  float travelA = 0.42 + 0.4 * aSeed.y;
  float settleA = (0.5 + 0.5 * ink) * smoothstep(-0.05, 0.3, facing);
  float a = mix(travelA, settleA, smoothstep(0.6, 1.0, p));
  float tw = uStill > 0.5 ? 0.6 : 0.5 + 0.5 * sin(uClock * (1.0 + aSeed.y * 1.8) + aSeed.z * 40.0);
  float keepA = keeper * (0.12 + 0.5 * tw) * (aKind > 0.5 ? 1.3 : 1.0);
  vAlpha = appear * mix(a, keepA, fade);
  // Solar glyphs and chips are either clearly there or gone: half-faded they look grey.
  if (aKind > 0.5) vAlpha = smoothstep(0.28, 0.36, vAlpha);

  float s = uSize * (0.85 + 0.35 * aSeed.y) * (aKind > 1.5 ? 1.3 : 1.0) * (1.0 + 0.2 * arc);
  gl_PointSize = vAlpha < 0.004 ? 0.0 : clamp(s * uPx / -mv.z, 1.0, 72.0);
}
`;

export const GLYPH_FRAG = /* glsl */ `
uniform sampler2D uAtlas;
uniform float uCols;
uniform float uRows;
uniform vec3 uInk;
varying float vAlpha;
varying float vGlyph;
varying float vKind;
void main() {
  vec2 pc = gl_PointCoord;
  float row = floor(vKind + 0.5);
  vec2 uv = vec2((vGlyph + pc.x) / uCols, 1.0 - (row + pc.y) / uRows);
  vec4 t = texture2D(uAtlas, uv);
  vec4 c = row < 0.5 ? vec4(uInk, t.a) : t;
  c.a *= vAlpha;
  if (c.a < 0.004) discard;
  gl_FragColor = c;
}
`;

export type ClayUniforms = {
  uCarInv: { value: THREE.Matrix4 };
  uReveal: { value: number };
  uInk: { value: THREE.Color };
  uGlass: { value: THREE.Color };
  uTape: { value: THREE.Color };
};

export function makeClayUniforms(): ClayUniforms {
  return {
    uCarInv: { value: new THREE.Matrix4() },
    uReveal: { value: 0 },
    uInk: { value: new THREE.Color('#171717') },
    uGlass: { value: new THREE.Color('#737a83') },
    uTape: { value: new THREE.Color('#55595f') },
  };
}

const NOISE = /* glsl */ `
float clayHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float clayNoise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(clayHash(i), clayHash(i + vec3(1,0,0)), f.x), mix(clayHash(i + vec3(0,1,0)), clayHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(clayHash(i + vec3(0,0,1)), clayHash(i + vec3(1,0,1)), f.x), mix(clayHash(i + vec3(0,1,1)), clayHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float clayOrder(vec3 p) { return clamp((${CAR.front.toFixed(2)} - p.x) / ${(CAR.front - CAR.rear).toFixed(2)} * 0.82 + (1.0 - p.y / 1.35) * 0.18, 0.0, 1.0); }
// Rounded intersection of two signed distances.
float roundI(float a, float b, float r) { vec2 u = max(vec2(r + a, r + b), vec2(0.0)); return min(-r, max(a, b)) + length(u); }
float aaFill(float d) { float w = max(fwidth(d), 1e-5) * 0.8; return 1.0 - smoothstep(-w, w, d); }
`;

// Tape lines on the clay: slim lamps, an intake, door cuts. Grey, like a designer's taped study.
const TUB_FEATURES = /* glsl */ `
{
  vec3 p = vCarPos; vec3 n = normalize(vCarNrm);
  float az = abs(p.z);
  float tape = 0.0;
  // A slim light bar across the nose, a little fuller at the corners where the lamps sit.
  float fr = smoothstep(0.12, 0.4, n.x) * step(1.6, p.x);
  float bar = abs(p.y - (0.574 + 0.012 * az)) - mix(0.0035, 0.011, smoothstep(0.5, 0.66, az));
  tape = max(tape, fr * aaFill(max(bar, az - 0.79)));
  // A low, calm intake.
  float fr2 = smoothstep(0.4, 0.65, n.x) * step(1.8, p.x);
  tape = max(tape, fr2 * aaFill(roundI(az - 0.56, abs(p.y - 0.33) - 0.028, 0.026)) * 0.55);
  // A full-width tail lamp.
  float bk = smoothstep(0.2, 0.45, -n.x) * step(p.x, -1.6);
  tape = max(tape, bk * aaFill(max(az - 0.8, abs(p.y - 0.842) - 0.011)));
  // And a low panel under it, echoing the intake.
  float bk2 = smoothstep(0.4, 0.65, -n.x) * step(p.x, -1.9);
  tape = max(tape, bk2 * aaFill(roundI(az - 0.52, abs(p.y - 0.5) - 0.028, 0.026)) * 0.5);
  // Door cuts and a flush handle, on the sides.
  float sd = smoothstep(0.45, 0.7, abs(n.z)) * step(p.y, 0.87) * step(0.24, p.y);
  float cut = 0.0;
  cut = max(cut, aaFill(abs(p.x - (${CAR.door.front.toFixed(3)} + 0.02 - 0.12 * (p.y - 0.3))) - 0.0035));
  cut = max(cut, aaFill(abs(p.x - (${CAR.door.rear.toFixed(3)} - 0.04 + 0.1 * (p.y - 0.3))) - 0.0035));
  tape = max(tape, sd * cut * 0.55);
  tape = max(tape, sd * aaFill(roundI(abs(p.x + 0.44) - 0.075, abs(p.y - 0.785) - 0.009, 0.008)) * 0.6);
  diffuseColor.rgb = mix(diffuseColor.rgb, uTape, tape);
  clayGlass = tape * 0.5;
  // Inside the wheel arches: dark, like the liner.
  for (int i = 0; i < 2; i++) {
    float dx = p.x - (i == 0 ? ${CAR.axleF.toFixed(3)} : ${CAR.axleR.toFixed(3)});
    float top = ${CAR.wheelR.toFixed(3)} + sqrt(max(${(CAR.archR * CAR.archR).toFixed(5)} - dx * dx, 0.0));
    float inArch = step(abs(dx), ${(CAR.archR + 0.006).toFixed(3)}) * step(p.y, top + 0.006) * step(abs(n.z), 0.8);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.028), inArch);
    clayGlass = mix(clayGlass, -1.0, inArch);
  }
}
`;

// Glass on the cabin: side windows, windshield and rear glass, each with soft rounded corners.
const CABIN_FEATURES = /* glsl */ `
{
  vec3 p = vCarPos;
  float d = vCab.x;
  float above = vCab.y;
  // Side window: below the roof rail, above the belt, ahead of a forward-leaning rear edge.
  float xc = -1.12 + (p.y - 0.95) * 0.95;
  float s1 = roundI(0.06 - d, 0.034 - above, 0.012);
  float side = roundI(s1, xc - p.x, 0.07);
  float bp = abs(p.x - (-0.2 + (p.y - 0.95) * 0.32)) - 0.018;
  side = max(side, -bp);
  // Windshield and rear glass on the top surface.
  float ws = roundI(roundI(d + 0.07, ${CABIN.header.toFixed(3)} - p.x, 0.06), 0.022 - above, 0.02);
  float rg = roundI(roundI(d + 0.09, p.x - (${CABIN.rearHeader.toFixed(3)}), 0.07), 0.03 - above, 0.03);
  float g = max(aaFill(side), max(aaFill(ws), aaFill(rg)));
  diffuseColor.rgb = mix(diffuseColor.rgb, uGlass, g);
  clayGlass = g;
}
`;

/**
 * Teach a standard three.js material the clay tricks: it dissolves in from the nose as `uReveal`
 * goes 0 to 1 (with a faint ink edge), and optionally draws tape lines or glass.
 */
export function patchClay(mat: THREE.MeshStandardMaterial, u: ClayUniforms, kind: 'tub' | 'cabin' | 'plain', glassRough = 0.14) {
  mat.customProgramCacheKey = () => `clay-${kind}`;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
uniform mat4 uCarInv;
varying vec3 vCarPos;
varying vec3 vCarNrm;
${kind === 'cabin' ? 'attribute vec2 aCab;\nvarying vec2 vCab;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
mat4 clayM = uCarInv * modelMatrix;
vCarPos = (clayM * vec4(transformed, 1.0)).xyz;
vCarNrm = mat3(clayM) * objectNormal;
${kind === 'cabin' ? 'vCab = aCab;' : ''}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uReveal;
uniform vec3 uInk;
uniform vec3 uGlass;
uniform vec3 uTape;
varying vec3 vCarPos;
varying vec3 vCarNrm;
${kind === 'cabin' ? 'varying vec2 vCab;' : ''}
${NOISE}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
float clayEdge = uReveal * 1.08 - (clayOrder(vCarPos) * 0.8 + (clayNoise(vCarPos * 11.0) * 0.55 + clayNoise(vCarPos * 37.0) * 0.45) * 0.14);
if (clayEdge < 0.0) discard;
float clayGlass = 0.0;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
${kind === 'tub' ? TUB_FEATURES : kind === 'cabin' ? CABIN_FEATURES : ''}
diffuseColor.rgb = mix(mix(diffuseColor.rgb, uInk, 0.38), diffuseColor.rgb, smoothstep(0.0, 0.012, clayEdge));`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = clayGlass < 0.0 ? 0.95 : mix(roughnessFactor, ${glassRough.toFixed(3)}, clayGlass);`);
  };
}
