import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, Glow, M, Blob, type V3 } from "../eiffel/kit";
import { sx3, COUNTRY_KEYS } from "./tx3";
import { stx } from "../showcase/tx";
import { stx2 } from "../showcase/tx2";
import { Ph } from "../showcase/ph";
import { rnd } from "../eiffel/tex";

/* ============================================================ 1. the Arctic hillside with the vault entrance */
const sstep = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export const ridge = (x: number, z: number) => {
  const slope = Math.max(0, (-z - 4) * 0.5);
  const hump = Math.max(0, -z - 4) * 0.12;
  const n = Math.sin(x * 0.11 + 1.3) * 3.2 + Math.sin(x * 0.27 + z * 0.12) * 1.6 + Math.sin(z * 0.19 + x * 0.05) * 1.8 + Math.sin(x * 0.6 + z * 0.4) * 0.35;
  const base = slope + n * hump;
  const d = Math.max(Math.abs(x) - 9, z + 3, -14 - z, 0); // distance outside the flat platform
  const w = 1 - sstep(0, 5, d);
  return base * (1 - w) + 3.2 * w;
};
const Terrain: React.FC = () => {
  const geo = React.useMemo(() => {
    const g = new THREE.PlaneGeometry(260, 200, 170, 130); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) - 40; p.setY(i, ridge(x, z)); p.setZ(i, z); }
    g.computeVertexNormals(); const nrm = g.attributes.normal; const col: number[] = [];
    for (let i = 0; i < p.count; i++) { const steep = 1 - nrm.getY(i); const y = p.getY(i); const rockK = sstep(0.18, 0.4, steep) * 0.85; const snow = new THREE.Color("#e4edf8"); const rock = new THREE.Color("#7a8494"); const c = snow.clone().lerp(rock, rockK); const sh = 0.9 + 0.1 * Math.sin(p.getX(i) * 0.7 + p.getZ(i) * 0.5); c.multiplyScalar(sh * (0.92 + 0.08 * Math.min(1, y / 20))); col.push(c.r, c.g, c.b); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); return g;
  }, []);
  return <mesh geometry={geo} receiveShadow castShadow><meshStandardMaterial vertexColors map={sx3("snow", 40, 30)} bumpMap={sx3("frostBump", 60, 45)} bumpScale={2.5} roughness={0.92} /></mesh>;
};
export const ArcticHill: React.FC<{ t: number; night?: boolean }> = ({ t, night = true }) => {
  const r = rnd(4); const concrete = M("#ffffff", sx3("concrete", 2, 1), 0.7);
  const flick = 0.85 + 0.15 * Math.sin(t * 7);
  return (
    <group>
      <Terrain />
      {/* the entrance: a long concrete wedge cut into the mountain, glowing art on the face, steel door, sign plate */}
      <group position={[0, 3.2, -9]}>
        <mesh position={[0, 1.4, 0]} castShadow receiveShadow><boxGeometry args={[9, 2.8, 5]} /><meshStandardMaterial map={sx3("concrete", 3, 1)} roughness={0.75} /></mesh>
        <mesh position={[0, 3.05, 1.2]} rotation={[0.42, 0, 0]} castShadow><boxGeometry args={[9.4, 0.4, 5.6]} /><meshStandardMaterial map={sx3("concrete", 3, 1)} roughness={0.7} /></mesh>
        <Bx g={[9.5, 0.4, 0.5]} p={[0, 0.0, 2.7]} m={concrete} />
        {/* the glowing prism art along the roof edge and face */}
        {Array.from({ length: 22 }, (_, i) => <mesh key={i} position={[-4.1 + i * 0.39, 3.05 + Math.sin(i) * 0.02, 3.4]} rotation={[0.42, 0, 0]}><boxGeometry args={[0.07, 0.14, 4.6]} /><meshStandardMaterial color={["#bff4ff", "#ffe9a8", "#cfe8ff", "#ffffff"][i % 4]} emissive={["#6adfff", "#ffd36a", "#9ad0ff", "#ffffff"][i % 4]} emissiveIntensity={0.9 * flick} metalness={0.8} roughness={0.15} /></mesh>)}
        <mesh position={[0, 1.25, 2.52]}><boxGeometry args={[2.2, 2.4, 0.2]} /><meshStandardMaterial color="#aab4c0" metalness={0.8} roughness={0.35} /></mesh>
        <mesh position={[0, 1.25, 2.64]}><boxGeometry args={[1.8, 2.0, 0.08]} /><meshStandardMaterial color="#2a3038" metalness={0.7} roughness={0.5} /></mesh>
        <Bx g={[0.2, 0.16, 0.12]} p={[0.55, 1.2, 2.72]} m={M("#d8dde6", null, 0.3, undefined, 1, { metalness: 0.9 })} />
        <mesh position={[0, 0.2, 2.8]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3.2, 1.6]} /><meshBasicMaterial color="#ffe6a8" transparent opacity={0.35} /></mesh>
        <Sp r={0.16} p={[1.7, 2.2, 2.75]} m={M("#fff0c8", null, 0.3, "#ffe090", 3)} /><Glow p={[1.7, 2.2, 2.9]} s={3.4} c="#ffd890" o={0.7 * flick} />
        <Sp r={0.16} p={[-1.7, 2.2, 2.75]} m={M("#fff0c8", null, 0.3, "#ffe090", 3)} /><Glow p={[-1.7, 2.2, 2.9]} s={3.4} c="#ffd890" o={0.7 * flick} />
        <pointLight color="#ffd890" intensity={55} distance={16} decay={1.6} position={[0, 2.4, 4.4]} />
        <pointLight color="#7ad8ff" intensity={30} distance={14} decay={1.5} position={[0, 3.8, 4.2]} />
        <mesh position={[0, 3.0, 2.95]} rotation={[0, 0, 0]}><planeGeometry args={[3.2, 0.5]} /><meshStandardMaterial color="#e8ecf2" roughness={0.4} metalness={0.3} /></mesh>
      </group>
      {/* service road, snow poles, fence, drifts and rocks so the hillside is never empty */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 6]}><planeGeometry args={[3.4, 40]} /><meshStandardMaterial map={stx2("asphalt", 2, 8)} roughness={0.9} /></mesh>
      {Array.from({ length: 12 }, (_, i) => <group key={i} position={[-2.4, 0.05, 20 - i * 3.6]}><Cy r={0.04} h={1.6} p={[0, 0.8, 0]} m={M("#c82a2a", null, 0.6)} s={6} /><Bx g={[0.2, 0.34, 0.03]} p={[0, 1.55, 0]} m={M("#f6f6f0", null, 0.5)} /></group>)}
      {Array.from({ length: 240 }, (_, i) => { const x = (r() - 0.5) * 80, z = -4 + r() * 22 - (i % 3) * 5; const s = 0.18 + Math.pow(r(), 2) * 1.1; return <mesh key={i} position={[x, ridge(x, z) + s * 0.25, z]} rotation={[r() * 2, r() * 6, 0]} scale={[1, 0.6, 1]} castShadow receiveShadow><dodecahedronGeometry args={[s, 0]} /><meshStandardMaterial bumpMap={sx3("frostBump", 1, 1)} bumpScale={5} color={["#e4ecf6", "#a8b0bc", "#c4bcae", "#b4bece"][i % 4]} emissive="#141c30" emissiveIntensity={0.5} roughness={0.9} flatShading /></mesh>; })}
      {Array.from({ length: 30 }, (_, i) => { const x = (r() - 0.5) * 60, z = r() * 20 - 8; return <mesh key={`d${i}`} position={[x, ridge(x, z) + 0.05, z]} scale={[3 + r() * 3, 0.5, 1.4 + r() * 1.4]}><sphereGeometry args={[0.9, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#f4f8ff" roughness={0.9} /></mesh>; })}
      {/* distant town lights down in the valley */}
      {Array.from({ length: 40 }, (_, i) => <group key={i} position={[-26 + (i % 20) * 2.8 + r() * 0.8, 0.5, 52 + Math.floor(i / 20) * 4 + r() * 2]}><Bx g={[1.6, 1.0 + r() * 0.8, 1.4]} p={[0, 0.7, 0]} m={M(["#c8d4e8", "#e8c8a8", "#b8c8e0", "#e0e4ec"][i % 4], null, 0.8)} /><mesh position={[0, 1.55 + r() * 0.3, 0]} rotation={[0, 0, Math.PI / 4]} scale={[1, 1, 1.5]}><boxGeometry args={[1.0, 1.0, 1]} /><meshStandardMaterial color="#f2f6ff" roughness={0.9} /></mesh><Bx g={[0.3, 0.3, 0.04]} p={[0.2, 0.8, 0.72]} m={M("#ffcf78", null, 0.4, "#ffcf78", 2)} cast={false} /></group>)}
      {/* sky dome with stars and aurora */}
      <mesh position={[0, 0, 0]} rotation={[0, 0.6, 0]}><sphereGeometry args={[220, 40, 24]} /><meshBasicMaterial map={sx3("aurora")} side={THREE.BackSide} fog={false} /></mesh>
      {night ? <>
        <hemisphereLight args={["#7a96e0", "#2a3452", 1.5]} />
        <directionalLight color="#a8c0ff" intensity={1.8} position={[-18, 30, 20]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={24} shadow-camera-bottom={-18} shadow-camera-near={1} shadow-camera-far={120} />
      </> : null}
      {Array.from({ length: 260 }, (_, i) => <mesh key={`s${i}`} position={[(((i * 37) % 60) - 30) + Math.sin(t * 0.8 + i) * 0.3, 14 - ((t * (0.6 + (i % 5) * 0.12) + i * 1.7) % 14) + 0.2, 8 + (((i * 53) % 24) - 12) * 0.9]}><sphereGeometry args={[0.025 + (i % 4) * 0.01, 5, 4]} /><meshBasicMaterial color="#f4f8ff" /></mesh>)}
    </group>
  );
};


/** real 3D stones: flattened low-poly boulders that stand out of a surface, with varied grey/brown/blue tones and a bump-mapped skin */
export const Stones: React.FC<{ n: number; x0: number; x1: number; y0: number; y1: number; z: number; smin?: number; smax?: number; seed?: number; skip?: number[][]; depth?: number }> = ({ n, x0, x1, y0, y1, z, smin = 0.12, smax = 0.4, seed = 1, skip = [], depth = 0.6 }) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  const items = React.useMemo(() => {
    const r = rnd(seed); const out: { p: V3; s: V3; rot: V3; c: THREE.Color }[] = []; let tries = 0;
    while (out.length < n && tries < n * 6) { tries++; const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); if (skip.some(([a, b, c, d]) => x > a && x < b && y > c && y < d)) continue;
      const sz = smin + Math.pow(r(), 1.6) * (smax - smin); const tone = 0.62 + r() * 0.5; const hue = r(); const c = new THREE.Color().setRGB(tone * (0.9 + 0.1 * hue), tone * (0.88 + 0.08 * hue), tone * (0.86 + 0.12 * (1 - hue))); c.convertSRGBToLinear();
      out.push({ p: [x, y, z + (r() - 0.3) * 0.08], s: [sz * (0.9 + r() * 0.5), sz * (0.55 + r() * 0.35), sz * depth], rot: [r() * 0.5, r() * 0.5, r() * 6.3], c }); }
    return out;
  }, [n, x0, x1, y0, y1, z, smin, smax, seed, depth, JSON.stringify(skip)]);
  React.useLayoutEffect(() => { const m = ref.current; if (!m) return; const mat = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler(); items.forEach((it, i) => { e.set(...it.rot); q.setFromEuler(e); mat.compose(new THREE.Vector3(...it.p), q, new THREE.Vector3(...it.s)); m.setMatrixAt(i, mat); m.setColorAt(i, it.c); }); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }, [items]);
  return <instancedMesh ref={ref} args={[undefined, undefined, items.length]} castShadow receiveShadow><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#d6d2cc" bumpMap={sx3("frostBump", 1, 1)} bumpScale={6} roughness={0.85} emissive="#202024" emissiveIntensity={0.5} flatShading /></instancedMesh>;
};

/* ============================================================ 2. cutaway of the mountain: permafrost layers, tunnel, chambers, thermometer */
export const MountainCutaway: React.FC<{ t: number; reveal?: number }> = ({ t, reveal = 1 }) => {
  const r = rnd(8);
  return (
    <group>
      <mesh position={[0, -2.9, 0]} castShadow receiveShadow><boxGeometry args={[16, 6.4, 1.6]} /><meshStandardMaterial map={sx3("frostRock", 3, 2)} bumpMap={sx3("frostBump", 3, 2)} bumpScale={5} color="#b6c4d4" roughness={0.95} /></mesh>
      <Stones n={380} x0={-7.9} x1={7.9} y0={-5.9} y1={-0.2} z={0.84} smin={0.14} smax={0.36} seed={5} skip={[[-7.0, -0.2, -2.1, -0.5], [0.0, 5.4, -4.9, -0.5], [-1.4, 0.2, -4.7, -0.5], [-7.7, -6.3, -3.7, -0.3]]} />
      <Stones n={160} x0={-7.9} x1={7.9} y0={-5.9} y1={-0.2} z={0.9} smin={0.08} smax={0.2} seed={9} skip={[[-7.0, -0.2, -2.1, -0.5], [0.0, 5.4, -4.9, -0.5], [-1.4, 0.2, -4.7, -0.5], [-7.7, -6.3, -3.7, -0.3]]} />
      {/* permafrost band + snow cap */}
      <mesh position={[0, -2.2, 0.82]}><planeGeometry args={[16, 2.6]} /><meshStandardMaterial color="#a8d4f0" transparent opacity={0.28} roughness={0.2} /></mesh>
      {Array.from({ length: 70 }, (_, i) => <mesh key={i} position={[-7.5 + r() * 15, -4 + r() * 4, 0.83]} rotation={[0, 0, r() * 3]}><planeGeometry args={[0.1 + r() * 0.3, 0.02 + r() * 0.04]} /><meshBasicMaterial color="#e8f6ff" transparent opacity={0.8} /></mesh>)}
      <mesh position={[0, 0.2, 0]} receiveShadow><boxGeometry args={[16.2, 0.5, 1.7]} /><meshStandardMaterial map={sx3("snow" as any, 6, 1)} roughness={0.9} /></mesh>
      {/* the tunnel: lit corridor going into the rock, then three chambers with shelves of seed boxes */}
      <Bx g={[6.0, 0.9, 0.2]} p={[-3.6, -1.3, 0.86]} m={M("#1c2230", null, 0.9)} />
      <Bx g={[5.6, 0.7, 0.05]} p={[-3.6, -1.3, 0.97]} m={M("#fff4d0", null, 0.4, "#ffe9b0", 1.2)} />
      {[0, 1, 2].map((k) => <group key={k} position={[2.6 + (k % 2) * 0.4, -1.6 - k * 1.2, 0.88]}>
        <Bx g={[4.4, 0.95, 0.12]} p={[0, 0, 0]} m={M("#1c2230", null, 0.9)} />
        {Array.from({ length: 11 }, (_, i) => <mesh key={i} position={[-1.95 + i * 0.39, 0.04, 0.08]}><boxGeometry args={[0.32, 0.5, 0.06]} /><meshStandardMaterial map={sx3(COUNTRY_KEYS[(i + k * 3) % COUNTRY_KEYS.length])} roughness={0.6} emissive="#223048" emissiveIntensity={0.3} /></mesh>)}
      </group>)}
      <Bx g={[0.9, 3.4, 0.2]} p={[-0.6, -2.6, 0.88]} m={M("#1c2230", null, 0.9)} r={[0, 0, -0.1]} />
      {/* thermometer on the left with a frozen blue mercury level */}
      <group position={[-7.0, -2.0, 0.95]}><Bx g={[0.5, 2.4, 0.08]} p={[0, 0, 0]} m={M("#f4f0e4", null, 0.4)} /><Bx g={[0.12, 1.9, 0.04]} p={[0, 0.0, 0.05]} m={M("#c8d0d8", null, 0.3)} /><Bx g={[0.12, 0.9 * reveal, 0.05]} p={[0, -0.95 + 0.45 * reveal, 0.07]} m={M("#4a9af0", null, 0.3, "#4a9af0", 0.8)} /><Sp r={0.2} p={[0, -1.1, 0.07]} m={M("#4a9af0", null, 0.3, "#4a9af0", 0.8)} /></group>
      <Glow p={[2.8, -2.4, 1.1]} s={5} c="#9ad8ff" o={0.22} />
      <pointLight color="#bfe4ff" intensity={14} distance={8} decay={1.6} position={[2.6, -2.4, 2.6]} />
      <pointLight color="#ffe9b0" intensity={10} distance={7} decay={1.6} position={[-3.6, -1.0, 2.2]} />
      <hemisphereLight args={["#7a98d8", "#1a2236", 0.8]} />
    </group>
  );
};

/* ============================================================ 3. the vault hall: racks of black seed boxes with country labels, pipes, strip lights, frost */
export const VaultHall: React.FC<{ t: number; racks?: boolean; len?: number }> = ({ t, racks = true, len = 40 }) => {
  const r = rnd(3);
  const meshes = React.useMemo(() => {
    const groups: Record<string, THREE.Matrix4[]> = {}; const m4 = new THREE.Matrix4();
    COUNTRY_KEYS.forEach((k) => (groups[k] = []));
    for (let side = -1; side <= 1; side += 2) for (let c = 0; c < Math.floor(len / 1.3); c++) for (let lv = 0; lv < 5; lv++) {
      const k = COUNTRY_KEYS[(c * 3 + lv * 5 + (side > 0 ? 7 : 0)) % COUNTRY_KEYS.length];
      m4.makeTranslation(side * 2.45, 0.55 + lv * 0.5, 2 - c * 1.3 + (r() - 0.5) * 0.04); groups[k].push(m4.clone());
    }
    return groups;
  }, [len]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -len / 2 + 3]} receiveShadow><planeGeometry args={[6.4, len + 8]} /><meshStandardMaterial map={sx3("concrete", 3, len / 3)} roughness={0.55} metalness={0.1} color="#b8c0cc" /></mesh>
      <mesh position={[-3.2, 2.0, -len / 2 + 3]}><boxGeometry args={[0.3, 4.2, len + 8]} /><meshStandardMaterial map={sx3("concrete", len / 4, 1)} roughness={0.8} color="#c4ccd8" /></mesh>
      <mesh position={[3.2, 2.0, -len / 2 + 3]}><boxGeometry args={[0.3, 4.2, len + 8]} /><meshStandardMaterial map={sx3("concrete", len / 4, 1)} roughness={0.8} color="#c4ccd8" /></mesh>
      <mesh position={[0, 4.1, -len / 2 + 3]}><boxGeometry args={[6.8, 0.3, len + 8]} /><meshStandardMaterial map={sx3("concrete", 2, len / 4)} roughness={0.8} color="#aab2be" /></mesh>
      {/* frost on the walls */}
      {Array.from({ length: 60 }, (_, i) => <mesh key={i} position={[(i % 2 ? 1 : -1) * 3.03, 0.6 + r() * 3.2, 4 - r() * len]} rotation={[0, (i % 2 ? -1 : 1) * Math.PI / 2, r() * 3]}><planeGeometry args={[0.2 + r() * 0.8, 0.1 + r() * 0.4]} /><meshBasicMaterial color="#e6f4ff" transparent opacity={0.35 + r() * 0.3} /></mesh>)}
      {/* pipes along the ceiling, strip lights, tiny signs */}
      {[-1.8, -1.45, 1.6].map((x, i) => <Cy key={i} r={0.06 + (i % 2) * 0.04} h={len + 8} p={[x, 3.85 - (i % 2) * 0.1, -len / 2 + 3]} m={M(["#c8d0da", "#8a98a8", "#d8b060"][i], null, 0.35, undefined, 1, { metalness: 0.75 })} rot={[Math.PI / 2, 0, 0]} s={12} />)}
      {Array.from({ length: Math.floor(len / 3.2) }, (_, i) => <group key={i} position={[0, 3.9, 3 - i * 3.2]}><Bx g={[0.4, 0.06, 1.6]} p={[0, 0, 0]} m={M("#eaf6ff", null, 0.3, "#d8efff", 1.4)} cast={false} /><pointLight color="#d8efff" intensity={9} distance={7} decay={1.7} position={[0, -0.4, 0]} /></group>)}
      {racks ? <>{[-1, 1].map((s) => <group key={s}>
        {Array.from({ length: Math.floor(len / 1.3) + 1 }, (_, c) => <Bx key={c} g={[0.06, 2.7, 0.9]} p={[s * 2.45, 1.35, 2.65 - c * 1.3]} m={M("#6a7684", null, 0.4, undefined, 1, { metalness: 0.7 })} />)}
        {[0.3, 0.8, 1.3, 1.8, 2.3, 2.8].map((y, i) => <Bx key={i} g={[0.9, 0.05, len + 2]} p={[s * 2.45, y, -len / 2 + 3]} m={M("#7a8694", null, 0.4, undefined, 1, { metalness: 0.7 })} />)}
      </group>)}
        {COUNTRY_KEYS.map((k) => <Boxes key={k} mats={meshes[k]} k={k} />)}</> : null}
      <hemisphereLight args={["#cfe4ff", "#3a4658", 0.8]} />
    </group>
  );
};
const Boxes: React.FC<{ mats: THREE.Matrix4[]; k: string }> = ({ mats, k }) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(() => { const m = ref.current; if (!m) return; mats.forEach((mat, i) => m.setMatrixAt(i, mat)); m.instanceMatrix.needsUpdate = true; }, [mats]);
  const tex = sx3(k);
  const mats6 = React.useMemo(() => [0, 1, 2, 3, 4, 5].map((i) => i === 0 || i === 1 ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }) : new THREE.MeshStandardMaterial({ color: "#24272e", roughness: 0.7 })), [tex]);
  void mats6;
  return <instancedMesh ref={ref} args={[undefined, undefined, mats.length]} castShadow><boxGeometry args={[0.7, 0.42, 0.55]} /><meshStandardMaterial map={tex} roughness={0.6} /></instancedMesh>;
};

