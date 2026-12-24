// The sign-in car: a matte white clay model that forms out of drifting ASCII glyphs, then turns
// slowly on a white floor. Drag sideways to turn it. Transparent background, so it sits on the page.
// It only draws while it is on screen and the tab is open, and it skips the show for reduced motion.

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import {
  ATLAS_ROWS, CAR, GLYPHS, GLYPH_FRAG, GLYPH_VERT,
  buildArchLiner, buildCabin, buildTub, buildWheelParts, drawGlyphAtlas, easeInOut, easeOut,
  glyphSources, makeClayUniforms, makeShadowTexture, makeStudio, patchClay, sampleGlyphCloud, tubSideZ, wheelCentres,
} from '../lib/clay';

export type ClaySticker = {
  /** An image: an SVG data URL or a PNG. */
  url: string;
  /** Which side of the car, as the driver sees it. */
  side: 'left' | 'right';
  /** 0 is the front edge of the door area, 1 the rear edge. */
  x: number;
  /** 0 is the window line, 1 the sill. */
  y: number;
  /** Width as a share of the door height (0.5 is half as wide as the door is tall). */
  size: number;
  /** Degrees, clockwise. */
  rot?: number;
};

type Props = {
  className?: string;
  /** Start the glyph morph. Until it is true nothing is drawn. */
  play?: boolean;
  stickers?: ClaySticker[];
  /** Called once the car has formed (right away with reduced motion, or if 3D is not available). */
  onReady?: () => void;
};

type Api = { play: () => void; stickers: (list: ClaySticker[]) => void };

/** One turn every 26 seconds. */
const SPIN = (Math.PI * 2) / 26;
/** Three-quarter front: the nose points left and a little toward you. */
const HERO_YAW = Math.PI + 0.6;
const CAM_EL = 0.21;
const FOV = 24;
const TARGET_Y = 0.55;
const MORPH_DONE = 3.3;
const GLYPH_COUNT = 4200;

