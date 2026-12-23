// The 3D view: a Gaussian splat built from the capture photos.
// Loaded only when someone opens the 3D tab, because three.js and Spark are large.

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SparkRenderer, SplatMesh } from '@sparkjsdev/spark';
import { RotateCcw } from 'lucide-react';
import { FINDINGS, PINS_3D, findingById } from '../data/lot';
import { SeverityDot } from './Bits';

const START = { az: 140, el: 1.5, dist: 6.8 };

export default function Splat({ active, onPin, showPins }: { active: string | null; onPin: (id: string) => void; showPins: boolean }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pinEls = useRef<Record<string, HTMLButtonElement | null>>({});
  const reset = useRef<() => void>(() => {});
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [moved, setMoved] = useState(false);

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
    scene.background = new THREE.Color('#eeede9');
    const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 100);
    const place = () => {
      const a = (START.az * Math.PI) / 180;
      camera.position.set(Math.sin(a) * START.dist, START.el, Math.cos(a) * START.dist);
      controls.target.set(0, 0.6, 0);
      controls.update();
    };
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 2.6;
    controls.maxDistance = 10;
    controls.minPolarAngle = 0.12;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.7;
    controls.addEventListener('start', () => { controls.autoRotate = false; setMoved(true); });
    place();
    reset.current = () => { place(); controls.autoRotate = true; setMoved(false); };

    const spark = new SparkRenderer({ renderer });
    scene.add(spark);
    const mesh = new SplatMesh({
      url: '/lot/bmw.spz',
      onProgress: (e) => { if (e.total) setProgress(e.loaded / e.total); },
    });
    scene.add(mesh);
    mesh.initialized.then(() => setReady(true), () => setFailed(true));

    const size = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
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
    const ids = FINDINGS.map((f) => f.id).filter((id) => PINS_3D[id]);
    renderer.setAnimationLoop(() => {
      controls.update();
      renderer.render(scene, camera);
      const w = el.clientWidth;
      const h = el.clientHeight;
      for (const id of ids) {
        const pin = pinEls.current[id];
        if (!pin) continue;
        const [x, y, z] = PINS_3D[id];
        // Hide pins on the far side of the car.
        out.set(x / 2.4, (y - 0.6) / 1.4, z / 0.9).normalize();
        toCam.set(camera.position.x - x, camera.position.y - y, camera.position.z - z).normalize();
        const facing = out.dot(toCam) > -0.12;
        v.set(x, y, z).project(camera);
        pin.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -50%)`;
        pin.style.opacity = facing && v.z < 1 ? '1' : '0';
        pin.style.pointerEvents = facing ? 'auto' : 'none';
      }
    });

    return () => {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      controls.dispose();
      mesh.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="splat" ref={wrap}>
      <canvas ref={canvas} />
      {showPins && ready && (
        <div className="pins pins-3d">
          {FINDINGS.filter((f) => PINS_3D[f.id]).map((f) => (
            <button key={f.id} ref={(n) => { pinEls.current[f.id] = n; }} type="button" className={`pin ${active === f.id ? 'on' : ''}`} onClick={() => onPin(f.id)} aria-label={`${f.no}. ${findingById(f.id)?.title}`}>
              <SeverityDot severity={f.severity} no={f.no} />
            </button>
          ))}
        </div>
      )}
      {!ready && !failed && (
        <div className="splat-loading">
          <div className="ring" style={{ ['--p' as string]: progress }} />
          <span>Loading the 3D model · {Math.round(progress * 100)}%</span>
        </div>
      )}
      {failed && <div className="splat-loading"><span>This browser can’t show the 3D model. Try the 360° view.</span></div>}
      {ready && (
        <div className="stage-hint">
          {moved ? <button type="button" className="glass-btn" onClick={() => reset.current()}><RotateCcw size={14} /> Reset view</button> : <span className="glass-note">Drag to turn · pinch or scroll to zoom</span>}
        </div>
      )}
    </div>
  );
}
