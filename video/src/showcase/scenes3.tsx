import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, Glow, M, Blob, Char, type V3 } from "../eiffel/kit";
import { stx2 } from "./tx2";
import { stx } from "./tx";
import { Ph } from "./ph";
import { rnd } from "../eiffel/tex";
import { face } from "./scenes1";
import { Tree } from "../tama/world";

const gold = () => M("#f0c030", null, 0.25, "#6a4400", 0.35, { metalness: 0.9 });
const steel = () => M("#7a828e", null, 0.35, undefined, 1, { metalness: 0.8 });

/* ---------------------------------------------------------------- the mine: timber frames, rails, carts of gold, lanterns, a bright exit */
export const MineTunnel: React.FC<{ t: number }> = ({ t }) => {
  const r = rnd(6); const wood = M("#b08a60", stx("planks", 0.5, 1.4), 0.7); const woodDark = M("#4a2e16", stx("planks", 0.4, 1), 0.8);
  const frames = [6.5, 2.0, -2.5, -7.0, -11.5, -16, -20.5];
  const nug = (i: number, k: number) => <mesh key={`${k}${i}`} position={[(r() - 0.5) * 1.0, 0.0, (r() - 0.5) * 1.5]} rotation={[r() * 3, r() * 3, r() * 3]} scale={[0.6 + r() * 0.8, 0.5 + r() * 0.5, 0.6 + r() * 0.7]} castShadow><dodecahedronGeometry args={[0.1 + r() * 0.08, 0]} /><meshStandardMaterial color="#f2c438" metalness={0.92} roughness={0.22} emissive="#7a4a00" emissiveIntensity={0.4} flatShading /></mesh>;
  return (
    <group>
      {/* rock shell */}
      <mesh position={[-3.7, 1.8, -8]} receiveShadow><boxGeometry args={[1.6, 4.2, 60]} /><meshStandardMaterial map={stx2("rockWall", 3, 10)} roughness={0.95} /></mesh>
      <mesh position={[3.7, 1.8, -8]} receiveShadow><boxGeometry args={[1.6, 4.2, 60]} /><meshStandardMaterial map={stx2("rockWall", 3, 10)} roughness={0.95} /></mesh>
      <mesh position={[0, 4.1, -8]}><boxGeometry args={[9, 1.4, 60]} /><meshStandardMaterial map={stx2("rockWall", 3, 5)} roughness={0.95} color="#8a7a6a" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -8]} receiveShadow><planeGeometry args={[9, 60]} /><meshStandardMaterial map={stx2("rockWall", 5, 18)} color="#a89478" roughness={1} /></mesh>
      {Array.from({ length: 70 }, (_, i) => { const side = i % 2 ? 1 : -1; const z = 9 - r() * 36; const s = 0.22 + r() * 0.5; return <mesh key={i} position={[side * (2.8 + r() * 0.35), s * 0.55, z]} rotation={[r() * 3, r() * 3, r() * 3]} scale={[1, 0.7 + r() * 0.4, 1]} castShadow receiveShadow><dodecahedronGeometry args={[s, 0]} /><meshStandardMaterial map={stx2("rockWall", 1, 1)} color={["#9a8268", "#8a7258", "#a8906e"][i % 3]} roughness={0.95} flatShading /></mesh>; })}
      {/* timber frames with braces, hanging lanterns and warm lights */}
      {frames.map((z, i) => <group key={z} position={[0, 0, z]}>
        <Bx g={[0.34, 3.5, 0.34]} p={[-2.7, 1.75, 0]} m={wood} /><Bx g={[0.34, 3.5, 0.34]} p={[2.7, 1.75, 0]} m={wood} /><Bx g={[6.1, 0.4, 0.4]} p={[0, 3.55, 0]} m={wood} />
        <Bx g={[0.2, 1.1, 0.2]} p={[-2.2, 3.0, 0]} m={woodDark} r={[0, 0, -0.78]} /><Bx g={[0.2, 1.1, 0.2]} p={[2.2, 3.0, 0]} m={woodDark} r={[0, 0, 0.78]} />
        <Bx g={[0.4, 0.14, 0.5]} p={[-2.7, 0.07, 0]} m={woodDark} /><Bx g={[0.4, 0.14, 0.5]} p={[2.7, 0.07, 0]} m={woodDark} />
        <Cy r={0.012} h={0.5} p={[i % 2 ? -1.0 : 1.0, 3.2, 0]} m={M("#2a2018", null, 0.5)} s={5} /><Ph id="Lantern_01" p={[i % 2 ? -1.0 : 1.0, 2.58, 0]} h={0.5} emissive={1.6} />
        <pointLight color="#ffb458" intensity={16} distance={9} decay={1.6} position={[i % 2 ? -1.0 : 1.0, 2.5, 0.2]} /><Glow p={[i % 2 ? -1.0 : 1.0, 2.8, 0]} s={2.6} c="#ffb458" o={0.4} />
        {i % 2 === 0 ? <><Bx g={[0.1, 2.6, 4.2]} p={[-2.55, 1.3, -2.1]} m={M("#6a4a2a", stx("planks", 0.5, 1), 0.8)} /><Bx g={[0.1, 2.6, 4.2]} p={[2.55, 1.3, -2.1]} m={M("#6a4a2a", stx("planks", 0.5, 1), 0.8)} /></> : null}
      </group>)}
      {/* rails and ties */}
      {Array.from({ length: 38 }, (_, i) => <Bx key={i} g={[1.5, 0.08, 0.2]} p={[0, 0.04, 9 - i * 0.8]} m={woodDark} />)}
      {[-0.55, 0.55].map((x) => <Bx key={x} g={[0.07, 0.1, 40]} p={[x, 0.12, -9]} m={steel()} />)}
      {/* two ore carts heaped with gold */}
      {[3.2, -4.6].map((z, k) => <group key={z} position={[0, 0, z]} rotation={[0, k ? 0.04 : 0, 0]}>
        <Bx g={[1.3, 0.6, 1.7]} p={[0, 0.62, 0]} m={M("#6a4a30", stx("planks", 0.6, 0.4), 0.55, undefined, 1, { metalness: 0.2 })} /><Bx g={[1.4, 0.08, 1.8]} p={[0, 0.94, 0]} m={steel()} />
        {[-0.6, 0.6].map((x) => [-0.55, 0.55].map((z2) => <Cy key={`${x}${z2}`} r={0.2} h={0.1} p={[x * 0.95, 0.22, z2]} m={steel()} rot={[0, 0, Math.PI / 2]} s={18} />))}
        <group position={[0, 0.98, 0]}>{Array.from({ length: 70 }, (_, i) => nug(i, k))}</group><pointLight color="#ffd060" intensity={5} distance={3.5} decay={1.7} position={[0, 1.5, 0]} />
      </group>)}
      {/* barrels, crates, tools */}
      <Ph id="Barrel_01" p={[-2.2, 0, 4.4]} h={1.0} /><Ph id="wine_barrel_01" p={[-2.0, 0, 3.0]} h={1.0} r={1} /><Ph id="barrel_03" p={[2.2, 0, 1.0]} h={0.95} /><Ph id="Barrel_01" p={[2.1, 0, -0.4]} h={1.0} r={2} />
      {[[2.0, 5.2, 0], [2.1, 5.2, 1], [1.95, 5.3, 2]].map(([x, z, k], i) => <group key={i} position={[x, (k as number) * 0.5, z]} rotation={[0, (k as number) * 0.25, 0]}><Bx g={[0.8, 0.5, 0.6]} p={[0, 0.25, 0]} m={M("#b8864a", stx("planks", 0.5, 0.4), 0.8)} /><mesh position={[0, 0.25, 0.305]}><planeGeometry args={[0.6, 0.3]} /><meshStandardMaterial map={stx2("crateLabel")} roughness={0.8} /></mesh><Bx g={[0.82, 0.06, 0.62]} p={[0, 0.5, 0]} m={M("#8a5a30", null, 0.8)} /></group>)}
      <group position={[-2.5, 0, -2.0]} rotation={[0, 0.3, 0.18]}><Cy r={0.025} h={1.4} p={[0, 0.7, 0]} m={M("#7a4a26", null, 0.6)} s={8} /><Bx g={[0.7, 0.07, 0.07]} p={[0, 1.38, 0]} m={steel()} /><Bx g={[0.1, 0.1, 0.06]} p={[0.36, 1.33, 0]} m={steel()} r={[0, 0, -0.5]} /></group>
      <group position={[-2.55, 0, -3.4]} rotation={[0, 0.2, -0.16]}><Cy r={0.025} h={1.4} p={[0, 0.7, 0]} m={M("#7a4a26", null, 0.6)} s={8} /><Bx g={[0.34, 0.42, 0.04]} p={[0, 0.06, 0]} m={steel()} /></group>
      {/* the bright exit with its sign, light shaft, dust */}
      <mesh position={[0, 1.8, -26]}><planeGeometry args={[7, 5]} /><meshBasicMaterial color="#fff4d0" /></mesh><Glow p={[0, 1.8, -25.6]} s={16} c="#fff0c0" o={0.8} />
      <mesh position={[0, 3.6, -21.4]}><planeGeometry args={[4.6, 1.15]} /><meshStandardMaterial map={stx2("mineSign")} roughness={0.7} /></mesh>
      <mesh position={[0, 1.8, -14]}><boxGeometry args={[4.8, 3.4, 22]} /><meshBasicMaterial color="#fff0c0" transparent opacity={0.05} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.BackSide} /></mesh>
      {Array.from({ length: 130 }, (_, i) => <Sp key={i} r={0.012 + r() * 0.012} p={[-2 + r() * 4, 0.2 + r() * 3, 8 - r() * 28]} m={M("#fff2c8", null, 0.9, "#fff2c8", 2)} />)}
      {/* miners */}
      <Blob p={[-0.9, 0.02, 0.2]} s={1.7} o={0.8} /><Blob p={[1.0, 0.02, -1.4]} s={1.6} o={0.8} />
      <Char look="coupon" t={t} p={[-0.9, 0, 0.2]} cam={[0, 1.5, 9]} scale={1.18} tint="#ffe6c0" seed={7} face={face("grin", t, 7)} pose="idle" />
      <Char look="jo" t={t} p={[1.0, 0, -1.4]} cam={[0, 1.5, 9]} scale={1.14} tint="#ffe6c0" seed={8} face={face("smug", t, 8)} pose="idle" />
      <hemisphereLight args={["#ffd8a0", "#4a3018", 0.55]} />
      <spotLight color="#fff0c8" intensity={260} position={[0, 2.8, -20]} angle={0.55} penumbra={0.5} decay={1.3} distance={34} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0005} />
    </group>
  );
};