/* ============================================================ 4. seed table: piles of rice, wheat, beans, potatoes, labelled bowls */
const Pile: React.FC<{ p: V3; n: number; color: string; size: [number, number, number]; spread: number; seed: number; hi?: string }> = ({ p, n, color, size, spread, seed, hi }) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(() => { const m = ref.current; if (!m) return; const r = rnd(seed); const mat = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler(); for (let i = 0; i < n; i++) { const a = r() * 6.283, rr = Math.sqrt(r()) * spread; const h = Math.max(0, 1 - (rr / spread) ** 2) * spread * 0.6; e.set(r() * 3, r() * 3, r() * 3); q.setFromEuler(e); mat.compose(new THREE.Vector3(Math.cos(a) * rr, h * r() + size[1], Math.sin(a) * rr), q, new THREE.Vector3(size[0], size[1], size[2])); m.setMatrixAt(i, mat); } m.instanceMatrix.needsUpdate = true; }, [n, spread, seed, size]);
  return <group position={p}><instancedMesh ref={ref} args={[undefined, undefined, n]} castShadow><sphereGeometry args={[1, 10, 7]} /><meshStandardMaterial color={color} roughness={0.55} emissive={hi ?? "#000"} emissiveIntensity={0.1} /></instancedMesh></group>;
};
export const SeedTable: React.FC = () => {
  const items: { x: number; name: string; n: number; col: string; sz: [number, number, number]; sp: number }[] = [
    { x: -1.8, name: "RICE", n: 420, col: "#f6f0dc", sz: [0.025, 0.012, 0.012], sp: 0.5 }, { x: -0.6, name: "WHEAT", n: 360, col: "#d8a850", sz: [0.03, 0.014, 0.014], sp: 0.5 },
    { x: 0.6, name: "BEANS", n: 200, col: "#a8321e", sz: [0.05, 0.03, 0.03], sp: 0.5 }, { x: 1.8, name: "POTATO", n: 40, col: "#b8864a", sz: [0.16, 0.1, 0.1], sp: 0.5 },
  ];
  return (
    <group>
      <Bx g={[6.2, 0.14, 2.2]} p={[0, 0.85, 0]} m={M("#ffffff", stx("planks", 1.4, 0.5), 0.5)} />
      {[-2.8, 2.8].map((x) => [-0.9, 0.9].map((z) => <Bx key={`${x}${z}`} g={[0.14, 0.85, 0.14]} p={[x, 0.42, z]} m={M("#5a3a1a", null, 0.6)} />))}
      {items.map((it, i) => <group key={it.name} position={[it.x, 0.92, 0.1]}>
        <Cy r={0.55} rb={0.4} h={0.22} p={[0, 0.11, 0]} m={M(["#d8c8a8", "#c8b890", "#e0d0b0", "#bfae88"][i], null, 0.55)} s={26} />
        <Pile p={[0, 0.18, 0]} n={it.n} color={it.col} size={it.sz} spread={0.45} seed={i + 3} hi={it.col} />
        <Bx g={[0.62, 0.2, 0.03]} p={[0, 0.1, 0.52]} m={M("#f4efe0", null, 0.7)} cast={false} />
      </group>)}
      <Ph id="brass_pan_01" p={[-2.4, 0.92, -0.7]} h={0.18} /><Ph id="jug_01" p={[2.5, 0.92, -0.6]} h={0.4} />
      <Bx g={[0.9, 0.5, 0.6]} p={[0, 1.3, -0.9]} m={M("#24272e", sx3("seedBox") as any, 0.6)} />
    </group>
  );
};