export function ClayCar({ className, play = true, stickers, onReady }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const readyRef = useRef(onReady);
  const playRef = useRef(play);
  const [failed, setFailed] = useState(false);

  useEffect(() => { readyRef.current = onReady; }, [onReady]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    let readyFired = false;
    const fireReady = () => { if (!readyFired) { readyFired = true; readyRef.current?.(); } };

    // Check quietly first: three.js logs an error of its own when it cannot get a context.
    const probe = document.createElement('canvas');
    let gl: RenderingContext | null = null;
    try { gl = probe.getContext('webgl2') ?? probe.getContext('webgl'); } catch { gl = null; }
    (gl as WebGLRenderingContext | null)?.getExtension('WEBGL_lose_context')?.loseContext();
    if (!gl) {
      setFailed(true);
      fireReady();
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab;outline:none';
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
      if (!renderer.getContext()) throw new Error('no webgl');
    } catch {
      setFailed(true);
      fireReady();
      return;
    }
    el.appendChild(canvas);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);

    // Soft studio light: a small photo studio baked for reflections, one key light from above.
    const pmrem = new THREE.PMREMGenerator(renderer);
    const studio = makeStudio();
    const envRT = pmrem.fromScene(studio.scene, 0.03);
    studio.dispose();
    scene.environment = envRT.texture;
    const key = new THREE.DirectionalLight(0xffffff, 0.9);
    key.position.set(1.5, 6, 3);
    scene.add(key);

    const stage = new THREE.Group();
    scene.add(stage);
    const u = makeClayUniforms();

    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];
    const texs: THREE.Texture[] = [];
    const keepGeo = <T extends THREE.BufferGeometry>(g: T) => { geos.push(g); return g; };
    const keepMat = <T extends THREE.Material>(m: T) => { mats.push(m); return m; };

    const clay = keepMat(new THREE.MeshPhysicalMaterial({ color: '#ebebea', roughness: 0.6, metalness: 0, clearcoat: 0.16, clearcoatRoughness: 0.5 }));
    const cabinMat = keepMat(new THREE.MeshPhysicalMaterial({ color: '#ebebea', roughness: 0.6, metalness: 0, clearcoat: 0.3, clearcoatRoughness: 0.3 }));
    const rimMat = keepMat(new THREE.MeshStandardMaterial({ color: '#a3a6ab', roughness: 0.42, metalness: 0.12 }));
    const tyreMat = keepMat(new THREE.MeshStandardMaterial({ color: '#3a3b3f', roughness: 0.9 }));
    const barrelMat = keepMat(new THREE.MeshStandardMaterial({ color: '#4a4c50', roughness: 0.75 }));
    const linerMat = keepMat(new THREE.MeshStandardMaterial({ color: '#2e2f32', roughness: 0.95, side: THREE.DoubleSide }));
    patchClay(clay, u, 'tub');
    patchClay(cabinMat, u, 'cabin');
    for (const m of [rimMat, tyreMat, barrelMat, linerMat]) patchClay(m, u, 'plain');

    const tub = new THREE.Mesh(keepGeo(buildTub()), clay);
    const cabin = new THREE.Mesh(keepGeo(buildCabin()), cabinMat);
    stage.add(tub, cabin);
    const parts = buildWheelParts();
    for (const g of Object.values(parts)) keepGeo(g);
    const tyres: THREE.Mesh[] = [];
    const rims: THREE.Mesh[] = [];
    for (const [x, y, z] of wheelCentres()) {
      const w = new THREE.Group();
      w.position.set(x, y, z);
      if (z < 0) w.rotation.y = Math.PI;
      const tyre = new THREE.Mesh(parts.tyre, tyreMat);
      const rim = new THREE.Mesh(parts.rim, rimMat);
      w.add(tyre, rim, new THREE.Mesh(parts.cap, rimMat), new THREE.Mesh(parts.barrel, barrelMat));
      // Each wheel sits at its own turn, so the spokes don't line up like a pattern.
      w.children.forEach((c) => { c.rotation.z = x * 1.7 + z; });
      stage.add(w);
      tyres.push(tyre);
      rims.push(rim);
    }
    const liner = keepGeo(buildArchLiner());
    for (const ax of [CAR.axleF, CAR.axleR]) {
      const m = new THREE.Mesh(liner, linerMat);
      m.position.set(ax, CAR.wheelR, 0);
      stage.add(m);
    }

    // Contact shadow on the floor, turning with the car.
    const sh = makeShadowTexture();
    let shadowMat: THREE.MeshBasicMaterial | null = null;
    if (sh) {
      texs.push(sh.texture);
      shadowMat = keepMat(new THREE.MeshBasicMaterial({ map: sh.texture, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }));
      const plane = new THREE.Mesh(keepGeo(new THREE.PlaneGeometry(sh.width, sh.depth)), shadowMat);
      plane.rotation.x = -Math.PI / 2;
      plane.position.y = 0.002;
      plane.renderOrder = -1;
      stage.add(plane);
    }

    // The glyphs.
    const cloud = sampleGlyphCloud(glyphSources(tub, cabin, tyres, rims), GLYPH_COUNT, stage);
    const pg = keepGeo(new THREE.BufferGeometry());
    pg.setAttribute('position', new THREE.BufferAttribute(cloud.target, 3));
    pg.setAttribute('aNormal', new THREE.BufferAttribute(cloud.normal, 3));
    pg.setAttribute('aStart', new THREE.BufferAttribute(cloud.start, 3));
    pg.setAttribute('aSeed', new THREE.BufferAttribute(cloud.seed, 4));
    pg.setAttribute('aKind', new THREE.BufferAttribute(cloud.kind, 1));
    pg.setAttribute('aOrder', new THREE.BufferAttribute(cloud.order, 1));
    pg.setAttribute('aTone', new THREE.BufferAttribute(cloud.tone, 1));
    const atlasCanvas = document.createElement('canvas');
    drawGlyphAtlas(atlasCanvas);
    const atlas = new THREE.CanvasTexture(atlasCanvas);
    atlas.colorSpace = THREE.NoColorSpace;
    atlas.minFilter = THREE.LinearMipmapLinearFilter;
    texs.push(atlas);
    let alive = true;
    // Redraw the atlas once the brand's mono font is in.
    document.fonts?.load('600 40px "Geist Mono Variable"').then(() => {
      if (!alive) return;
      drawGlyphAtlas(atlasCanvas);
      atlas.needsUpdate = true;
      dirty = true;
    }, () => {});
    const glyphU = {
      uTime: { value: 0 },
      uClock: { value: 0 },
      uPx: { value: 1000 },
      uSize: { value: 0.06 },
      uLight: { value: new THREE.Vector3(0.35, 1, 0.55).normalize() },
      uStill: { value: reduced ? 1 : 0 },
      uReveal: u.uReveal,
      uAtlas: { value: atlas },
      uCols: { value: GLYPHS.length },
      uRows: { value: ATLAS_ROWS },
      uInk: { value: new THREE.Vector3(0x17 / 255, 0x17 / 255, 0x17 / 255) },
    };
    const glyphMat = keepMat(new THREE.ShaderMaterial({
      uniforms: glyphU, vertexShader: GLYPH_VERT, fragmentShader: GLYPH_FRAG,
      transparent: true, depthWrite: false, depthTest: true,
    }));
    const points = new THREE.Points(pg, glyphMat);
    points.frustumCulled = false;
    points.renderOrder = 2;
    stage.add(points);

    // Stickers: decals on the door skin, fading in once the car is solid.
    type Decal = { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; tex: THREE.Texture };
    let decals: Decal[] = [];
    let stickerJob = 0;
    const clearDecals = () => {
      for (const d of decals) { stage.remove(d.mesh); d.mesh.geometry.dispose(); d.mat.dispose(); d.tex.dispose(); }
      decals = [];
    };
    const placeStickers = (list: ClaySticker[]) => {
      const job = ++stickerJob;
      clearDecals();
      dirty = true;
      for (const s of list) {
        const img = new Image();
        if (/^https?:/i.test(s.url)) img.crossOrigin = 'anonymous';
        img.decoding = 'async';
        img.onload = () => {
          if (!alive || job !== stickerJob) return;
          const iw = img.naturalWidth || 512;
          const ih = img.naturalHeight || 512;
          const k = 512 / Math.max(iw, ih);
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(iw * k));
          c.height = Math.max(1, Math.round(ih * k));
          const g = c.getContext('2d');
          if (!g) return;
          g.drawImage(img, 0, 0, c.width, c.height);
          const tex = new THREE.CanvasTexture(c);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
          const d = CAR.door;
          const clamp = (v: number) => Math.min(1, Math.max(0, v));
          const x = d.front + (d.rear - d.front) * clamp(s.x);
          const y = d.top + (d.bottom - d.top) * clamp(s.y);
          const sign = s.side === 'left' ? -1 : 1;
          const z = tubSideZ(x, y) * sign;
          const wide = Math.max(0.02, s.size) * (d.top - d.bottom);
          const tall = (wide * c.height) / c.width;
          // Decals are built in world space: do it with the car facing straight, then put it back.
          const yaw = stage.rotation.y;
          stage.rotation.y = 0;
          stage.updateMatrixWorld(true);
          const geo = new DecalGeometry(tub, new THREE.Vector3(x, y, z), new THREE.Euler(0, s.side === 'left' ? Math.PI : 0, (-(s.rot ?? 0) * Math.PI) / 180), new THREE.Vector3(wide, tall, 0.3));
          stage.rotation.y = yaw;
          stage.updateMatrixWorld(true);
          // A touch of glow from the sticker itself keeps the brand colours true under the studio light.
          const mat = new THREE.MeshStandardMaterial({
            map: tex, emissiveMap: tex, emissive: new THREE.Color(0.42, 0.42, 0.42),
            transparent: true, depthWrite: false, roughness: 0.45, metalness: 0,
            polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, opacity: 0,
          });
          const mesh = new THREE.Mesh(geo, mat);
          mesh.renderOrder = 1;
          stage.add(mesh);
          decals.push({ mesh, mat, tex });
          dirty = true;
        };
        img.src = s.url;
      }
    };

    // Camera fit: the car fills about 80% of the width at the hero angle, and never overflows side-on.
    const hull: THREE.Vector3[] = [];
    {
      const p = tub.geometry.getAttribute('position');
      for (let i = 0; i < p.count; i += 7) hull.push(new THREE.Vector3().fromBufferAttribute(p, i));
      const c = cabin.geometry.getAttribute('position');
      for (let i = 0; i < c.count; i += 7) hull.push(new THREE.Vector3().fromBufferAttribute(c, i));
    }
    const camDir = new THREE.Vector3(0, Math.sin(CAM_EL), Math.cos(CAM_EL));
    const target = new THREE.Vector3(0, TARGET_Y, 0);
    let dist = 10;
    let shiftX = 0;
    let shiftY = 0;
    const tmp = new THREE.Vector3();
    const rotY = new THREE.Matrix4();
    const extents = (yaw: number, d: number) => {
      camera.position.copy(target).addScaledVector(camDir, d);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();
      rotY.makeRotationY(yaw);
      let x0 = Infinity; let x1 = -Infinity; let y0 = Infinity; let y1 = -Infinity;
      for (const h of hull) {
        tmp.copy(h).applyMatrix4(rotY).project(camera);
        x0 = Math.min(x0, tmp.x); x1 = Math.max(x1, tmp.x); y0 = Math.min(y0, tmp.y); y1 = Math.max(y1, tmp.y);
      }
      return { x0, x1, y0, y1 };
    };
    const fit = () => {
      let d = 10;
      for (let i = 0; i < 4; i++) {
        const a = extents(HERO_YAW, d);
        const b = extents(HERO_YAW + 0.95, d);
        const need = Math.max((a.x1 - a.x0) / 2 / 0.8, (b.x1 - b.x0) / 2 / 0.9, (a.y1 - a.y0) / 2 / 0.62);
        d *= need;
      }
      dist = d;
      const e = extents(HERO_YAW, d);
      // Half way between centring the car at the hero angle and centring the turntable axis.
      shiftX = ((e.x0 + e.x1) / 2) * 0.5;
      // Sit the car a touch below the middle, leaving air above the roof.
      shiftY = (e.y0 + e.y1) / 2 + 0.06;
    };
    const applyCamera = (bob: number) => {
      camera.position.copy(target).addScaledVector(camDir, dist);
      camera.position.y += bob;
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      camera.projectionMatrix.elements[8] += shiftX;
      camera.projectionMatrix.elements[9] += shiftY;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    };

    let dirty = true;
    const size = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      fit();
      const buf = renderer.getDrawingBufferSize(new THREE.Vector2());
      glyphU.uPx.value = buf.y / (2 * Math.tan(THREE.MathUtils.degToRad(FOV) / 2));
      dirty = true;
      wake();
    };

    // Turning: auto spin plus drag with eased inertia.
    let yaw = HERO_YAW - (reduced ? 0 : 0.36);
    let vel = 0;
    let dragging = false;
    let dragId = -1;
    let lastX = 0;
    let lastT = 0;
    let dragVel = 0;
    let pending = 0;
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || dragging) return;
      dragging = true;
      dragId = e.pointerId;
      lastX = e.clientX;
      lastT = performance.now();
      dragVel = 0;
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
      wake();
    };
    const move = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== dragId) return;
      const now = performance.now();
      const dx = e.clientX - lastX;
      const per = (Math.PI * 1.25) / Math.max(320, el.clientWidth);
      const da = dx * per;
      pending += da;
      const dt = Math.max(1, now - lastT) / 1000;
      dragVel = dragVel * 0.6 + (da / dt) * 0.4;
      lastX = e.clientX;
      lastT = now;
      dirty = true;
      wake();
    };
    const up = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== dragId) return;
      dragging = false;
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
      canvas.style.cursor = 'grab';
      // A flick that ended a while ago carries no speed.
      const idle = (performance.now() - lastT) / 1000;
      vel = THREE.MathUtils.clamp(dragVel * 0.8 * Math.exp(-idle * 8), -3, 3);
      wake();
    };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);

    // Clocks: the morph clock only runs while playing and drawn, so nothing is missed off screen.
    let started = false;
    let morphT = 0;
    let clock = 0;
    let last = -1;
    let visible = true;
    let shown = !document.hidden;
    let looping = false;

    const frame = (now: number) => {
      const dt = last < 0 ? 1 / 60 : Math.min((now - last) / 1000, 1 / 20);
      last = now;
      const moving = !reduced && started;
      if (moving) clock += dt;
      if (started) morphT = reduced ? 99 : morphT + dt;

      // Spin: eased in during the morph, then steady. Drag takes over and lets go softly.
      if (dragging) {
        yaw += pending;
        vel = 0;
      } else {
        const auto = moving ? SPIN * easeInOut(morphT / 3) : 0;
        vel += (auto - vel) * (1 - Math.exp(-dt / 0.6));
        yaw += vel * dt;
      }
      pending = 0;
      stage.rotation.y = yaw;
      stage.updateMatrixWorld(true);
      u.uCarInv.value.copy(stage.matrixWorld).invert();

      const reveal = started ? (reduced ? 1 : easeInOut((morphT - 1.45) / 1.4)) : 0;
      u.uReveal.value = reveal;
      glyphU.uTime.value = started ? morphT : -10;
      glyphU.uClock.value = clock;
      if (shadowMat) shadowMat.opacity = started ? (reduced ? 1 : 0.3 * easeInOut((morphT - 0.5) / 1.3) + 0.7 * reveal) : 0;
      const stickerA = started ? (reduced ? 1 : easeOut((morphT - 2.45) / 0.9)) : 0;
      for (const d of decals) d.mat.opacity = stickerA;
      points.visible = started;
      tub.visible = cabin.visible = reveal > 0;
      applyCamera(moving ? Math.sin(clock * ((Math.PI * 2) / 9)) * 0.028 : 0);
      renderer.render(scene, camera);
      dirty = false;

      if (started && (reduced || morphT > MORPH_DONE)) fireReady();
      // With nothing moving (reduced motion, or not started), rest until something changes.
      const busy = moving || dragging || Math.abs(vel) > 1e-4;
      if (!busy) stop();
    };
    const run = () => { if (dirty || started) frame(performance.now()); };
    function wake() {
      if (looping || !visible || !shown) return;
      looping = true;
      last = -1;
      renderer.setAnimationLoop(frame);
    }
    function stop() {
      if (!looping) return;
      looping = false;
      renderer.setAnimationLoop(null);
    }

    const ro = new ResizeObserver(() => { size(); if (!looping) run(); });
    ro.observe(el);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake(); else stop();
    });
    io.observe(el);
    const vis = () => {
      shown = !document.hidden;
      if (shown) wake(); else stop();
    };
    document.addEventListener('visibilitychange', vis);

    api.current = {
      play: () => {
        if (started) return;
        started = true;
        morphT = 0;
        dirty = true;
        wake();
      },
      stickers: placeStickers,
    };
    size();
    if (playRef.current) api.current.play();
    else run();

    return () => {
      alive = false;
      api.current = null;
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', vis);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      clearDecals();
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      for (const t of texs) t.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    };
  }, []);

  useEffect(() => {
    playRef.current = play;
    if (play) api.current?.play();
  }, [play]);

  const stickerKey = JSON.stringify(stickers ?? []);
  useEffect(() => {
    api.current?.stickers(JSON.parse(stickerKey) as ClaySticker[]);
  }, [stickerKey]);

  return <div ref={wrap} className={className} data-claycar={failed ? 'off' : 'on'} aria-hidden="true" style={{ position: 'relative', width: '100%', height: '100%' }} />;
}

export default ClayCar;