/* ---------------------------------------------------------------- two armies on a green field: scale by instancing */
const Army: React.FC<{ x0: number; z0: number; cols: number; rows: number; col: string; dir: 1 | -1; seed: number }> = ({ x0, z0, cols, rows, col, dir, seed }) => {
  const n = cols * rows; const refs = { body: React.useRef<THREE.InstancedMesh>(null), head: React.useRef<THREE.InstancedMesh>(null), hull: React.useRef<THREE.InstancedMesh>(null), spear: React.useRef<THREE.InstancedMesh>(null), shield: React.useRef<THREE.InstancedMesh>(null), hat: React.useRef<THREE.InstancedMesh>(null) };
  React.useLayoutEffect(() => {
    const r = rnd(seed); const m = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler();
    let i = 0; const set = (ref: React.RefObject<THREE.InstancedMesh>, k: number, p: V3, s: V3, rot: [number, number, number] = [0, 0, 0]) => { e.set(...rot); q.setFromEuler(e); m.compose(new THREE.Vector3(...p), q, new THREE.Vector3(...s)); ref.current!.setMatrixAt(k, m); };
    for (let c = 0; c < cols; c++) for (let rr = 0; rr < rows; rr++) {
      const sc = 0.92 + r() * 0.2; const x = x0 + dir * c * 0.95 + (r() - 0.5) * 0.18, z = z0 - rr * 1.1 + (r() - 0.5) * 0.2; const y = 0;
      set(refs.body, i, [x, 0.62 * sc, z], [0.36 * sc, 0.72 * sc, 0.3 * sc]);
      set(refs.hull, i, [x, 1.34 * sc, z], [0.4 * sc * 1.12, 0.4 * sc * 1.12, 0.4 * sc * 1.12]); set(refs.head, i, [x, 1.34 * sc, z], [0.4 * sc, 0.4 * sc, 0.4 * sc]);
      set(refs.hat, i, [x, 1.56 * sc, z], [0.46 * sc, 0.2 * sc, 0.46 * sc]);
      set(refs.spear, i, [x + 0.28 * sc, 1.3 * sc, z], [sc, sc * (0.9 + r() * 0.2), sc], [0, 0, (r() - 0.5) * 0.08]);
      set(refs.shield, i, [x - 0.3 * sc * dir, 0.92 * sc, z + 0.1], [sc, sc, sc], [0, dir * 0.5, 0]); void y; i++;
    }
    Object.values(refs).forEach((rf) => { if (rf.current) rf.current.instanceMatrix.needsUpdate = true; });
  }, [cols, rows, x0, z0, dir, seed]);
  return (
    <group>
      <instancedMesh ref={refs.body} args={[undefined, undefined, n]} castShadow><capsuleGeometry args={[0.5, 0.9, 4, 10]} /><meshStandardMaterial color={col} roughness={0.7} /></instancedMesh>
      <instancedMesh ref={refs.hull} args={[undefined, undefined, n]}><sphereGeometry args={[1, 16, 12]} /><meshBasicMaterial color="#2a1a1e" side={THREE.BackSide} /></instancedMesh>
      <instancedMesh ref={refs.head} args={[undefined, undefined, n]} castShadow><sphereGeometry args={[1, 16, 12]} /><meshStandardMaterial color="#f8efe2" roughness={0.6} /></instancedMesh>
      <instancedMesh ref={refs.hat} args={[undefined, undefined, n]} castShadow><cylinderGeometry args={[0.5, 0.9, 1, 14]} /><meshStandardMaterial color="#9aa2ae" metalness={0.8} roughness={0.3} /></instancedMesh>
      <instancedMesh ref={refs.spear} args={[undefined, undefined, n]} castShadow><cylinderGeometry args={[0.018, 0.018, 2.6, 5]} /><meshStandardMaterial color="#8a6a40" roughness={0.6} /></instancedMesh>
      <instancedMesh ref={refs.shield} args={[undefined, undefined, n]} castShadow><cylinderGeometry args={[0.3, 0.3, 0.05, 14]} /><meshStandardMaterial color={col} metalness={0.5} roughness={0.35} emissive={col} emissiveIntensity={0.12} /></instancedMesh>
    </group>
  );
};
const Banner: React.FC<{ p: V3; col: string; sign: string }> = ({ p, col, sign }) => (
  <group position={p}><Cy r={0.05} h={5.2} p={[0, 2.6, 0]} m={M("#6a4a26", null, 0.6)} s={8} /><Sp r={0.1} p={[0, 5.3, 0]} m={M("#f0c030", null, 0.3, undefined, 1, { metalness: 0.8 })} />
    <mesh position={[0.7, 4.3, 0]}><planeGeometry args={[1.4, 1.8]} /><meshStandardMaterial color={col} side={THREE.DoubleSide} roughness={0.8} /></mesh><mesh position={[0.7, 4.3, 0.01]}><circleGeometry args={[0.38, 24]} /><meshStandardMaterial color="#f4ecd8" side={THREE.DoubleSide} /></mesh>
    <mesh position={[0.7, 4.3, 0.02]}><ringGeometry args={[0.2, 0.3, 24]} /><meshStandardMaterial color={sign} side={THREE.DoubleSide} /></mesh></group>
);
export const TwoArmies: React.FC<{ t: number }> = ({ t }) => {
  const r = rnd(5);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[400, 400]} /><meshStandardMaterial map={stx2("lawn", 60, 60)} roughness={0.95} /></mesh>
      {/* the dirt road between the armies */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -20]} receiveShadow><planeGeometry args={[2.6, 120]} /><meshStandardMaterial map={stx2("rockWall", 1, 60)} color="#c8a878" roughness={1} /></mesh>
      <Army x0={-2.3} z0={-6} cols={7} rows={24} col="#d83a3a" dir={-1} seed={1} /><Army x0={2.3} z0={-6} cols={7} rows={24} col="#2aa8a8" dir={1} seed={2} />
      <Banner p={[-3.6, 0, -4]} col="#d83a3a" sign="#8a1a1a" /><Banner p={[3.6, 0, -4]} col="#2aa8a8" sign="#0a5a5a" />
      <Banner p={[-9.5, 0, -12]} col="#d83a3a" sign="#8a1a1a" /><Banner p={[9.5, 0, -12]} col="#2aa8a8" sign="#0a5a5a" />
      {/* the two leaders, close to the camera */}
      <Blob p={[-1.3, 0.02, 4]} s={1.8} o={0.7} /><Blob p={[1.3, 0.02, 4]} s={1.8} o={0.7} />
      <Char look="coupon" t={t} p={[-1.3, 0, 12]} cam={[0, 3.0, 27]} scale={1.25} tint="#fff0d8" seed={3} face={face("smug", t, 3)} pose="idle" handR={<Cy r={0.02} h={2.3} p={[0, 0.7, 0]} m={M("#8a6a40", null, 0.6)} s={6} />} />
      <Char look="ombud" t={t} p={[1.3, 0, 12]} cam={[0, 3.0, 27]} scale={1.25} tint="#fff0d8" seed={4} face={face("deadpan", t, 4)} pose="idle" handL={<mesh position={[0, -0.02, 0.05]}><cylinderGeometry args={[0.32, 0.32, 0.05, 20]} /><meshStandardMaterial color="#2aa8a8" metalness={0.6} roughness={0.3} /></mesh>} />
      {/* castle, far trees, flowers */}
      <group position={[0, 0, -78]}>{[-34, -17, 0, 17, 34].map((x, i) => <group key={x} position={[x, 0, 0]}><Bx g={[6, 10 + (i % 2) * 5, 6]} p={[0, 5 + (i % 2) * 2.5, 0]} m={M("#cfc8d8", null, 0.9)} /><mesh position={[0, 11 + (i % 2) * 5 + 2, 0]}><coneGeometry args={[4.4, 6, 4]} /><meshStandardMaterial color={["#d83a3a", "#2aa8a8", "#8a5ad0", "#e8a02a", "#3a8ad8"][i]} roughness={0.7} /></mesh></group>)}<Bx g={[60, 7, 4]} p={[0, 3.5, 6]} m={M("#c4bccc", null, 0.9)} /></group>
      {Array.from({ length: 40 }, (_, i) => <Tree key={i} name={["PineTree_1", "NormalTree_1", "MapleTree_1", "BirchTree_1"][i % 4]} h={9 + (i % 5)} p={[(i < 20 ? -1 : 1) * (22 + r() * 46), 0, -4 - r() * 60]} ry={i} tint={["#9ad860", "#4aa86a", "#f0e070", "#7ac860"][i % 4]} />)}
      {Array.from({ length: 200 }, (_, i) => <group key={i} position={[(r() - 0.5) * 36, 0, 12 - r() * 50]}><Cy r={0.01} h={0.3} p={[0, 0.15, 0]} m={M("#3a8a3a", null, 0.8)} s={4} /><Sp r={0.06} p={[0, 0.32, 0]} m={M(["#fff8a0", "#ffffff", "#f6a0c0", "#f08a3a"][i % 4], null, 0.7)} sc={[1, 0.5, 1]} /></group>)}
      {[[-80, -150, 1], [-20, -170, 1.4], [50, -160, 1.1], [110, -145, 1.2]].map(([x, z, k], i) => <mesh key={i} position={[x, 8, z]} scale={[48 * k, 22 * k, 30]}><sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={['#7aa86a', '#6a9a6a', '#86b078', '#74a064'][i]} roughness={1} /></mesh>)}
      {Array.from({ length: 9 }, (_, i) => <Glow key={i} p={[-90 + i * 24, 48 + (i % 3) * 8, -150]} s={44 + (i % 4) * 8} c="#ffffff" o={0.55} />)}
      <hemisphereLight args={["#bfe0ff", "#6a9a48", 1.0]} />
      <directionalLight color="#fff0d0" intensity={2.4} position={[-18, 26, 14]} castShadow shadow-mapSize-width={4096} shadow-mapSize-height={4096} shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={24} shadow-camera-bottom={-34} shadow-camera-near={1} shadow-camera-far={90} />
    </group>
  );
};
