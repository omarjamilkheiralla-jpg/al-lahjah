import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, Glow, M, Char, type V3 } from "../eiffel/kit";
import { Env } from "../jar/pot";
import { Ph } from "../showcase/ph";
import { Tree } from "../tama/world";
import { rnd } from "../eiffel/tex";
import { sx6, surf } from "../mincemeat/tx6";
import { sx7 } from "./tx7";
import { Bear } from "./bear";
import { BigTable, Sea, SkyDome } from "../mincemeat/world";

const PI = Math.PI;
const mat = (c: string, map: THREE.Texture | null, rough = 0.6, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => M(c, map, rough, undefined, 1, extra);
const memoG = <T,>(k: string, f: () => T): T => { const c = ((memoG as any).c ??= {}) as Record<string, T>; return (c[k] ??= f()); };

/* ============================================================ land: a displaced, vertex-coloured terrain */
const hs = (i: number, j: number) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z); const fx = x - i, fz = z - j; const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); return (hs(i, j) * (1 - u) + hs(i + 1, j) * u) * (1 - v) + (hs(i, j + 1) * (1 - u) + hs(i + 1, j + 1) * u) * v; };
const fbm = (x: number, z: number, o = 5) => { let a = 0.5, f = 1, s = 0, n = 0; for (let k = 0; k < o; k++) { s += a * vn(x * f + k * 17.3, z * f - k * 9.1); n += a; a *= 0.5; f *= 2.03; } return s / n; };
const ridge = (x: number, z: number, o = 6) => { let a = 0.5, f = 1, s = 0, n = 0; for (let k = 0; k < o; k++) { let r = 1 - Math.abs(2 * vn(x * f + k * 7.7, z * f + k * 3.3) - 1); r *= r; s += a * r; n += a; a *= 0.5; f *= 2.1; } return s / n; };
const sst = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export type LandKind = "iran" | "cassino" | "scotland" | "coast" | "alaska";
const flat = (z: number) => sst(-14, -34, z);
const baseH = (k: LandKind, x: number, z: number): number => {
  if (k === "iran") { const a = sst(-26, -150, z); return a * (14 + 95 * Math.pow(ridge(x * 0.011, z * 0.011, 7), 1.3)) + 1.4 * (fbm(x * 0.2, z * 0.2, 4) - 0.5) * flat(z) * 2; }
  if (k === "cassino") { const a = sst(-8, -110, z); return a * (30 + 60 * Math.pow(ridge(x * 0.012, z * 0.012, 7), 1.2)) + 1.0 * (fbm(x * 0.25, z * 0.25, 3) - 0.5) * flat(z) * 2; }
  if (k === "alaska") { const a = sst(-40, -220, z); const r = ridge(x * 0.0085, z * 0.0085, 8); return a * (30 + 260 * Math.pow(r, 1.6)) + 0.9 * (fbm(x * 0.22, z * 0.22, 4) - 0.5) * flat(z) * 2; }
  if (k === "scotland") { const a = sst(-30, -140, z); return a * (6 + 26 * ridge(x * 0.012, z * 0.012, 6)) + 0.5 * (fbm(x * 0.2, z * 0.2, 3) - 0.5) * flat(z); }
  return sst(-40, -110, z) * (6 + 10 * ridge(x * 0.02, z * 0.02, 5));
};
const landH = (k: LandKind, x: number, z: number): number => {
  const h = baseH(k, x, z);
  if (k === "cassino") { const hc = baseH(k, 0, -92) + 9; const w = 1 - sst(26, 44, Math.hypot(x, (z + 92) * 1.4)); return h + (hc - h) * w; }
  return h;
};
export const landY = landH;
const PAL: Record<LandKind, [string, string, string]> = { iran: ["#e2c896", "#c8a46a", "#8a7a6a"], cassino: ["#b0a48a", "#8a7c64", "#6a6054"], scotland: ["#8aa862", "#6e8c4c", "#8a8878"], alaska: ["#a8b070", "#7a9460", "#8c8c88"], coast: ["#9ab068", "#d8c48a", "#9a9a88"] };
const GROUND: Record<LandKind, string> = { iran: "dry_ground_rocks", cassino: "rocky_terrain", scotland: "grass_ground", alaska: "forrest_ground_01", coast: "coast_sand_05" };
export const LAND_TEX = ["dry_ground_rocks", "rocky_terrain", "grass_ground", "coast_sand_05", "grey_stone_path", "rock_wall_08", "mossy_rock", "rock_face_03"];
export const Land: React.FC<{ kind: LandKind; w?: number; d?: number; z0?: number; seg?: number }> = ({ kind, w = 300, d = 220, z0 = -100 }) => {
  const zmax = 45, zmin = z0 - d / 2, dd = zmax - zmin, zc = (zmax + zmin) / 2;
  const geo = React.useMemo(() => {
    const sx = Math.min(420, Math.round(w / 1.2)), sz = Math.min(320, Math.round(dd / 1.2));
    const g = new THREE.PlaneGeometry(w, dd, sx, sz); g.rotateX(-PI / 2); const p = g.attributes.position; const col: number[] = []; const [c0, c1, c2] = PAL[kind].map((c) => new THREE.Color(c));
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i) + zc; const h = landH(kind, x, z); p.setY(i, h); p.setZ(i, z);
      const e = 1.2; const slope = (Math.abs(landH(kind, x + e, z) - landH(kind, x - e, z)) + Math.abs(landH(kind, x, z + e) - landH(kind, x, z - e))) / (2 * e);
      const n = fbm(x * 0.08, z * 0.08, 4); const c = c0.clone().lerp(c1, n).lerp(c2, Math.min(1, Math.max(0, (slope - 0.35) * 1.3)));
      const hi = Math.min(1, h / 80); c.lerp(new THREE.Color("#e8dcc8"), kind === "scotland" ? 0 : hi * 0.18); c.multiplyScalar(0.8 + 0.4 * fbm(x * 0.9, z * 0.9, 2)); col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  }, [kind, w, d, z0]);
  const m = React.useMemo(() => { const b = surf(GROUND[kind], w / 7, dd / 7, "#ffffff", 0.95).clone(); b.vertexColors = true; return b; }, [kind, w, d]);
  const snow = React.useMemo(() => {
    if (kind !== "alaska") return null;
    const g = geo.clone(); const p = g.attributes.position; const n = g.attributes.normal; const col: number[] = [];
    for (let i = 0; i < p.count; i++) { const h = p.getY(i); const up = n.getY(i); const x = p.getX(i), z = p.getZ(i); const line = 70 + 40 * (fbm(x * 0.03, z * 0.03, 3) - 0.5); const a = sst(line, line + 40, h) * sst(0.5, 0.82, up + 0.15 * (fbm(x * 0.2, z * 0.2, 3) - 0.5)); col.push(0.96, 0.97, 1.0, a); p.setY(i, h + 0.25); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 4)); return g;
  }, [geo, kind]);
  return <><mesh geometry={geo} material={m} receiveShadow />{snow ? <mesh geometry={snow} receiveShadow><meshStandardMaterial vertexColors transparent depthWrite={false} roughness={0.85} /></mesh> : null}</>;
};

