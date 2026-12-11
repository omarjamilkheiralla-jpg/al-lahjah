import * as THREE from "three";
import React from "react";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as skClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { staticFile } from "remotion";
import { Blob, type V3 } from "../eiffel/kit";

/** A real cat model (Quaternius "Animal Pack Vol.2", CC0), skinned. Tail cut off for Stubbs; face, stripes and outline added here. */
const PI = Math.PI;
const cache: Record<string, { scene: THREE.Group; clips: THREE.AnimationClip[] }> = {};
let pending: Promise<void> | null = null;
export const loadCats = () => (pending ??= Promise.all(["notail", "tail"].map((k) => new GLTFLoader().loadAsync(staticFile(`cat/cat_${k}.glb`)).then((g) => { cache[k] = { scene: g.scene, clips: g.animations }; }))).then(() => undefined));
const INK = 0.045;
const inkMat = () => { const m = new THREE.MeshBasicMaterial({ color: "#2a140c", side: THREE.BackSide }); m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <skinning_vertex>", `#include <skinning_vertex>\n transformed += normalize(objectNormal) * ${INK.toFixed(3)};`); }; return m; };
const FUR = new THREE.Color("#dd8a38"), DARK = new THREE.Color("#8e4812"), CREAM = new THREE.Color("#f6e6c2");
type Pose = "stand" | "sit" | "lie" | "walk";
export const RealCat: React.FC<{
  t: number; p?: V3; ry?: number; scale?: number; pose?: Pose; walk?: number; kit?: boolean; mood?: "calm" | "happy" | "sleepy" | "surprised" | "scared" | "sad";
  look?: number; dip?: number; tail?: boolean; sash?: boolean; bandage?: boolean; seed?: number; shadow?: boolean; tilt?: number; holding?: React.ReactNode;
}> = ({ t, p = [0, 0, 0], ry = 0, scale = 1, pose = "stand", walk = 0, kit = false, mood = "calm", look = 0, dip = 0, tail = false, sash = false, bandage = false, seed = 0, shadow = true, tilt = 0 }) => {
  const key = tail ? "tail" : "notail";
  const rig = React.useMemo(() => {
    const src = cache[key]; if (!src) return null;
    const root = skClone(src.scene) as THREE.Group; const hulls: THREE.SkinnedMesh[] = []; const skinned: THREE.SkinnedMesh[] = [];
    root.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) skinned.push(o as THREE.SkinnedMesh); });
    skinned.forEach((m) => {
      const name = (m.material as THREE.Material).name; const g = m.geometry.clone(); m.geometry = g; const pos = g.attributes.position; const col: number[] = [];
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); const c = new THREE.Color();
        if (name === "Grey") { const s = Math.sin(x * 4.2 + Math.sin(z * 2.0) * 0.8) + 0.4 * Math.sin(z * 5.0 + x); c.copy(FUR).lerp(DARK, THREE.MathUtils.smoothstep(s, 0.25, 0.9) * 0.9); c.multiplyScalar(0.92 + 0.08 * Math.sin(i * 12.9)); }
        else if (name === "White") c.copy(CREAM); else c.set("#e8a0a8");
        col.push(c.r, c.g, c.b);
      }
      g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      m.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 }); m.castShadow = true; m.receiveShadow = true;
      const h = new THREE.SkinnedMesh(g, inkMat()); h.bind(m.skeleton, m.bindMatrix); h.frustumCulled = false; m.parent!.add(h); hulls.push(h);
    });
    const mixer = new THREE.AnimationMixer(root);
    const acts: Record<string, THREE.AnimationAction> = {}; const clips: Record<string, THREE.AnimationClip> = {};
    src.clips.forEach((c) => { clips[c.name] = c; acts[c.name] = mixer.clipAction(c); acts[c.name].play(); acts[c.name].setEffectiveWeight(0); });
    let head: THREE.Object3D | null = null; root.traverse((o) => { if (o.name === "Bone003") head = o; });
    let chest: THREE.Object3D | null = null; root.traverse((o) => { if (o.name === "Bone002") chest = o; });
    let mid: THREE.Object3D | null = null; root.traverse((o) => { if (o.name === "Bone001") mid = o; });
    root.updateMatrixWorld(true);
    const sk = skinned[0].skeleton; const bi = (o: THREE.Object3D | null) => { const i = o ? sk.bones.indexOf(o as THREE.Bone) : -1; return i >= 0 ? sk.boneInverses[i].clone() : new THREE.Matrix4(); };
    const restInv = { head: bi(head), chest: bi(chest), mid: bi(mid) };
    return { root, mixer, acts, clips, head, chest, mid, restInv };
  }, [key]);
  if (!rig) return null;
  const { root, mixer, acts, clips } = rig;
  // pick the pose
  Object.values(acts).forEach((a) => a.setEffectiveWeight(0));
  const wDrink = Math.min(1, Math.max(0, dip * 1.6));
  let time = 0;
  if (pose === "walk") { acts.Walking.setEffectiveWeight(1); time = (walk % 1) * clips.Walking.duration; }
  else if (pose === "sit") { acts.Sit.setEffectiveWeight(1 - wDrink); acts.SitDrink?.setEffectiveWeight(wDrink); time = 0; }
  else if (pose === "lie") { acts.Lie.setEffectiveWeight(1); time = 0; }
  else { acts.Idle.setEffectiveWeight(1); time = (t * 0.9 + seed * 0.37) % clips.Idle.duration; }
  mixer.setTime(time); root.updateMatrixWorld(true);
  const rel = (o: THREE.Object3D | null, rest: THREE.Matrix4) => { if (!o) return new THREE.Matrix4(); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(); return inv.multiply(o.matrixWorld).multiply(rest); };
  // apply bone-follow matrices to the face/clothing groups (they live in root space)
  const dec = (m: THREE.Matrix4) => { const pp = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(); m.decompose(pp, q, sc); return { position: pp.toArray() as V3, quaternion: q.toArray() as [number, number, number, number], scale: sc.toArray() as V3 }; };
  const hM = dec(rel(rig.head, rig.restInv.head)), cM = dec(rel(rig.chest, rig.restInv.chest)), mM = dec(rel(rig.mid, rig.restInv.mid));
  const blink = ((t + seed * 1.7) % 4.1) < 0.11; const lid = blink ? 1 : mood === "sleepy" ? 0.7 : mood === "surprised" ? -0.2 : mood === "happy" ? 0.25 : 0.05;
  const K = 0.108 * (kit ? 0.55 : 1); const ex = 0.27;
  const eyeY = 3.0, eyeX = 2.9;
  return (
    <group position={p} rotation={[0, ry, tilt]} scale={scale}>
      {shadow ? <Blob p={[0, 0, 0]} s={1.5 * (kit ? 0.55 : 1)} o={0.7} /> : null}
      <group rotation={[0, -PI / 2, 0]} scale={K}>
        <primitive object={root} />
        {/* face: lives in root space, follows the head bone */}
        <group position={hM.position} quaternion={hM.quaternion} scale={hM.scale}>
          {[-1, 1].map((s) => <group key={s} position={[eyeX, eyeY, s * ex]} rotation={[0, s * 0.35, 0]}>
            <mesh scale={[0.04, 0.5 * (1 - Math.max(0, lid) * 0.9) + 0.04, 0.4]}><sphereGeometry args={[0.2, 18, 14]} /><meshStandardMaterial color="#fffaf0" roughness={0.3} /></mesh>
            {lid < 0.85 ? <><mesh position={[0.012, 0, 0]} scale={[0.5, 0.95 * (1 - Math.max(0, lid) * 0.5), 0.8]}><sphereGeometry args={[0.1, 16, 12]} /><meshStandardMaterial color="#9ad048" emissive="#3a6a10" emissiveIntensity={0.4} roughness={0.2} /></mesh>
              <mesh position={[0.045, 0, 0]} scale={[0.3, 0.9, 0.35]}><sphereGeometry args={[0.07, 12, 10]} /><meshBasicMaterial color="#120a06" /></mesh>
              <mesh position={[0.06, 0.04, s * -0.012]}><sphereGeometry args={[0.014, 8, 6]} /><meshBasicMaterial color="#fff" /></mesh></> : null}
            <mesh position={[0.02, 0.1 + 0.07 * (1 - Math.max(0, lid)), 0]} rotation={[0, 0, (mood === "sad" ? -1 : mood === "scared" ? 1 : 0.15) * 0.3 * s]}><boxGeometry args={[0.06, 0.03, 0.24]} /><meshBasicMaterial color="#2a140c" /></mesh>
          </group>)}
          <mesh position={[3.2, 2.64, 0]} scale={[0.6, 0.55, 1]}><sphereGeometry args={[0.1, 14, 10]} /><meshStandardMaterial color="#e48c8c" roughness={0.5} /></mesh>
          <mesh position={[3.16, 2.52, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.085, 0.012, 6, 16, PI]} /><meshBasicMaterial color="#2a140c" /></mesh>
          {[-1, 1].map((s) => [0.07, 0, -0.07].map((dy, j) => <group key={`${s}${j}`} position={[3.06, 2.62 + dy * 0.5, s * 0.2]} rotation={[0, s * (0.35 + j * 0.2), 0]}><mesh position={[0, 0, s * 0.4]} rotation={[PI / 2, 0, 0]}><cylinderGeometry args={[0.006, 0.003, 0.8, 4]} /><meshBasicMaterial color="#ffffff" /></mesh></group>))}
        </group>
        <group position={cM.position} quaternion={cM.quaternion} scale={cM.scale}>{sash ? <group position={[1.15, 1.95, 0]} rotation={[0.55, 0, 0]}><mesh rotation={[0, PI / 2, 0]}><torusGeometry args={[0.8, 0.06, 8, 40]} /><meshStandardMaterial color="#c82e28" roughness={0.55} /></mesh><mesh position={[0, 0.8, 0.45]}><circleGeometry args={[0.14, 18]} /><meshStandardMaterial color="#e8c040" metalness={0.8} roughness={0.25} /></mesh></group> : null}</group>
        <group position={mM.position} quaternion={mM.quaternion} scale={mM.scale}>{bandage ? <mesh position={[-0.2, 2.0, 0]} rotation={[0, PI / 2, 0]}><torusGeometry args={[0.72, 0.17, 8, 40]} /><meshStandardMaterial color="#f4f0e6" roughness={0.95} /></mesh> : null}</group>
      </group>
    </group>
  );
};
