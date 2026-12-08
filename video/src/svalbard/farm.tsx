import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, Glow, M, type V3 } from "../eiffel/kit";
import { sx3 } from "./tx3";
import { stx } from "../showcase/tx";
import { stx2 } from "../showcase/tx2";
import { Ph } from "../showcase/ph";
import { Tree } from "../tama/world";
import { rnd } from "../eiffel/tex";

const Leaf = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.14, 0.1, 0.18, 0.32, 0, 0.55); s.bezierCurveTo(-0.18, 0.32, -0.14, 0.1, 0, 0); return new THREE.ShapeGeometry(s); })();
/** a farm: planted rows with sprouts of several greens, fences, a barn, haystacks, a scarecrow, trees, flowers, birds, hills and clouds */
export const Farm: React.FC<{ t: number }> = ({ t }) => {
  const r = rnd(7); const N = 1500;
  const ref = React.useCallback((m: THREE.InstancedMesh | null) => {
    if (!m) return; const mat = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler(); const rr = rnd(2); const col = new THREE.Color();
    for (let i = 0; i < N; i++) { const row = i % 20, c = Math.floor(i / 20); e.set(-0.5 + rr() * 0.3, rr() * 6.3, 0.2 * (rr() - 0.5)); q.setFromEuler(e); const sc = (0.5 + rr() * 0.7) * (0.8 + 0.2 * Math.sin(t * 1.4 + i)); mat.compose(new THREE.Vector3(-9 + c * 0.24 + (rr() - 0.5) * 0.08, 0.03, -7 + row * 0.62 + (rr() - 0.5) * 0.05), q, new THREE.Vector3(sc, sc, sc)); m.setMatrixAt(i, mat); col.set(["#58b83e", "#3f9a34", "#7ac84a", "#2f8a40", "#8ad050"][Math.floor(rr() * 5)]); col.offsetHSL(0, 0, (rr() - 0.5) * 0.08); m.setColorAt(i, col); }
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [t]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[160, 120]} /><meshStandardMaterial map={stx2("lawn", 36, 28)} roughness={0.95} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -2]} receiveShadow><planeGeometry args={[19, 13]} /><meshStandardMaterial map={sx3("fieldDirt", 8, 6)} bumpMap={sx3("fieldDirt", 8, 6)} bumpScale={2} roughness={0.95} /></mesh>
      {Array.from({ length: 20 }, (_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, -7 + i * 0.62]}><planeGeometry args={[18, 0.2]} /><meshStandardMaterial color="#3a2616" roughness={1} /></mesh>)}
      <instancedMesh ref={ref} args={[Leaf, undefined, N]} castShadow frustumCulled={false}><meshStandardMaterial side={THREE.DoubleSide} roughness={0.55} emissive="#1a4a14" emissiveIntensity={0.25} /></instancedMesh>
      {/* fence with posts and two rails along the field */}
      {Array.from({ length: 22 }, (_, i) => <group key={i} position={[-12.5 + i * 1.2, 0, -8.2]}><Cy r={0.05} h={1.3} p={[0, 0.65, 0]} m={M("#7a5a38", stx("planks", 0.1, 0.6), 0.8)} s={7} /><Bx g={[1.2, 0.06, 0.05]} p={[0.6, 1.05, 0]} m={M("#8a6a44", null, 0.8)} /><Bx g={[1.2, 0.06, 0.05]} p={[0.6, 0.65, 0]} m={M("#8a6a44", null, 0.8)} /></group>)}
      {Array.from({ length: 9 }, (_, i) => <group key={i} position={[-10.8, 0, -6 + i * 1.2]}><Cy r={0.05} h={1.3} p={[0, 0.65, 0]} m={M("#7a5a38", null, 0.8)} s={7} /><Bx g={[0.05, 0.06, 1.2]} p={[0, 1.05, 0.6]} m={M("#8a6a44", null, 0.8)} /><Bx g={[0.05, 0.06, 1.2]} p={[0, 0.65, 0.6]} m={M("#8a6a44", null, 0.8)} /></group>)}
      {/* barn: red board walls, white trim, big X doors, gable roof, loft window */}
      <group position={[12, 0, -14]} rotation={[0, -0.35, 0]}>
        <mesh position={[0, 2.2, 0]} castShadow><boxGeometry args={[8, 4.4, 6]} /><meshStandardMaterial map={stx("planks", 2, 1)} color="#b8402a" roughness={0.8} /></mesh>
        <mesh position={[0, 5.2, 0]} rotation={[0, 0, Math.PI / 4]} scale={[1, 1, 1.1]}><boxGeometry args={[4.3, 4.3, 6.4]} /><meshStandardMaterial map={stx("planks", 2, 2)} color="#6a3a2a" roughness={0.8} /></mesh>
        <Bx g={[8.2, 0.14, 0.14]} p={[0, 4.46, 3.02]} m={M("#f4efe0", null, 0.6)} /><Bx g={[3.0, 3.2, 0.14]} p={[0, 1.6, 3.04]} m={M("#f4efe0", null, 0.6)} /><Bx g={[2.7, 2.9, 0.1]} p={[0, 1.6, 3.1]} m={M("#9a2a1c", stx("planks", 1, 1), 0.7)} />
        <Bx g={[0.14, 3.6, 0.1]} p={[0, 1.6, 3.18]} m={M("#f4efe0", null, 0.6)} r={[0, 0, 0.78]} /><Bx g={[0.14, 3.6, 0.1]} p={[0, 1.6, 3.18]} m={M("#f4efe0", null, 0.6)} r={[0, 0, -0.78]} />
        <Bx g={[0.9, 0.9, 0.1]} p={[0, 5.0, 3.05]} m={M("#2a2f38", null, 0.5)} /><Bx g={[0.7, 0.7, 0.1]} p={[0, 5.0, 3.1]} m={M("#ffd88a", null, 0.4, "#ffc860", 0.8)} />
      </group>
      {/* haystacks and bales */}
      {[[-14, -5], [-13, -9], [15, -4]].map(([x, z], i) => <group key={i} position={[x, 0, z]}><Cy r={1.1} rb={1.3} h={1.8} p={[0, 0.9, 0]} m={M("#d8b860", stx("planks", 2, 1) as any, 0.9)} s={18} /><mesh position={[0, 2.0, 0]} scale={[1, 0.7, 1]}><sphereGeometry args={[1.1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#c8a850" roughness={0.95} /></mesh></group>)}
      {[0, 1, 2].map((i) => <Cy key={i} r={0.55} h={0.8} p={[8 + i * 1.2, 0.55, 5]} m={M("#d8b860", null, 0.9)} rot={[0, 0, Math.PI / 2]} s={16} />)}
      {/* scarecrow */}
      <group position={[2, 0, -4]}><Cy r={0.04} h={2.2} p={[0, 1.1, 0]} m={M("#7a5a38", null, 0.8)} s={7} /><Bx g={[1.6, 0.06, 0.06]} p={[0, 1.7, 0]} m={M("#7a5a38", null, 0.8)} /><Bx g={[0.7, 0.9, 0.12]} p={[0, 1.5, 0.02]} m={M("#3a5ab8", null, 0.9)} /><Sp r={0.2} p={[0, 2.1, 0]} m={M("#e8c890", null, 0.8)} /><Cy r={0.28} h={0.05} p={[0, 2.28, 0]} m={M("#6a4a2a", null, 0.8)} s={14} /><Cy r={0.16} h={0.2} p={[0, 2.38, 0]} m={M("#6a4a2a", null, 0.8)} s={12} /></group>
      {/* trees, bushes, flowers, tools */}
      {Array.from({ length: 26 }, (_, i) => <Tree key={i} name={["NormalTree_1", "MapleTree_1", "BirchTree_1", "NormalTree_2"][i % 4]} h={6 + (i % 4)} p={[(i < 13 ? -1 : 1) * (16 + r() * 34), 0, -6 - r() * 40]} ry={i} tint={["#7ac860", "#9ad860", "#f2b04a", "#4aa86a"][i % 4]} />)}
      {Array.from({ length: 80 }, (_, i) => <group key={i} position={[(r() - 0.5) * 36, 0, -9.5 + r() * 18]}><Cy r={0.008} h={0.3} p={[0, 0.15, 0]} m={M("#3a8a3a", null, 0.8)} s={4} /><mesh position={[0, 0.32, 0]} scale={[1, 0.45, 1]}><sphereGeometry args={[0.07, 8, 6]} /><meshStandardMaterial color={["#fff8a0", "#ffffff", "#f6a0c0", "#f08a3a", "#c0a0f0"][i % 5]} roughness={0.6} /></mesh></group>)}
      <Ph id="potted_plant_02" p={[-9.5, 0, 4]} h={1.8} /><Ph id="barrel_03" p={[10, 0, 2]} h={0.9} /><Ph id="Barrel_01" p={[11, 0, 3]} h={1.0} />
      <group position={[7, 0, 3]} rotation={[0, 0.5, 0.2]}><Cy r={0.025} h={1.5} p={[0, 0.75, 0]} m={M("#7a5a38", null, 0.8)} s={6} /><Bx g={[0.5, 0.08, 0.04]} p={[0.1, 1.5, 0]} m={M("#8a929e", null, 0.3, undefined, 1, { metalness: 0.9 })} /></group>
      {/* hills with texture, haze, clouds, birds */}
      {[[-40, -52, 1.1], [8, -58, 1.5], [52, -50, 1.2]].map(([x, z, k], i) => <mesh key={i} position={[x, 4, z]} scale={[34 * k, 10 * k, 16]}><sphereGeometry args={[1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial map={stx2("lawn", 6, 3)} color={["#b8c878", "#a8c070", "#c8c888"][i]} roughness={1} /></mesh>)}
      {Array.from({ length: 10 }, (_, i) => <Glow key={i} p={[-70 + i * 16, 34 + (i % 3) * 7, -90]} s={40 + (i % 4) * 9} c="#ffffff" o={0.5} />)}
      {Array.from({ length: 6 }, (_, i) => <group key={i} position={[-14 + ((t * (1.4 + i * 0.2) + i * 7) % 30), 9 + (i % 3) * 1.6, -14 - i * 2]}><mesh rotation={[0, 0, 0.5 + 0.4 * Math.sin(t * 9 + i)]}><planeGeometry args={[0.55, 0.08]} /><meshBasicMaterial color="#2a2a30" side={THREE.DoubleSide} /></mesh><mesh rotation={[0, 0, -0.5 - 0.4 * Math.sin(t * 9 + i)]} position={[0.5, 0, 0]}><planeGeometry args={[0.55, 0.08]} /><meshBasicMaterial color="#2a2a30" side={THREE.DoubleSide} /></mesh></group>)}
      <hemisphereLight args={["#cfe8ff", "#8a7a4a", 1.0]} />
      <directionalLight color="#fff0d0" intensity={2.8} position={[-14, 20, 12]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-22} shadow-camera-right={22} shadow-camera-top={18} shadow-camera-bottom={-18} shadow-bias={-0.0004} />
    </group>
  );
};
