'use client';
// 3D presentation of a product: a still preview for the card (all cards share ONE renderer, so phones
// never run out of WebGL contexts) and a full viewer you can turn, opened from the card.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type * as THREE_NS from 'three';
import { MODELS } from './models';

type Three = typeof THREE_NS;
let threeP: Promise<{ T: Three; Room: typeof import('three/examples/jsm/environments/RoomEnvironment.js').RoomEnvironment; Orbit: typeof import('three/examples/jsm/controls/OrbitControls.js').OrbitControls }> | null = null;
const loadThree = () => (threeP ??= Promise.all([
  import('three'),
  import('three/examples/jsm/environments/RoomEnvironment.js'),
  import('three/examples/jsm/controls/OrbitControls.js'),
]).then(([T, R, O]) => ({ T, Room: R.RoomEnvironment, Orbit: O.OrbitControls })));

// soft round shadow under the object
function shadowTexture(T: Three) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d')!; const g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}

function stage(T: Three, Room: any, renderer: THREE_NS.WebGLRenderer, name: string) {
  const scene = new T.Scene();
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(new Room(), 0.04).texture; pm.dispose();
  const key = new T.DirectionalLight(0xffffff, 1.6); key.position.set(1, 2, 1.5); scene.add(key);
  const obj = MODELS[name].build(); scene.add(obj);
  const bb = new T.Box3().setFromObject(obj), size = bb.getSize(new T.Vector3()), mid = bb.getCenter(new T.Vector3());
  const r = size.length() / 2;
  const sh = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: shadowTexture(T), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.scale.set(size.x * 1.6, size.z * 1.6, 1); sh.position.set(mid.x, bb.min.y + 0.05, mid.z); scene.add(sh);
  const cam = new T.PerspectiveCamera(30, 1, r / 50, r * 50);
  const dir = new T.Vector3(1.1, 0.75, 1.5).normalize();
  cam.position.copy(mid).addScaledVector(dir, (r / Math.sin((30 * Math.PI) / 360)) * 1.05); cam.lookAt(mid);
  // distance that fits the whole object for the current aspect (portrait phones need more)
  const frame = () => {
    const v = (cam.fov * Math.PI) / 180, h = 2 * Math.atan(Math.tan(v / 2) * cam.aspect);
    const d = cam.position.clone().sub(mid).normalize();
    cam.position.copy(mid).addScaledVector(d, (r / Math.sin(Math.min(v, h) / 2)) * 1.05); cam.lookAt(mid);
  };
  return { scene, cam, mid, frame };
}

// ---- card preview: one shared renderer, previews made one after another ----
let shared: THREE_NS.WebGLRenderer | null = null;
const cache = new Map<string, string>();
let queue: Promise<unknown> = Promise.resolve();
function preview(name: string): Promise<string> {
  if (cache.has(name)) return Promise.resolve(cache.get(name)!);
  const job = queue.then(async () => {
    const { T, Room } = await loadThree();
    if (!shared) {
      shared = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      shared.setSize(480, 480, false); shared.toneMapping = T.ACESFilmicToneMapping; shared.outputColorSpace = T.SRGBColorSpace;
    }
    const { scene, cam } = stage(T, Room, shared, name);
    shared.setClearColor(0x000000, 0); shared.render(scene, cam);
    const url = shared.domElement.toDataURL('image/png');
    scene.traverse((o: any) => { o.geometry?.dispose?.(); });
    cache.set(name, url); return url;
  });
  queue = job.catch(() => undefined); return job;
}

export function ProductPreview({ name, onOpen }: { name: string; onOpen: () => void }) {
  const [src, setSrc] = useState<string | null>(cache.get(name) ?? null);
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (src || !MODELS[name]) return;
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); preview(name).then(setSrc).catch(() => {}); } }, { rootMargin: '200px' });
    io.observe(el); return () => io.disconnect();
  }, [name, src]);
  if (!MODELS[name]) return null;
  return (
    <button ref={ref} type="button" onClick={onOpen}
      className="relative block w-full aspect-square bg-black/40 rounded-sm overflow-hidden text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-bold-gold"
      aria-label={`Voir ${name} en 3D`}>
      {src ? <img src={src} alt="" className="w-full h-full object-contain" /> : <span className="absolute left-3 top-3 text-[11px] text-bold-muted">Chargement 3D…</span>}
      <span className="absolute left-3 bottom-3 min-h-12 px-4 inline-flex items-center gap-2 rounded-sm bg-black/60 backdrop-blur text-bold-gold text-xs uppercase tracking-wider">3D · Tourner</span>
    </button>
  );
}

// ---- full viewer ----
export function ProductViewer3D({ name, onClose }: { name: string; onClose: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const model = MODELS[name];
  useEffect(() => {
    let stop = false, cleanup = () => {};
    loadThree().then(({ T, Room, Orbit }) => {
      if (stop || !host.current) return;
      const el = host.current;
      const renderer = new T.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.outputColorSpace = T.SRGBColorSpace; renderer.setClearColor(0x0d0d0d);
      el.appendChild(renderer.domElement); renderer.domElement.style.touchAction = 'none';
      const { scene, cam, mid, frame } = stage(T, Room, renderer, name);
      const ctl = new Orbit(cam, renderer.domElement); ctl.target.copy(mid); ctl.enableDamping = true; ctl.autoRotate = true; ctl.autoRotateSpeed = 1.2;
      let moved = false;
      ctl.addEventListener('start', () => { ctl.autoRotate = false; moved = true; });
      const fit = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); if (!moved) frame(); };
      fit(); const ro = new ResizeObserver(fit); ro.observe(el);
      renderer.setAnimationLoop(() => { ctl.update(); renderer.render(scene, cam); });
      cleanup = () => { ro.disconnect(); renderer.setAnimationLoop(null); ctl.dispose(); renderer.dispose(); renderer.domElement.remove(); };
    });
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', onKey);
    return () => { stop = true; cleanup(); removeEventListener('keydown', onKey); };
  }, [name, onClose]);
  if (!model) return null;
  // portal to <body>: the tab wrapper animates with a transform, which would pin a fixed layer inside it
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`${name} en 3D`} className="fixed inset-0 z-[1000] bg-[#0d0d0d] flex flex-col">
      <div className="flex items-start justify-between gap-4 p-4 border-b border-bold-border">
        <div>
          <p className="text-bold-light font-medium">{name}</p>
          <p className="text-bold-muted text-xs mt-1">{model.size}{model.assumed ? ` — concept, ${model.assumed}` : ''}</p>
        </div>
        <button type="button" onClick={onClose} autoFocus
          className="min-w-12 min-h-12 px-4 rounded-sm border border-bold-border text-bold-light hover:border-bold-gold">Fermer</button>
      </div>
      <div ref={host} className="flex-1 min-h-0" />
      <p className="p-3 text-[11px] text-bold-muted">Glisser pour tourner · pincer pour zoomer</p>
    </div>,
    document.body,
  );
}