/* ============================================================ props */
export const Tent: React.FC<{ p: V3; ry?: number; w?: number; h?: number; d?: number; open?: boolean }> = ({ p, ry = 0, w = 3.2, h = 2.3, d = 4.2, open = true }) => {
  const geo = React.useMemo(() => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); }, [w, h, d]);
  const cloth = React.useMemo(() => { const t = sx7("canvasTent", 0.3, 0.3).clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.35, 0.35); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: THREE.DoubleSide }); }, []);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <group position={[0, 0, -d / 2]}><mesh geometry={geo} material={cloth} castShadow receiveShadow /></group>
      {open ? <><mesh position={[0, h * 0.36, d / 2 + 0.03]}><planeGeometry args={[w * 0.42, h * 0.66]} /><meshStandardMaterial map={sx7("tentDoor")} roughness={1} emissive="#3a2008" emissiveIntensity={0.5} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} position={[s * w * 0.27, h * 0.33, d / 2 + 0.08]} rotation={[0, s * -0.5, s * 0.08]}><planeGeometry args={[w * 0.26, h * 0.7]} /><primitive object={cloth} attach="material" /></mesh>)}</> : null}
      <Bx g={[0.05, h * 0.98, 0.05]} p={[0, h * 0.5, d / 2 + 0.03]} m={mat("#5a4a30", null, 0.8)} /><Bx g={[0.05, 0.05, d + 0.1]} p={[0, h + 0.02, 0]} m={mat("#5a4a30", null, 0.8)} />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => <group key={i}><Cy r={0.012} h={w * 0.9} p={[sx * (w / 2 + 0.55), 0.55, sz * (d / 2 - 0.3)]} m={mat("#c8b890", null, 0.9)} rot={[0, 0, sx * -0.9]} s={6} cast={false} /><Cy r={0.025} h={0.3} p={[sx * (w / 2 + 1.0), 0.1, sz * (d / 2 - 0.3)]} m={mat("#7a5a30", null, 0.8)} rot={[0, 0, sx * 0.4]} s={6} /></group>)}
    </group>
  );
};
export const Sack: React.FC<{ p: V3; s?: number; ry?: number }> = ({ p, s = 1, ry = 0 }) => {
  const geo = React.useMemo(() => new THREE.LatheGeometry([[0.0, 0], [0.3, 0.02], [0.4, 0.2], [0.42, 0.4], [0.36, 0.6], [0.3, 0.72], [0.34, 0.8], [0.38, 0.84]].map(([x, y]) => new THREE.Vector2(x, y)), 28), []);
  return <group position={p} rotation={[0, ry, 0]} scale={s}><mesh geometry={geo} castShadow><meshStandardMaterial map={sx7("burlap", 2, 2)} roughness={1} side={THREE.DoubleSide} /></mesh><mesh position={[0, 0.74, 0]} rotation={[PI / 2, 0, 0]}><torusGeometry args={[0.33, 0.03, 8, 24]} /><meshStandardMaterial color="#8a6a3a" roughness={1} /></mesh></group>;
};
export const Bottle: React.FC<{ p: V3; rot?: V3; s?: number; kind?: "vodka" | "beer" | "milk" }> = ({ p, rot, s = 1, kind = "vodka" }) => {
  const geo = React.useMemo(() => new THREE.LatheGeometry([[0, 0], [0.045, 0], [0.05, 0.02], [0.05, 0.14], [0.035, 0.2], [0.018, 0.23], [0.02, 0.29], [0.0, 0.29]].map(([x, y]) => new THREE.Vector2(x, y)), 20), []);
  const col = kind === "beer" ? "#6a3a12" : "#cfe8dc"; const fill = kind === "beer" ? "#c8801a" : "#fffaf0";
  return (
    <group position={p} rotation={rot} scale={s}>
      <mesh geometry={geo} castShadow><meshPhysicalMaterial color={col} transparent opacity={kind === "beer" ? 0.88 : 0.35} roughness={0.08} metalness={0.05} clearcoat={1} /></mesh>
      <Cy r={0.04} h={0.11} p={[0, 0.07, 0]} m={mat(fill, null, 0.3, { emissive: fill, emissiveIntensity: 0.12 })} s={16} cast={false} />
      {kind === "vodka" ? null : <Cy r={0.052} h={0.07} p={[0, 0.1, 0]} m={mat("#e8e0c8", null, 0.6)} s={18} cast={false} />}
      <Cy r={0.021} h={0.02} p={[0, 0.3, 0]} m={mat("#c8a850", null, 0.3, { metalness: 0.9 })} s={12} />
    </group>
  );
};
export const Crate: React.FC<{ p: V3; ry?: number; h?: number; id?: string }> = ({ p, ry = 0, h = 0.4, id = "wooden_military_crate" }) => <Ph id={id} p={p} r={ry} h={h} />;
export const Sandbags: React.FC<{ p: V3; n?: number; ry?: number }> = ({ p, n = 6, ry = 0 }) => (
  <group position={p} rotation={[0, ry, 0]}>{Array.from({ length: n * 2 }, (_, i) => { const row = i >= n; const k = row ? i - n : i; return <mesh key={i} position={[k * 0.62 - n * 0.31 + (row ? 0.31 : 0), row ? 0.38 : 0.14, 0]} scale={[0.34, 0.15, 0.2]} rotation={[0, (k % 3) * 0.04, 0]} castShadow receiveShadow><sphereGeometry args={[1, 18, 12]} /><meshStandardMaterial map={sx7("burlap", 1, 1)} color={row ? "#9a8458" : "#a88e5e"} roughness={1} /></mesh>; })}</group>
);
export const Paybook: React.FC<{ p: V3; ry?: number; mark?: number }> = ({ p, ry = 0, mark = 0 }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <Bx g={[0.4, 0.016, 0.54]} p={[0, 0.008, 0]} m={mat("#3a5a2a", null, 0.7)} />
    <mesh position={[0, 0.0175, 0]} rotation={[-PI / 2, 0, 0]}><planeGeometry args={[0.37, 0.51]} /><meshStandardMaterial map={sx7("paybook")} roughness={0.85} /></mesh>
    <mesh position={[0.06, 0.0185, 0.1]} rotation={[-PI / 2, 0, -0.14]}><planeGeometry args={[0.28, 0.14]} /><meshStandardMaterial map={sx7("stampOk")} transparent opacity={mark} roughness={0.9} depthWrite={false} polygonOffset polygonOffsetFactor={-2} /></mesh>
  </group>
);
export const Stamp: React.FC<{ p: V3; ry?: number }> = ({ p, ry = 0 }) => (
  <group position={p} rotation={[0, ry, 0]} scale={1.9}><Cy r={0.045} h={0.03} p={[0, 0.015, 0]} m={mat("#2a2a2a", null, 0.4, { metalness: 0.6 })} s={18} /><Cy r={0.035} h={0.09} p={[0, 0.075, 0]} m={mat("#7a4a22", null, 0.55)} s={18} /><Sp r={0.04} p={[0, 0.14, 0]} m={mat("#7a4a22", null, 0.5)} /></group>
);
export const Flag: React.FC<{ p: V3; t: number; s?: number }> = ({ p, t, s = 1 }) => {
  const geo = React.useMemo(() => new THREE.PlaneGeometry(1.5, 1.0, 24, 12), []);
  const pos = geo.attributes.position as THREE.BufferAttribute; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) + 0.75; pos.setZ(i, Math.sin(x * 3.2 - t * 4) * 0.07 * x); } pos.needsUpdate = true; geo.computeVertexNormals();
  return <group position={p} scale={s}><Cy r={0.03} h={3.2} p={[0, 1.6, 0]} m={mat("#6a5a3a", null, 0.7)} s={8} /><Sp r={0.05} p={[0, 3.22, 0]} m={mat("#d8b848", null, 0.3, { metalness: 0.9 })} /><group position={[0.76, 2.7, 0]}><mesh geometry={geo} castShadow><meshStandardMaterial map={sx7("emblem")} side={THREE.DoubleSide} roughness={0.8} transparent alphaTest={0.02} /></mesh></group></group>;
};