/* ============================================================ 5. flip counter and calendar */
export const NumBoard: React.FC<{ value: number; digits?: number; p?: V3; s?: number; label?: string }> = ({ value, digits = 1, p = [0, 0, 0], s = 1, label }) => {
  const str = String(Math.max(0, Math.round(value))).padStart(digits, "0");
  return (
    <group position={p} scale={s}>
      <Bx g={[digits * 0.95 + 0.5, 1.5, 0.3]} p={[0, 0, 0]} m={M("#3a2a1a", stx("planks", 0.6, 0.3), 0.5)} />
      <Bx g={[digits * 0.95 + 0.3, 1.3, 0.1]} p={[0, 0, 0.16]} m={M("#c8a050", null, 0.35, undefined, 1, { metalness: 0.7 })} />
      {str.split("").map((d, i) => <mesh key={i} position={[(i - (digits - 1) / 2) * 0.95, 0, 0.23]}><planeGeometry args={[0.85, 1.15]} /><meshStandardMaterial map={sx3("dig" + d)} roughness={0.4} emissive="#ffffff" emissiveMap={sx3("dig" + d)} emissiveIntensity={0.7} /></mesh>)}
      {label ? <Bx g={[digits * 0.95, 0.3, 0.04]} p={[0, -0.95, 0.2]} m={M("#f4efe0", null, 0.7)} /> : null}
    </group>
  );
};

