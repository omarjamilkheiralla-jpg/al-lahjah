import * as THREE from "three";
import React from "react";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";

/** Poly Haven CC0 props (public/ph_models/<id>/<id>_1k.gltf) */
const cache: Record<string, THREE.Group> = {}; const pending: Record<string, Promise<void>> = {};
export const loadPh = (ids: string[]) => Promise.all(ids.map((id) => (pending[id] ??= new GLTFLoader().loadAsync(staticFile(`ph_models/${id}/${id}_1k.gltf`)).then((g) => { cache[id] = g.scene; }).catch((e) => console.error("ph", id, e)))));
export const Ph: React.FC<{ id: string; p?: [number, number, number]; r?: number; s?: number; h?: number; rot?: [number, number, number]; emissive?: number }> = ({ id, p = [0, 0, 0], r = 0, s = 1, h, rot, emissive }) => {
  const obj = React.useMemo(() => {
    const src = cache[id]; if (!src) return null; const c = src.clone(true);
    c.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; if (emissive) { const mm = (Array.isArray(m.material) ? m.material : [m.material]) as THREE.MeshStandardMaterial[]; mm.forEach((x) => { x.emissive = new THREE.Color("#ffcf80"); x.emissiveIntensity = emissive; }); } } });
    const box = new THREE.Box3().setFromObject(c); const k = h ? h / Math.max(0.001, box.max.y - box.min.y) : 1; c.scale.setScalar(k * s);
    const b2 = new THREE.Box3().setFromObject(c); c.position.set(-(b2.min.x + b2.max.x) / 2, -b2.min.y, -(b2.min.z + b2.max.z) / 2);
    const g = new THREE.Group(); g.add(c); return g;
  }, [id, h, s, emissive]);
  return obj ? <group position={p} rotation={rot ?? [0, r, 0]}><primitive object={obj} /></group> : null;
};