/* ============================================================ Monte Cassino: a ruined hilltop abbey, smoke, flashes */
const wallM = () => surf("stone_brick_wall_001", 3, 2, "#b4a890", 0.95);
export const Abbey: React.FC<{ t: number; at: V3 }> = ({ t, at }) => {
  const r = rnd(12); const m = wallM();
  const teeth = React.useMemo(() => Array.from({ length: 18 }, (_, i) => ({ x: -17 + i * 2 + r() * 0.6, h: 0.5 + r() * 2.8, w: 1.2 + r() * 1.2 })), []);
  return (
    <group position={at}>
      {/* long front wall with a broken top, windows and an arched gate */}
      <Bx g={[40, 9, 2.4]} p={[0, 4.5, 0]} m={m} />
      {teeth.map((q, i) => <Bx key={i} g={[q.w, q.h, 2.4]} p={[q.x, 9 + q.h / 2, 0]} m={m} />)}
      {Array.from({ length: 9 }, (_, i) => <group key={i}><mesh position={[-16 + i * 4, 5.4, 1.25]}><planeGeometry args={[1.1, 2.4]} /><meshBasicMaterial color={i % 3 === 0 ? "#ff7a28" : "#0a0806"} /></mesh><mesh position={[-16 + i * 4, 6.6, 1.25]}><circleGeometry args={[0.55, 18, 0, PI]} /><meshBasicMaterial color={i % 3 === 0 ? "#ff7a28" : "#0a0806"} /></mesh></group>)}
      <mesh position={[0, 2.2, 1.26]}><planeGeometry args={[3.2, 4.4]} /><meshBasicMaterial color="#080604" /></mesh><mesh position={[0, 4.4, 1.26]}><circleGeometry args={[1.6, 22, 0, PI]} /><meshBasicMaterial color="#080604" /></mesh>
      {/* side wing and a shattered bell tower */}
      <Bx g={[2.4, 8, 22]} p={[-19, 4, -10]} m={m} /><Bx g={[2.4, 6, 18]} p={[19, 3, -8]} m={m} />
      <Bx g={[5, 20, 5]} p={[-12, 10, -4]} m={m} />{[0, 1, 2].map((k) => <Bx key={k} g={[1.4, 2.4 + k * 0.9, 1.4]} p={[-13.6 + k * 1.6, 20 + (2.4 + k * 0.9) / 2, -4]} m={m} />)}
      <mesh position={[-12, 14, -1.55]}><planeGeometry args={[1.4, 3]} /><meshBasicMaterial color="#080604" /></mesh>
      {/* rubble heaps */}
      {Array.from({ length: 26 }, (_, i) => <Tree key={i} name={["Rock_1", "Rock_2", "Rock_3"][i % 3]} h={0.8 + r() * 2.6} p={[-20 + r() * 40, 0, 3 + r() * 8]} ry={r() * 6} tint="#a89c88" />)}
      <pointLight color="#ff8a3a" intensity={140} distance={60} decay={1.6} position={[-6, 6, 5]} /><pointLight color="#ff6a1a" intensity={80 + 40 * Math.sin(t * 9)} distance={50} decay={1.6} position={[10, 5, 6]} />
      {[[-6, 5.4], [8, 6.5], [-17, 4]].map(([x, y], i) => <Glow key={i} p={[x, y, 3]} s={9 + 2 * Math.sin(t * 8 + i)} c="#ff8a3a" o={0.55} />)}
    </group>
  );
};
export const Smoke: React.FC<{ p: V3; t: number; s?: number; n?: number; color?: string }> = ({ p, t, s = 1, n = 12, color = "#3a3630" }) => (
  <group position={p}>{Array.from({ length: n }, (_, i) => { const ph = (t * 0.22 + i / n) % 1; return <Glow key={i} p={[Math.sin(i * 2.1) * 1.2 * s + ph * 2, ph * 14 * s, Math.cos(i * 1.7) * 0.8 * s]} s={(2 + ph * 6) * s} c={color} o={0.5 * (1 - ph)} />; })}</group>
);
export const Flashes: React.FC<{ t: number; at: V3[] }> = ({ t, at }) => (
  <group>{at.map((q, i) => { const k = Math.max(0, Math.sin(t * 3.1 + i * 2.3)); const on = k > 0.93 ? (k - 0.93) / 0.07 : 0; return <group key={i} position={q}><Glow p={[0, 0, 0]} s={14 * on + 0.01} c="#ffd890" o={0.95 * on} /><pointLight color="#ffb050" intensity={500 * on} distance={90} decay={1.5} /></group>; })}</group>
);

