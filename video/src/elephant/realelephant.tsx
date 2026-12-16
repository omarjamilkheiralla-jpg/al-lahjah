import * as THREE from "three";
import React from "react";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as skClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { staticFile } from "remotion";
import type { V3 } from "../eiffel/kit";

/** Real rigged elephant (OpenGameArt "Low poly elephant model", CC0). Colours, skin shading, outline and trunk control are added here. */
let cache: { scene: THREE.Group; clips: THREE.AnimationClip[] } | null = null;
let pending: Promise<void> | null = null;
export const loadElephant = () => (pending ??= new GLTFLoader().loadAsync(staticFile("elephant/elephant.glb")).then((g) => { cache = { scene: g.scene, clips: g.animations }; }));
const INK = 0.05;
export const LIFT = 3.4; // model units: lifts the feet onto y = 0
const EYE: [number, number, number] = [0.42, 1.26, 0.1];
const inkMat = () => { const m = new THREE.MeshBasicMaterial({ color: "#1c1c26", side: THREE.BackSide }); m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <skinning_vertex>", "#include <skinning_vertex>\n transformed += normalize(objectNormal) * " + INK.toFixed(3) + ";"); }; return m; };
export type EAct = "Idle" | "Eating" | "Angry" | "Sitting" | "GettingUp";
export const RealElephant: React.FC<{ t: number; p?: V3; ry?: number; scale?: number; act?: EAct; actT?: number; debug?: boolean; trunkMouth?: number; shadow?: boolean; log?: string; trunkRot?: [number, number, number][] }> = ({ t, p = [0, 0, 0], ry = 0, scale = 1, act = "Idle", actT, debug, trunkMouth = 0, shadow = true, log, trunkRot }) => {
  const rig = React.useMemo(() => {
    if (!cache) return null;
    const root = skClone(cache.scene) as THREE.Group; const skinned: THREE.SkinnedMesh[] = [];
    root.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) skinned.push(o as THREE.SkinnedMesh); });
    const hulls: THREE.SkinnedMesh[] = [];
    skinned.forEach((m) => {
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      const dbg = ["#ff0000", "#00ff00", "#0000ff", "#ffff00"]; const idx = mats.map((x) => x.name);
      const nm = mats.map((x, i) => new THREE.MeshStandardMaterial({ color: debug ? dbg[i] : (x.name === "Material.001" ? "#8c8794" : x.name === "Material.002" ? "#efe6d0" : "#2a2a30"), roughness: 0.9, metalness: 0, name: x.name }));
      m.material = Array.isArray(m.material) ? nm : nm[0]; m.castShadow = true; m.receiveShadow = true; (m as any).userData.matNames = idx;
      const h = new THREE.SkinnedMesh(m.geometry, inkMat()); h.bind(m.skeleton, m.bindMatrix); h.frustumCulled = false; m.parent!.add(h); hulls.push(h);
    });
    // eyes on the head bone (bone-local: +y toward the face, -z toward the ground)
    const head = root.getObjectByName("Bone003");
    if (head) [-1, 1].forEach((sd) => { const g = new THREE.Group(); g.position.set(sd * EYE[0], EYE[1], EYE[2]);
      const w = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), new THREE.MeshStandardMaterial({ color: "#f4f0e6", roughness: 0.4 })); const pu = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), new THREE.MeshStandardMaterial({ color: "#14141a", roughness: 0.15 })); pu.position.set(sd * 0.05, 0.04, 0.0);
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), new THREE.MeshBasicMaterial({ color: "#ffffff" })); sh.position.set(sd * 0.07, 0.085, 0.04); g.add(w, pu, sh); head.add(g); });
    const mixer = new THREE.AnimationMixer(root); const acts: Record<string, THREE.AnimationAction> = {};
    cache.clips.forEach((c) => { acts[c.name] = mixer.clipAction(c); acts[c.name].play(); acts[c.name].setEffectiveWeight(0); });
    return { root, mixer, acts, clips: Object.fromEntries(cache.clips.map((c) => [c.name, c])) as Record<string, THREE.AnimationClip> };
  }, [!!cache, debug]);
  if (!rig) return null;
  const { root, mixer, acts, clips } = rig;
  Object.values(acts).forEach((a) => a.setEffectiveWeight(0));
  acts[act].setEffectiveWeight(1); const dur = clips[act].duration; const tt = actT ?? t;
  mixer.setTime(act === "Sitting" || act === "GettingUp" ? Math.min(dur - 0.001, tt) : tt % dur);
  if (trunkRot) { ["Bone012", "Bone013", "Bone014"].forEach((n, i) => { const b = root.getObjectByName(n); if (b && trunkRot[i]) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...trunkRot[i])); b.quaternion.multiply(q); } }); }
  root.updateMatrixWorld(true);
  if (log) { const o: any = {}; ["Bone003", "Bone012", "Bone013", "Bone014"].forEach((n) => { const b = root.getObjectByName(n); if (b) { const w = new THREE.Vector3(); b.getWorldPosition(w); o[n] = [+w.x.toFixed(2), +w.y.toFixed(2), +w.z.toFixed(2)]; } }); const box = new THREE.Box3().setFromObject(root); console.warn("ELELOG " + log + " " + JSON.stringify(o) + " box " + JSON.stringify([box.min.toArray().map((x) => +x.toFixed(2)), box.max.toArray().map((x) => +x.toFixed(2))])); }
  return <group position={[p[0], p[1] + LIFT * scale, p[2]]} rotation={[0.012 * Math.sin(t * 1.3), ry, 0.016 * Math.sin(t * 0.9 + 1)]} scale={scale * (1 + 0.006 * Math.sin(t * 2.2))}><primitive object={root} /></group>;
};