/* ============================================================ 6. the wrecked seed bank in Aleppo */
export const WreckedBank: React.FC<{ t: number }> = ({ t }) => {
  const r = rnd(12);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[16, 16]} /><meshStandardMaterial map={sx3("lab", 6, 6)} color="#a8a090" roughness={0.95} /></mesh>
      <mesh position={[0, 2.6, -6]}><boxGeometry args={[16, 5.2, 0.3]} /><meshStandardMaterial map={sx3("lab", 4, 2)} color="#b8b0a0" roughness={0.95} /></mesh>
      <mesh position={[-8, 2.6, 0]}><boxGeometry args={[0.3, 5.2, 16]} /><meshStandardMaterial map={sx3("lab", 4, 2)} color="#a8a090" roughness={0.95} /></mesh>
      <mesh position={[8, 2.6, 0]}><boxGeometry args={[0.3, 5.2, 16]} /><meshStandardMaterial map={sx3("lab", 4, 2)} color="#a8a090" roughness={0.95} /></mesh>
      {/* a hole blown in the back wall with hazy daylight, broken window frames */}
      <mesh position={[3.4, 2.6, -5.8]}><planeGeometry args={[3.6, 3.2]} /><meshBasicMaterial color="#fff2d0" /></mesh><Glow p={[3.4, 2.6, -5.4]} s={9} c="#ffe9b0" o={0.55} />
      {Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 6.283; return <mesh key={i} position={[3.4 + Math.cos(a) * (1.8 + r() * 0.4), 2.6 + Math.sin(a) * (1.6 + r() * 0.4), -5.85]} rotation={[r() * 3, r() * 3, r() * 3]}><dodecahedronGeometry args={[0.28 + r() * 0.3, 0]} /><meshStandardMaterial map={sx3("lab", 1, 1)} color="#9a9282" roughness={1} flatShading /></mesh>; })}
      {[-4.5, -1.2].map((x, i) => <group key={i} position={[x, 2.8, -5.8]}><Bx g={[2.2, 2.0, 0.2]} p={[0, 0, 0]} m={M("#3a3228", null, 0.9)} /><mesh position={[0, 0, 0.12]}><planeGeometry args={[1.9, 1.7]} /><meshBasicMaterial color="#e8e0c8" /></mesh><Bx g={[2.2, 0.1, 0.3]} p={[0, 0.0, 0.1]} m={M("#3a3228", null, 0.9)} /><Bx g={[0.1, 2.0, 0.3]} p={[0, 0, 0.1]} m={M("#3a3228", null, 0.9)} /></group>)}
      {/* shelves tipped over, scattered boxes and jars */}
      {[-5.5, 5.5].map((x, i) => <group key={i} position={[x, 0, -4.8]} rotation={[0, 0, i ? 0.16 : -0.1]}>{[0.4, 1.0, 1.6, 2.2].map((y) => <Bx key={y} g={[2.2, 0.06, 0.7]} p={[0, y, 0]} m={M("#6a6a70", null, 0.5, undefined, 1, { metalness: 0.6 })} />)}<Bx g={[0.06, 2.4, 0.7]} p={[-1.1, 1.2, 0]} m={M("#6a6a70", null, 0.5)} /><Bx g={[0.06, 2.4, 0.7]} p={[1.1, 1.2, 0]} m={M("#6a6a70", null, 0.5)} /></group>)}
      {Array.from({ length: 40 }, (_, i) => <mesh key={i} position={[-6 + r() * 12, 0.15, -4 + r() * 8]} rotation={[r() * 3, r() * 6, r() * 3]} castShadow><boxGeometry args={[0.5, 0.3, 0.4]} /><meshStandardMaterial map={sx3(COUNTRY_KEYS[i % COUNTRY_KEYS.length])} roughness={0.7} color="#bcb4a4" /></mesh>)}
      {Array.from({ length: 24 }, (_, i) => <mesh key={`j${i}`} position={[-6 + r() * 12, 0.1, -4 + r() * 8]} rotation={[0, r() * 6, Math.PI / 2 + (r() - 0.5) * 0.4]}><cylinderGeometry args={[0.1, 0.1, 0.3, 10]} /><meshStandardMaterial color="#d8e4e8" transparent opacity={0.5} roughness={0.1} /></mesh>)}
      {Array.from({ length: 60 }, (_, i) => <mesh key={`r${i}`} position={[-7 + r() * 14, 0.12 + r() * 0.2, -5 + r() * 9]} rotation={[r() * 3, r() * 3, r() * 3]} castShadow><dodecahedronGeometry args={[0.1 + r() * 0.35, 0]} /><meshStandardMaterial map={sx3("lab", 1, 1)} color="#a8a090" roughness={1} flatShading /></mesh>)}
      {/* overturned desk, hanging wires, sandbags, dust motes */}
      <Bx g={[2.6, 0.12, 1.2]} p={[2.4, 0.9, 1.0]} m={M("#6a4a2a", stx("planks", 1, 0.4), 0.7)} r={[0.5, 0.3, 0.7]} /><Bx g={[0.1, 1.0, 1.0]} p={[1.5, 0.45, 1.4]} m={M("#6a4a2a", null, 0.7)} r={[0.2, 0.3, 0.9]} />
      {[-3, -1, 1.5].map((x, i) => <Cy key={i} r={0.012} h={1.4 + i * 0.3} p={[x, 4.4 - (1.4 + i * 0.3) / 2, -3.5]} m={M("#1a1a1a", null, 0.6)} s={5} />)}
      {Array.from({ length: 140 }, (_, i) => <mesh key={`m${i}`} position={[-7 + r() * 14, 0.3 + r() * 4, -6 + r() * 12]}><sphereGeometry args={[0.014 + r() * 0.012, 5, 4]} /><meshBasicMaterial color="#fff0d0" transparent opacity={0.55} /></mesh>)}
      <spotLight color="#ffe6b0" intensity={260} position={[3.4, 4.2, -7]} angle={0.6} penumbra={0.6} decay={1.4} distance={26} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} />
      <hemisphereLight args={["#bda88a", "#4a4034", 0.7]} />
    </group>
  );
};