/* ============================================================ the pier and the troop ship */
export const Pier: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <Env dusk={1} /><SkyDome sun={[200, 30, -740]} />
    <directionalLight color="#ffe0b0" intensity={2.4} position={[10, 14, 16]} castShadow /><hemisphereLight args={["#dfe8f0", "#7a6a50", 1.0]} />
    <Sea t={t} y={-0.6} w={260} d={200} zc={-10} shore={false} amp={0.08} tint="#5f8aa4" />
    {/* planked pier */}
    <mesh position={[0, -0.05, 6]} receiveShadow><boxGeometry args={[18, 0.3, 70]} /><meshStandardMaterial map={sx6("sandFine", 6, 24)} color="#c8a878" roughness={0.9} /></mesh>
    {Array.from({ length: 18 }, (_, i) => <group key={i}><Cy r={0.22} h={2.2} p={[-9.2, -0.4, -26 + i * 4]} m={mat("#3a2a1a", null, 0.9)} s={10} /><Cy r={0.22} h={2.2} p={[9.2, -0.4, -26 + i * 4]} m={mat("#3a2a1a", null, 0.9)} s={10} /></group>)}
    {[-7, 7].map((x) => [-6, 4, 14].map((z) => <group key={`${x}${z}`} position={[x, 0.1, z]}><Cy r={0.24} rb={0.3} h={0.7} p={[0, 0.35, 0]} m={mat("#2a2a2c", null, 0.5, { metalness: 0.7 })} s={14} /><Sp r={0.25} p={[0, 0.72, 0]} m={mat("#2a2a2c", null, 0.5, { metalness: 0.7 })} /></group>))}
    {/* the ship: a tall grey hull wall with rivets, portholes, rails and a gangway */}
    <group position={[-13, 0, 0]}>
      <mesh position={[-4, 6, 0]} castShadow receiveShadow><boxGeometry args={[8, 14, 60]} /><meshStandardMaterial map={sx6("subHull", 6, 3)} color="#9aa4ae" roughness={0.6} metalness={0.4} /></mesh>
      {Array.from({ length: 12 }, (_, i) => <group key={i} position={[0.05, 8, -26 + i * 4.7]}><mesh rotation={[0, PI / 2, 0]}><torusGeometry args={[0.42, 0.07, 10, 22]} /><meshStandardMaterial color="#c8a850" metalness={0.9} roughness={0.3} /></mesh><mesh position={[0.02, 0, 0]} rotation={[0, PI / 2, 0]}><circleGeometry args={[0.38, 20]} /><meshStandardMaterial color="#10161e" roughness={0.1} metalness={0.8} /></mesh></group>)}
      <Bx g={[0.2, 0.12, 60]} p={[0.1, 13.2, 0]} m={mat("#8a929c", null, 0.4, { metalness: 0.8 })} />
      {Array.from({ length: 30 }, (_, i) => <Cy key={i} r={0.04} h={1.1} p={[0.3, 13.7, -29 + i * 2]} m={mat("#8a929c", null, 0.4, { metalness: 0.8 })} s={6} />)}
      <mesh position={[3.8, 4.8, 8]} rotation={[0, 0, -0.5]} castShadow><boxGeometry args={[9.6, 0.16, 2.0]} /><primitive object={surf("weathered_planks", 2, 6, "#a89c88", 0.8)} attach="material" /></mesh>
    </group>
    <Ph id="wooden_barrels_01" p={[6.5, 0, -8]} h={1.0} /><Ph id="wooden_crate_01" p={[7.2, 0, -12]} h={0.9} r={0.3} /><Ph id="wooden_crate_02" p={[6.6, 0, -11.2]} h={0.8} r={-0.3} /><Ph id="old_military_crate" p={[-6.6, 0, -14]} h={0.7} r={0.1} /><Ph id="hand_truck" p={[5.8, 0, 12]} h={1.2} r={2.4} />
  </group>
);
/** a signboard on a post */
export const SignPost: React.FC<{ p: V3; ry?: number; tex: string }> = ({ p, ry = 0, tex }) => (
  <group position={p} rotation={[0, ry, 0]}><Cy r={0.05} h={2.2} p={[0.45, 1.1, -0.06]} m={mat("#4a3a22", null, 0.8)} s={8} /><Cy r={0.05} h={2.2} p={[-0.45, 1.1, -0.06]} m={mat("#4a3a22", null, 0.8)} s={8} /><Bx g={[1.3, 1.0, 0.06]} p={[0, 1.7, 0]} m={mat("#e8e0cc", null, 0.7)} /><mesh position={[0, 1.7, 0.04]}><planeGeometry args={[1.22, 0.92]} /><meshStandardMaterial map={sx7(tex)} roughness={0.7} /></mesh></group>
);

