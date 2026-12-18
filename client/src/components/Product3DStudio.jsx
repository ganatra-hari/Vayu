import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import DivyalinkHud from './DivyalinkHud.jsx';

export default function Product3DStudio({ products, activeSlug, onSelectSlug }) {
  const viewportRef = useRef(null);
  const [loadPct, setLoadPct] = useState(0);
  const [loading, setLoading] = useState(false);
  const [autoSpin, setAutoSpin] = useState(true);
  const [flipped, setFlipped] = useState(false);
  const [zoomFactor, setZoomFactor] = useState(1);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [cadError, setCadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const stateRef = useRef({ autoSpin: true, flipped: false, zoomFactor: 1 });
  stateRef.current = { autoSpin, flipped, zoomFactor };

  const active = products.find((p) => p.slug === activeSlug) || products[0];
  const hasRealCad = Boolean(active?.model3dUrl);
  const has3D = hasRealCad;

  useEffect(() => {
    setPhotoIdx(0);
    setFlipped(false);
    setZoomFactor(1);
  }, [activeSlug]);

  useEffect(() => {
    setPhotoIdx(0);
    setFlipped(false);
    setZoomFactor(1);
    setCadError('');
  }, [activeSlug]);

  useEffect(() => {
    if (!has3D || !viewportRef.current) return;
    const container = viewportRef.current;
    let disposed = false;

    setLoading(hasRealCad);
    setLoadPct(hasRealCad ? 5 : 100);
    setCadError('');

    let renderer;
    let pmrem;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
    } catch {
      setLoading(false);
      setCadError('WebGL context unavailable. Close extra 3D tabs or click Reload 3D.');
      return undefined;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      34,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.set(0, 2.7, 3.6);
    camera.lookAt(0, 0, 0);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(Math.max(1, container.clientWidth), Math.max(1, container.clientHeight));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const onContextLost = (e) => {
      e.preventDefault();
      if (!disposed) {
        setLoading(false);
        setCadError('WebGL context lost. Click Reload 3D to restore.');
      }
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    scene.add(new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.9));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(4, 7, 5);
    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.75);
    rimLight.position.set(-5, 3, -4);
    scene.add(keyLight, rimLight);

    const holder = new THREE.Group();
    scene.add(holder);

    const centerAndAdd = (obj) => {
      const box = new THREE.Box3().setFromObject(obj);
      const size = box.getSize(new THREE.Vector3());
      if (size.z < size.y && size.z < size.x) {
        obj.rotation.x = -Math.PI / 2;
        obj.updateMatrixWorld(true);
      }
      const nb1 = new THREE.Box3().setFromObject(obj);
      const nSize = nb1.getSize(new THREE.Vector3());
      const maxDim = Math.max(nSize.x, nSize.y, nSize.z) || 1;
      obj.scale.setScalar(2.45 / maxDim);
      obj.updateMatrixWorld(true);
      const nb2 = new THREE.Box3().setFromObject(obj);
      const center = nb2.getCenter(new THREE.Vector3());
      obj.position.sub(center);
      holder.add(obj);
      setLoading(false);
      setLoadPct(100);
    };

    const loadObj = (materials) => {
      const objLoader = new OBJLoader();
      if (materials) objLoader.setMaterials(materials);
      objLoader.load(
        active.model3dUrl,
        (obj) => {
          if (disposed) return;
          centerAndAdd(obj);
        },
        (xhr) => {
          if (xhr.total > 0) {
            setLoadPct(Math.min(98, Math.round((xhr.loaded / xhr.total) * 100)));
          }
        },
        () => {
          if (!disposed) {
            setLoading(false);
            setCadError('Failed to load 3D CAD mesh.');
          }
        }
      );
    };

    const isGltf = /\.(glb|gltf)(\?.*)?$/i.test(active.model3dUrl || '');
    if (isGltf) {
      const gltfLoader = new GLTFLoader();
      gltfLoader.load(
        active.model3dUrl,
        (gltf) => {
          if (disposed) return;
          const sceneRoot = gltf.scene;
          const hasAnyMat = new Set();
          sceneRoot.traverse((child) => {
            if (child.isMesh && child.material?.name) hasAnyMat.add(child.material.name);
          });
          if (hasAnyMat.size === 0) {
            const mats = {
              pcb: new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55, metalness: 0.25 }),
              ic: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.2 }),
              cap: new THREE.MeshStandardMaterial({ color: 0xb4692c, roughness: 0.32, metalness: 0.15 }),
              gold: new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.22, metalness: 0.88 }),
              silver: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.85 }),
            };
            sceneRoot.traverse((child) => {
              if (!child.isMesh) return;
              const n = `${child.name} ${child.parent?.name || ''}`.toLowerCase();
              if (n.includes('pcb') || n.includes('soldermask') || n.includes('board')) child.material = mats.pcb;
              else if (n.includes('c_0') || n.includes('c_1') || n.includes('cap')) child.material = mats.cap;
              else if (n.includes('pad') || n.includes('gold') || n.includes('pin')) child.material = mats.gold;
              else if (n.includes('conn') || n.includes('jst') || n.includes('usb') || n.includes('shield')) child.material = mats.silver;
              else child.material = mats.ic;
            });
          }
          centerAndAdd(sceneRoot);
        },
        (xhr) => {
          if (xhr.total > 0) {
            setLoadPct(Math.min(98, Math.round((xhr.loaded / xhr.total) * 100)));
          }
        },
        () => {
          if (!disposed) {
            setLoading(false);
            setCadError('Failed to load glTF/GLB 3D model.');
          }
        }
      );
    } else if (hasRealCad) {
      if (active.mtlUrl) {
        const mtlLoader = new MTLLoader();
        mtlLoader.load(
          active.mtlUrl,
          (mats) => {
            mats.preload();
            loadObj(mats);
          },
          undefined,
          () => loadObj(null)
        );
      } else {
        loadObj(null);
      }
    } else {
      const proc = buildProceduralModel(active.slug);
      if (proc) holder.add(proc);
      setLoading(false);
    }

    let rotX = 0.35;
    let rotY = -0.5;
    let tgtX = 0.35;
    let tgtY = -0.5;
    let dragging = false;
    let moved = false;
    let lastX = 0;
    let lastY = 0;
    let prevFlip = false;

    const onDown = (e) => {
      dragging = true;
      moved = false;
      lastX = e.clientX;
      lastY = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const onMove = (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
      tgtY += dx * 0.009;
      tgtX += dy * 0.009;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      if (!moved) setFlipped((f) => !f);
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('pointerup', onUp);

    const ro = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let rafId = 0;
    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      const { autoSpin: spin, flipped: fl, zoomFactor: zf } = stateRef.current;
      if (fl !== prevFlip) {
        prevFlip = fl;
        tgtX = fl ? Math.PI + 0.35 : 0.35;
      }
      if (spin && !dragging) tgtY += 0.004;
      rotX += (tgtX - rotX) * 0.085;
      rotY += (tgtY - rotY) * 0.085;
      holder.rotation.set(rotX, rotY, 0);
      holder.position.y = Math.sin(now * 0.0016) * 0.04;
      camera.position.set(0, 2.7 / zf, 3.6 / zf);
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, [activeSlug, has3D, hasRealCad, active?.model3dUrl, active?.mtlUrl, reloadKey]);

  if (!active) return null;
  const photos = active.gallery?.length ? active.gallery : active.imageUrl ? [active.imageUrl] : [];

  return (
    <section id="studio3d">
      <div className="wrap">
        <div className="sec-head">
          <div className="sec-tag mono">VAYUNOTICS · REAL CAD 3D STUDIO</div>
          <h2>
            Real hardware. <span className="grad">Zero demos.</span>
          </h2>
          <p>
            Inspect our actual CAD PCB assemblies (`.obj` + `.mtl` rendered with PBR studio lighting), real hardware
            photography, and live Divyalink GCS interface.
          </p>
        </div>

        <div className="sw-bar" role="tablist" aria-label="Select product">
          {products.map((p) => (
            <button
              key={p.slug}
              type="button"
              className={`sw-pill ${p.slug === active.slug ? 'on' : ''}`}
              onClick={() => onSelectSlug(p.slug)}
            >
              {p.num} · {p.name.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="studio-card">
          <div
            className="studio-viewport"
            ref={viewportRef}
            onPointerMove={(e) => {
              if (has3D) return;
              const r = e.currentTarget.getBoundingClientRect();
              setTilt({
                x: (((e.clientY - r.top) / r.height - 0.5) * -10).toFixed(1),
                y: (((e.clientX - r.left) / r.width - 0.5) * 14).toFixed(1),
              });
            }}
          >
            {has3D && loading && (
              <div className="studio-loader mono">
                <div style={{ fontSize: 12, color: 'var(--cyan)', fontWeight: 800 }}>
                  LOADING REAL CAD 3D MESH · {loadPct}%
                </div>
                <div className="studio-progress">
                  <i style={{ width: `${loadPct}%` }} />
                </div>
              </div>
            )}

            {has3D && cadError && (
              <div className="studio-loader mono" style={{ zIndex: 12 }}>
                <div style={{ fontSize: 12, color: '#dc2626', fontWeight: 700 }}>{cadError}</div>
                <button type="button" className="btn btn-primary" onClick={() => setReloadKey((k) => k + 1)}>
                  RELOAD 3D VIEW
                </button>
              </div>
            )}

            {!has3D && active.slug === 'gcs' && (
              <div style={{ padding: 24, height: '100%' }}>
                <DivyalinkHud />
              </div>
            )}

            {!has3D && active.slug !== 'gcs' && (
              <div className={`photo-stage ${active.slug === 'esc' ? 'light-studio' : ''}`}>
                {photos.length > 0 ? (
                  <img
                    src={photos[photoIdx]}
                    alt={active.name}
                    style={{ transform: `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale(${zoomFactor})` }}
                  />
                ) : (
                  <div className="mono" style={{ textAlign: 'center', color: 'var(--muted)' }}>
                    <h3 style={{ color: 'var(--text)', marginBottom: 8 }}>{active.name}</h3>
                    <p>{active.sub}</p>
                  </div>
                )}
              </div>
            )}

            {active.slug !== 'gcs' &&
              active.specs?.slice(0, 4).map((sp, idx) => (
                <div key={sp.label} className={`studio-read r${idx + 1} mono`}>
                  {sp.label.toUpperCase()}
                  <b>{sp.value}</b>
                </div>
              ))}

            {active.slug !== 'gcs' && (
              <div className="studio-hint mono">
                {hasRealCad
                  ? 'REAL CAD (.OBJ/.MTL) · DRAG TO ORBIT 360° · CLICK TO FLIP'
                  : has3D
                    ? 'INTERACTIVE 3D HARDWARE MODEL · DRAG TO ORBIT 360° · CLICK TO FLIP'
                    : 'REAL HARDWARE INTERFACE · MOVE POINTER FOR PARALLAX'}
              </div>
            )}
          </div>

          <div className="studio-bar">
            <div className="studio-btns">
              {has3D ? (
                <>
                  <button type="button" className={`ctrl-pill ${!flipped ? 'on' : ''}`} onClick={() => setFlipped(false)}>
                    TOP VIEW
                  </button>
                  <button type="button" className={`ctrl-pill ${flipped ? 'on' : ''}`} onClick={() => setFlipped(true)}>
                    FLIP UNDERSIDE
                  </button>
                  <button type="button" className={`ctrl-pill ${autoSpin ? 'on' : ''}`} onClick={() => setAutoSpin((s) => !s)}>
                    AUTO-SPIN: {autoSpin ? 'ON' : 'OFF'}
                  </button>
                  <button type="button" className="ctrl-pill" onClick={() => setReloadKey((k) => k + 1)}>
                    RELOAD 3D
                  </button>
                </>
              ) : (
                photos.map((url, i) => (
                  <button
                    key={url}
                    type="button"
                    className={`ctrl-pill ${photoIdx === i ? 'on' : ''}`}
                    onClick={() => setPhotoIdx(i)}
                  >
                    ANGLE 0{i + 1}
                  </button>
                ))
              )}
              <button type="button" className="ctrl-pill" onClick={() => setZoomFactor((z) => Math.min(1.45, +(z + 0.15).toFixed(2)))}>
                ZOOM +
              </button>
              <button type="button" className="ctrl-pill" onClick={() => setZoomFactor((z) => Math.max(0.75, +(z - 0.15).toFixed(2)))}>
                ZOOM −
              </button>
            </div>
            <div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>
              {active.sub}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
