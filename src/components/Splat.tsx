// The 3D view: a Gaussian splat Ato builds from the capture photos.
// Loaded a moment after the page opens, because three.js and Spark are large.
// It only draws while it is the slide in the middle of the gallery.

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SparkRenderer, SplatMesh } from '@sparkjsdev/spark';
import { RotateCcw } from 'lucide-react';
import { BMW, PINS_3D } from '../data/bmw';
import { PinDot, type PinApi } from './Pins';

const START = { az: 140, el: 1.5, dist: 6.8 };
const IDS = BMW.findings.map((f) => f.id).filter((id) => PINS_3D[id]);

type Props = {
  live: boolean;
  showPins: boolean;
  api: PinApi;
  /** Scroll-wheel moves that are not a pinch go back to the page and the ring. */
  onWheelPass: (e: WheelEvent) => void;
  onReady: () => void;
};

export default function Splat({ live, showPins, api, onWheelPass, onReady }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pinEls = useRef<Record<string, HTMLDivElement | null>>({});
  const liveRef = useRef(live);
  const controlsRef = useRef<OrbitControls | null>(null);
  const touched = useRef(false);
  const reset = useRef<() => void>(() => {});
  const passRef = useRef(onWheelPass);
  passRef.current = onWheelPass;
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [moved, setMoved] = useState(false);
  // Pin cards only open on the 3D car while it is the card in the middle.
  const pinApi: PinApi = live && showPins ? api : { ...api, active: null, hover: null };

  useEffect(() => {
    liveRef.current = live;
    const c = controlsRef.current;
    if (c) { c.enabled = live; c.autoRotate = live && !touched.current; }
  }, [live]);

  useEffect(() => {
    const el = wrap.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#f2f2f2');
    const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 100);
    const controls = new OrbitControls(camera, renderer.domElement);
    controlsRef.current = controls;
    // Let a finger scroll the page up and down; sideways turns the car.
    renderer.domElement.style.touchAction = 'pan-y';
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 2.6;
    controls.maxDistance = 10;
    controls.minPolarAngle = 0.5;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.autoRotateSpeed = 0.6;
    controls.enabled = liveRef.current;
    controls.autoRotate = liveRef.current;
    const place = () => {
      const a = (START.az * Math.PI) / 180;
      camera.position.set(Math.sin(a) * START.dist, START.el, Math.cos(a) * START.dist);
      controls.target.set(0, 0.6, 0);
      controls.update();
    };
    controls.addEventListener('start', () => { touched.current = true; controls.autoRotate = false; setMoved(true); });
    place();
    reset.current = () => { place(); touched.current = false; controls.autoRotate = liveRef.current; setMoved(false); };

    // Only a pinch (ctrl + wheel) zooms. Any other wheel scrolls the page or moves the ring.
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey && liveRef.current) return;
      e.stopPropagation();
      passRef.current(e);
    };
    el.addEventListener('wheel', wheel, { capture: true, passive: false });

    const spark = new SparkRenderer({ renderer });
    scene.add(spark);
    const mesh = new SplatMesh({
      url: '/lot/bmw.spz',
      onProgress: (e) => { if (e.total) setProgress(e.loaded / e.total); },
    });
    scene.add(mesh);
    mesh.initialized.then(() => { setReady(true); onReady(); }, () => setFailed(true));

    const size = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);

    const v = new THREE.Vector3();
    const out = new THREE.Vector3();
    const toCam = new THREE.Vector3();
    let drawn = 0;
    renderer.setAnimationLoop(() => {
      // Off to the side, or covered by the bid editor: draw a few frames so it looks right, then rest.
      const resting = !liveRef.current || document.documentElement.classList.contains('bar-open');
      if (resting) { if (drawn > 2) return; drawn++; } else drawn = 0;
      controls.update();
      renderer.render(scene, camera);
      const w = el.clientWidth;
      const h = el.clientHeight;
      for (const id of IDS) {
        const pin = pinEls.current[id];
        if (!pin) continue;
        const [x, y, z] = PINS_3D[id];
        // Hide pins on the far side of the car.
        out.set(x / 2.4, (y - 0.6) / 1.4, z / 0.9).normalize();
        toCam.set(camera.position.x - x, camera.position.y - y, camera.position.z - z).normalize();
        const facing = out.dot(toCam) > -0.12;
        v.set(x, y, z).project(camera);
        const px = ((v.x + 1) / 2) * w;
        const py = ((1 - v.y) / 2) * h;
        pin.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
        pin.style.opacity = facing && v.z < 1 ? '1' : '0';
        pin.style.pointerEvents = facing ? 'auto' : 'none';
        pin.dataset.h = w < 500 ? (px < w * 0.36 ? 'l' : px > w * 0.64 ? 'r' : 'c') : px > w * 0.56 ? 'r' : 'l';
        pin.dataset.v = w < 500 || py < h * 0.46 ? 'b' : 't';
      }
    });

    return () => {
      renderer.setAnimationLoop(null);
      el.removeEventListener('wheel', wheel, { capture: true });
      ro.disconnect();
      controls.dispose();
      controlsRef.current = null;
      mesh.dispose();
      renderer.dispose();
    };
  }, [onReady]);

  return (
    <div className={`splat ${ready ? 'is-ready' : ''}`} ref={wrap} data-orbit={live && ready ? 'on' : undefined}>
      <canvas ref={canvas} />
      {ready && (
        <div className={`pins pins-3d ${showPins && live ? '' : 'is-hidden'}`}>
          {IDS.map((id) => (
            <PinDot key={id} id={id} api={pinApi} h="l" v="t" refFn={(n) => { pinEls.current[id] = n; }} />
          ))}
        </div>
      )}
      <div className="card-chip">
        {failed ? <span className="glass-note">This browser can’t show 3D</span>
          : !ready ? <span className="glass-note"><span className="mini-ring" style={{ ['--p' as string]: progress }} /> Building 3D · {Math.round(progress * 100)}%</span>
            : moved ? <button type="button" className="glass-note as-btn" onClick={() => reset.current()}><RotateCcw size={13} /> Reset view</button>
              : <span className="glass-note">Drag to turn · pinch to zoom</span>}
      </div>
    </div>
  );
}