/* ============================================================ Edinburgh: the castle rock, the gardens, a bronze statue */
export const CastleRock: React.FC<{ at: V3; s?: number }> = ({ at, s = 1 }) => {
  const stone = surf("rustic_stone_wall_02", 2, 2, "#b8b0a0", 0.95);
  return (
    <group position={at} scale={s}>
      <mesh position={[0, -2, 0]} scale={[34, 28, 20]} castShadow><sphereGeometry args={[1, 48, 24, 0, PI * 2, 0, PI / 2]} /><primitive object={surf("grass_ground", 10, 4, "#b8c8a0", 1)} attach="material" /></mesh>
      <Bx g={[30, 5, 10]} p={[0, 25, 0]} m={stone} /><Bx g={[8, 13, 8]} p={[-8, 31, -1]} m={stone} /><Bx g={[7, 9, 7]} p={[9, 29, 1]} m={stone} />
      {[-8, 9].map((x, i) => <mesh key={i} position={[x, i ? 36.5 : 41, i ? 1 : -1]}><coneGeometry args={[4.6, 6, 4]} /><meshStandardMaterial color="#5a5a64" roughness={0.7} /></mesh>)}
      {Array.from({ length: 12 }, (_, i) => <Bx key={i} g={[1.6, 1.4, 1.6]} p={[-13 + i * 2.4, 28, 5.2]} m={stone} />)}
      {Array.from({ length: 6 }, (_, i) => <mesh key={i} position={[-3 + i * 3, 25.5, 5.05]}><planeGeometry args={[0.9, 1.8]} /><meshBasicMaterial color="#1a1814" /></mesh>)}
    </group>
  );
};
export const Statue: React.FC<{ t: number; cam: V3 }> = ({ t, cam }) => {
  const bronze = React.useMemo(() => new THREE.MeshStandardMaterial({ color: "#7a5a30", roughness: 0.38, metalness: 0.88 }), []);
  const patina = React.useMemo(() => new THREE.MeshStandardMaterial({ color: "#4f7a64", roughness: 0.6, metalness: 0.5, transparent: true, opacity: 0.35 }), []);
  const P = (p: V3, s: V3, m: THREE.Material = bronze) => <mesh position={p} scale={s} castShadow material={m}><sphereGeometry args={[1, 24, 18]} /></mesh>;
  return (
    <group>
      {/* plinth */}
      <Bx g={[4.4, 0.4, 2.4]} p={[0, 0.2, 0]} m={surf("granite_tile", 2, 1, "#b8b8c0", 0.55)} />
      <Bx g={[4.0, 0.6, 2.0]} p={[0, 0.7, 0]} m={surf("granite_tile", 2, 1, "#a8a8b0", 0.5)} />
      <mesh position={[0, 0.7, 1.012]}><planeGeometry args={[1.6, 0.5]} /><meshStandardMaterial map={sx7("plaque")} roughness={0.4} metalness={0.4} /></mesh>
      {/* the bear walking (bronze) */}
      <Bear t={t} p={[-0.7, 1.0, 0]} ry={PI / 2} up={0} walk={0} bronze seed={3} shadow={false} scale={0.9} />
      {/* the soldier (bronze toon figure) */}
      <Char look="bronzeSol" t={t} p={[0.95, 1.0, 0.1]} cam={cam} scale={1.15} tint="#e0b070" seed={7} pose="idle" shadow={false} />
      {/* flowers and candles left by visitors */}
      {Array.from({ length: 12 }, (_, i) => <Tree key={i} name={["Flower_3_Clump", "Flower_4_Clump"][i % 2]} h={0.35} p={[-1.8 + (i % 6) * 0.7, 0.4, 1.5 + Math.floor(i / 6) * 0.4]} ry={i} tint={["#a8505e", "#c8b060", "#d8d4c4", "#7a6aa0"][i % 4]} />)}
    </group>
  );
};