/* ============================================================ 7. a field where the saved seeds are planted again */
const Leaf = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.12, 0.1, 0.16, 0.3, 0, 0.5); s.bezierCurveTo(-0.16, 0.3, -0.12, 0.1, 0, 0); return new THREE.ShapeGeometry(s); })();
export const SproutField: React.FC<{ t: number }> = ({ t }) => {
  const r = rnd(7);
  const ref = React.useRef<THREE.InstancedMesh>(null); const N = 900;
  React.useLayoutEffect(() => { const m = ref.current; if (!m) return; const mat = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler(); const rr = rnd(2); for (let i = 0; i < N; i++) { const row = i % 18, col = Math.floor(i / 18); e.set(-0.6 + rr() * 0.3, rr() * 6.3, 0.2 * (rr() - 0.5)); q.setFromEuler(e); const sc = 0.7 + rr() * 0.7; mat.compose(new THREE.Vector3(-8 + col * 0.34 + (rr() - 0.5) * 0.08, 0.04, -6 + row * 0.9 + (rr() - 0.5) * 0.06), q, new THREE.Vector3(sc * 0.55, sc * 0.55, sc * 0.55)); m.setMatrixAt(i, mat); } m.instanceMatrix.needsUpdate = true; }, []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[80, 60]} /><meshStandardMaterial map={sx3("fieldDirt", 14, 10)} roughness={0.95} /></mesh>
      <instancedMesh ref={ref} args={[undefined, undefined, N]} castShadow><primitive object={Leaf} attach="geometry" /><meshStandardMaterial color="#58b83e" side={THREE.DoubleSide} roughness={0.6} emissive="#2a6a1a" emissiveIntensity={0.25} /></instancedMesh>
      {/* far hills, a stone wall, trees, flowers, sky haze */}
      {[[-30, -34, 1.0], [10, -40, 1.5], [44, -36, 1.1]].map(([x, z, k], i) => <mesh key={i} position={[x, 3, z]} scale={[30 * k, 9 * k, 14]}><sphereGeometry args={[1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={["#a88a58", "#98a868", "#b89a68"][i]} roughness={1} /></mesh>)}
      {Array.from({ length: 36 }, (_, i) => <mesh key={i} position={[-14 + i * 0.9, 0.3, -9.2]} rotation={[0, r() * 6, r() * 0.3]} castShadow><dodecahedronGeometry args={[0.3 + r() * 0.2, 0]} /><meshStandardMaterial color={["#b8a888", "#a89878", "#c8b898"][i % 3]} roughness={0.95} flatShading /></mesh>)}
      <Ph id="potted_plant_02" p={[-9.5, 0, -2]} h={1.8} /><Ph id="potted_plant_04" p={[9.5, 0, -3]} h={1.4} />
      <hemisphereLight args={["#cfe8ff", "#8a7a4a", 1.0]} />
      <directionalLight color="#fff0d0" intensity={2.6} position={[-12, 18, 10]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={16} shadow-camera-bottom={-16} />
    </group>
  );
};

/* ============================================================ 8. the map board of threats (flood, fire, war) with strings to the vault pin */
export const ThreatMap: React.FC<{ k: number }> = ({ k }) => {
  const pts: { p: [number, number]; icon: string }[] = [{ p: [-2.6, -1.8], icon: "iconFlood" }, { p: [2.8, -1.4], icon: "iconFire" }, { p: [-0.2, 2.3], icon: "iconWar" }];
  const vault: [number, number] = [0.6, 0.55];
  const line = (a: [number, number], b: [number, number], u: number) => { const dx = b[0] - a[0], dy = b[1] - a[1]; const L = Math.hypot(dx, dy) * u; const ang = Math.atan2(dy, dx); return <mesh position={[a[0] + Math.cos(ang) * L / 2, a[1] + Math.sin(ang) * L / 2, 0.14]} rotation={[0, 0, ang]}><boxGeometry args={[L, 0.06, 0.04]} /><meshStandardMaterial color="#d82a2a" roughness={0.6} emissive="#a01010" emissiveIntensity={0.3} /></mesh>; };
  return (
    <group>
      <Bx g={[9, 7, 0.3]} p={[0, 0, 0]} m={M("#4a2c14", stx("planks", 1, 1), 0.6)} />
      <mesh position={[0, 0, 0.16]}><planeGeometry args={[8.4, 6.4]} /><meshStandardMaterial map={sx3("arcticMap")} roughness={0.7} /></mesh>
      {pts.map((q, i) => <group key={i}>{line(q.p, vault, Math.min(1, Math.max(0, k * 3 - i)))}<mesh position={[q.p[0], q.p[1], 0.26]} rotation={[0, 0, (i - 1) * 0.08]}><planeGeometry args={[1.3, 1.3]} /><meshStandardMaterial map={sx3(q.icon)} roughness={0.5} /></mesh><Sp r={0.1} p={[q.p[0], q.p[1] + 0.55, 0.32]} m={M("#d82a2a", null, 0.3)} /></group>)}
      <group position={[vault[0], vault[1], 0.2]}><Cy r={0.4} h={0.12} p={[0, 0, 0.05]} m={M("#f0f4fa", null, 0.3)} rot={[Math.PI / 2, 0, 0]} s={24} /><Bx g={[0.5, 0.36, 0.14]} p={[0, 0, 0.18]} m={M("#7a8694", null, 0.35, undefined, 1, { metalness: 0.6 })} /><Glow p={[0, 0, 0.4]} s={2.2} c="#9ad8ff" o={0.6} /></group>
    </group>
  );
};

/* ============================================================ 9. newspaper on a desk, sealed box with a lock, and the two jars (original smashed, copy safe) */
export const NewspaperDesk: React.FC = () => (
  <group>
    <Bx g={[6, 0.14, 3.4]} p={[0, 0.85, 0]} m={M("#ffffff", stx("planks", 1.4, 0.5), 0.5)} />
    <mesh position={[0, 0.94, 0.1]} rotation={[-Math.PI / 2 + 0.05, 0, 0.12]}><planeGeometry args={[2.1, 2.8]} /><meshStandardMaterial map={sx3("newspaper")} roughness={0.9} /></mesh>
    <mesh position={[1.6, 0.93, -0.6]} rotation={[-Math.PI / 2, 0, -0.4]}><planeGeometry args={[1.6, 2.1]} /><meshStandardMaterial map={sx3("newspaper")} roughness={0.9} color="#d8d0b8" /></mesh>
    <Ph id="tea_set_01" p={[-2.2, 0.92, -0.8]} h={0.4} /><Ph id="wooden_bowl_01" p={[-1.7, 0.92, 0.9]} h={0.16} />
    <Cy r={0.012} h={0.4} p={[2.4, 1.13, 0.9]} m={M("#c82a2a", null, 0.5)} s={6} rot={[0, 0, 0.5]} />
  </group>
);
export const JarPair: React.FC<{ broken?: boolean }> = ({ broken = true }) => (
  <group>
    <Bx g={[7, 0.14, 2.6]} p={[0, 0.85, 0]} m={M("#ffffff", stx("planks", 1.6, 0.5), 0.5)} />
    {/* left: the original jar, smashed with seeds spilled */}
    {broken ? <group position={[-1.2, 0.92, 0]}>{Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[Math.cos(i * 1.7) * 0.4, 0.05, Math.sin(i * 1.7) * 0.4]} rotation={[0.6, i * 1.3, 0.4]}><planeGeometry args={[0.3, 0.26]} /><meshStandardMaterial color="#cfe6ee" transparent opacity={0.65} roughness={0.1} side={THREE.DoubleSide} /></mesh>)}<Pile p={[0, 0, 0]} n={320} color="#d8a850" size={[0.03, 0.014, 0.014]} spread={0.6} seed={5} hi="#d8a850" /></group> : null}
    {/* right: the safe copy in a sealed jar with a label */}
    <group position={[1.2, 0.92, 0]}><Cy r={0.5} h={0.95} p={[0, 0.48, 0]} m={M("#d8eef4", null, 0.08, undefined, 1, { transparent: true, opacity: 0.4 })} s={28} /><Cy r={0.52} h={0.14} p={[0, 1.0, 0]} m={M("#c8a050", null, 0.3, undefined, 1, { metalness: 0.7 })} s={28} /><Pile p={[0, 0, 0]} n={420} color="#d8a850" size={[0.03, 0.014, 0.014]} spread={0.4} seed={6} hi="#d8a850" /><Bx g={[0.7, 0.34, 0.03]} p={[0, 0.5, 0.5]} m={M("#f4efe0", null, 0.7)} /></group>
  </group>
);
