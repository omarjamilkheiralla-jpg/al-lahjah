import * as THREE from "three";
import React, { useMemo } from "react";
import { Bx, Cy, Sp, Glow, M, memo, rnd, type V3 } from "../eiffel/kit";
import { bake, texOf } from "../japan/models";
import { ttx } from "./tex";
import { sm, clamp } from "./timeline";

const steel = () => M("#aeb4be", null, 0.3, undefined, 1, { metalness: 0.5 });
const dark = () => M("#2a2c34", null, 0.5);
export const PY = 0.55; // platform surface height (people stand here)

/* ---------------------------------------------------------------- real trees (Quaternius) */
const SPT: Record<string, { bark: string; leaf: string }> = { MapleTree: { bark: "MapleTree_Bark.jpg", leaf: "MapleTree_Leaves_BW.png" }, BirchTree: { bark: "BirchTree_Bark.jpg", leaf: "Leaves_BW.png" }, NormalTree: { bark: "MapleTree_Bark.jpg", leaf: "Leaves_BW.png" }, PineTree: { bark: "PineTree_Bark.jpg", leaf: "PineTree_Leaves.png" }, Bush: { bark: "Bush_Leaves.png", leaf: "Bush_Leaves.png" } };
const treeMat = (sp: string, leaf: boolean, tint: string) => memo(`tm${sp}${leaf}${tint}`, () => { const t = SPT[sp] ?? SPT.MapleTree; const m = new THREE.MeshStandardMaterial({ map: texOf(leaf ? t.leaf : t.bark) ?? null, roughness: 0.9, side: leaf ? THREE.DoubleSide : THREE.FrontSide, alphaTest: leaf ? 0.5 : 0, color: leaf ? tint : "#a08468" }); if (leaf) { m.emissive.set(tint); m.emissiveIntensity = 0.55; } return m; });
const Tree: React.FC<{ name: string; h: number; p: V3; ry: number; tint: string }> = ({ name, h, p, ry, tint }) => {
  const sp = name.split("_")[0];
  return <group position={p} rotation={[0, ry, 0]}>{bake(name, h).map((part, i) => <mesh key={i} geometry={part.geo} material={part.kinds.map((k) => treeMat(sp, k === "leaf" || k === "flower" || k === "grass", tint))[0]} castShadow />)}</group>;
};
const TREES = (() => { const r = rnd(5); const L: { n: string; h: number; p: V3; ry: number; tint: string }[] = []; const names = ["MapleTree_1", "NormalTree_1", "BirchTree_1", "PineTree_1", "MapleTree_2", "NormalTree_2", "PineTree_2", "BirchTree_2"]; const tints = ["#f2b04a", "#9ad860", "#f0e070", "#4aa86a", "#e8782a", "#7ac860", "#3e9a5a", "#f6e08a"];
  for (let i = 0; i < 46; i++) { const z = 12 + r() * 42, x = -70 + r() * 140; if (Math.abs(x) < 7 && z < 16) continue; const k = Math.floor(r() * names.length); L.push({ n: names[k], h: 6 + r() * 5, p: [x, 0, z], ry: r() * 6, tint: tints[k] }); }
  for (let i = 0; i < 16; i++) { const z = -14 - r() * 26, x = -70 + r() * 140; const k = Math.floor(r() * names.length); L.push({ n: names[k], h: 6 + r() * 5, p: [x, 0, z], ry: r() * 6, tint: tints[k] }); }
  return L; })();
const tuftMat = () => memo("tuftmat", () => new THREE.MeshStandardMaterial({ map: texOf("Grass.png") ?? null, color: "#9cc060", roughness: 0.9, side: THREE.DoubleSide, alphaTest: 0.4 }));
const flowerMat = () => memo("flowmat", () => new THREE.MeshStandardMaterial({ map: texOf("Flowers.png") ?? null, roughness: 0.9, side: THREE.DoubleSide, alphaTest: 0.4 }));
const TUFTS = (() => { const r = rnd(11); const L: { n: string; p: V3; ry: number; h: number }[] = []; for (let i = 0; i < 90; i++) { const x = -34 + r() * 68, z = 5.6 + r() * 11; if (Math.abs(x) < 6 && z < 9) continue; L.push({ n: r() < 0.7 ? "Grass_Large" : r() < 0.5 ? "Flower_3_Clump" : "Flower_4_Clump", p: [x, 0, z], ry: r() * 6, h: 0.45 + r() * 0.4 }); } for (let i = 0; i < 40; i++) { const x = -34 + r() * 68, z = -4.2 - r() * 4; L.push({ n: "Grass_Large", p: [x, 0, z], ry: r() * 6, h: 0.5 + r() * 0.4 }); } return L; })();
const Tufts: React.FC = () => <group>{TUFTS.map((t, i) => <group key={i} position={t.p} rotation={[0, t.ry, 0]}>{bake(t.n, t.h).map((part, j) => <mesh key={j} geometry={part.geo} material={t.n === "Grass_Large" ? tuftMat() : flowerMat()} />)}</group>)}</group>;
export const Forest: React.FC = () => <group>{TREES.map((t, i) => <Tree key={i} name={t.n} h={t.h} p={t.p} ry={t.ry} tint={t.tint} />)}</group>;

/* ---------------------------------------------------------------- the station yard */
export const Roof: React.FC<{ p: V3; w: number; d: number }> = ({ p, w, d }) => {
  const m = M("#ffffff", ttx("roof", w / 3, 3), 0.7, "#3a4a5e", 0.6); const ang = 0.5; const hw = d / 2 / Math.cos(ang) + 0.3;
  return <group position={p}><Bx g={[w + 0.8, 0.12, hw]} p={[0, 0, -(d / 4) * 1.0]} r={[ang, 0, 0]} m={m} /><Bx g={[w + 0.8, 0.12, hw]} p={[0, 0, d / 4]} r={[-ang, 0, 0]} m={m} /><Bx g={[w + 0.9, 0.16, 0.3]} p={[0, d / 4 * Math.tan(ang) + 0.04, 0]} m={M("#2e3a46", null, 0.6)} /><Bx g={[w + 0.7, 0.05, d + 0.5]} p={[0, -(d / 2) * Math.tan(ang) * 0.85, 0]} m={M("#ffffff", ttx("wood", 3, 1), 0.9, "#8a6a40", 0.45)} cast={false} /></group>;
};
const Sleepers: React.FC = () => <group>{Array.from({ length: 90 }, (_, i) => <Bx key={i} g={[0.3, 0.1, 2.2]} p={[-54 + i * 1.2, 0.12, 0]} m={M("#5a4030", null, 0.9)} cast={false} />)}</group>;
const Pole: React.FC<{ x: number; z: number }> = ({ x, z }) => <group position={[x, 0, z]}><Cy r={0.1} h={6.4} p={[0, 3.2, 0]} m={M("#8a7a68", null, 0.9)} s={8} /><Bx g={[0.1, 0.1, 2.0]} p={[0, 6.0, 0]} m={M("#6a5a48", null, 0.9)} />{[-0.9, 0, 0.9].map((dz) => <Sp key={dz} r={0.07} p={[0, 6.12, dz]} m={M("#e0e0e8", null, 0.4)} />)}</group>;
const Bench: React.FC<{ p: V3; ry?: number }> = ({ p, ry = 0 }) => <group position={p} rotation={[0, ry, 0]}><Bx g={[1.7, 0.08, 0.5]} p={[0, 0.5, 0]} m={M("#ffffff", ttx("wood", 1, 1), 0.8)} />{[-0.7, 0.7].map((x) => <Bx key={x} g={[0.08, 0.5, 0.45]} p={[x, 0.25, 0]} m={dark()} />)}<Bx g={[1.7, 0.4, 0.06]} p={[0, 0.85, -0.22]} m={M("#ffffff", ttx("wood", 1, 1), 0.8)} /></group>;
const Vending: React.FC<{ p: V3 }> = ({ p }) => <group position={p}><Bx g={[0.9, 1.9, 0.7]} p={[0, 0.95, 0]} m={M("#d8402e", null, 0.4)} /><Bx g={[0.7, 1.0, 0.04]} p={[0, 1.2, 0.36]} m={M("#10202a", null, 0.1, "#58d0ff", 0.45)} />{[0, 1, 2, 3, 4, 5].map((i) => <Cy key={i} r={0.05} h={0.2} p={[-0.25 + (i % 3) * 0.25, 1.5 - Math.floor(i / 3) * 0.45, 0.33]} m={M(["#f2c53d", "#58b86a", "#3fa3d8"][i % 3], null, 0.4)} s={10} cast={false} />)}<Glow p={[0, 1.4, 0.6]} s={2.2} c="#9ae0ff" o={0.3} /></group>;
const Lamp: React.FC<{ p: V3 }> = ({ p }) => <group position={p}><Cy r={0.05} h={3.2} p={[0, 1.6, 0]} m={dark()} s={8} /><Sp r={0.16} p={[0, 3.3, 0]} m={M("#fff4c8", null, 0.3, "#fff4c8", 2.2)} /><Glow p={[0, 3.3, 0]} s={3.4} c="#ffe2a0" o={0.4} /><pointLight color="#ffe6b8" intensity={11} distance={10} decay={1.6} position={[0, 3.2, 0.2]} /></group>;

export const Station: React.FC<{ staffed?: boolean; sunset?: number }> = ({ staffed = true, sunset = 0 }) => {
  const sun = sunset;
  return (
    <group>
      <mesh position={[0, 50, -175]}><planeGeometry args={[560, 190]} /><meshBasicMaterial map={ttx(sun > 0.5 ? "skyDusk" : "sky")} fog={false} /></mesh>
      <mesh position={[-175, 50, 20]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[560, 190]} /><meshBasicMaterial map={ttx(sun > 0.5 ? "skyDusk" : "sky")} fog={false} /></mesh>
      <mesh position={[175, 50, 20]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[560, 190]} /><meshBasicMaterial map={ttx(sun > 0.5 ? "skyDusk" : "sky")} fog={false} /></mesh>
      <mesh position={[0, 0, 20]}><sphereGeometry args={[170, 32, 20]} /><meshBasicMaterial map={ttx(sun > 0.5 ? "skyDusk" : "sky")} side={THREE.BackSide} fog={false} depthWrite={false} /></mesh>
      {/* far hills */}
      {[[-90, 24], [-20, 34], [60, 28], [130, 22]].map(([x, h], i) => <mesh key={i} position={[x, 0, -120]} scale={[1.8, h / 30, 1]}><sphereGeometry args={[34, 20, 12]} /><meshStandardMaterial color={["#6a9a7a", "#5a8a74", "#7aa88a", "#628e78"][i]} roughness={1} /></mesh>)}
      {/* ground, gravel bed, platform */}
      <Bx g={[260, 0.2, 200]} p={[0, -0.1, 20]} m={M("#a9c490", ttx("grass", 40, 30), 0.95)} />
      <Tufts />
      <Bx g={[140, 0.16, 5]} p={[0, 0.02, 0]} m={M("#ffffff", ttx("gravel", 24, 1), 0.95)} />
      <Sleepers />
      {[-0.72, 0.72].map((z) => <Bx key={z} g={[140, 0.14, 0.1]} p={[0, 0.25, z]} m={steel()} />)}
      <Bx g={[80, PY, 3.8]} p={[0, PY / 2, 3.5]} m={M("#ffffff", ttx("platform", 24, 1), 0.85)} />
      <Bx g={[80, 0.02, 0.4]} p={[0, PY + 0.011, 1.8]} m={M("#f2c030", null, 0.6)} cast={false} />
      <Bx g={[80, 0.3, 0.1]} p={[0, PY - 0.15, 1.58]} m={M("#8a847a", null, 0.9)} cast={false} />
      {/* station building: wooden walls, tile roof, door, window, sign, clock */}
      <Bx g={[9.5, 3.4, 3.2]} p={[0, PY + 1.7, 7.6]} m={M("#ffffff", ttx("wood", 4, 1.4), 0.85)} />
      <Roof p={[0, PY + 3.7, 7.6]} w={9.5} d={3.8} />
      <Bx g={[10.4, 0.2, 3.0]} p={[0, PY + 3.15, 4.9]} m={M("#ffffff", ttx("wood", 4, 1), 0.8, "#7a5a36", 0.55)} />
      {[-4.6, -1.6, 1.6, 4.6].map((x) => <Cy key={x} r={0.09} h={2.6} p={[x, PY + 1.3, 3.5]} m={M("#6a4a30", null, 0.8)} s={8} />)}
      <mesh position={[0, PY + 2.75, 5.96]} rotation={[0, Math.PI, 0]}><planeGeometry args={[3.6, 1.12]} /><meshBasicMaterial map={ttx("stationName")} /></mesh>
      <Bx g={[1.2, 2.3, 0.1]} p={[3.2, PY + 1.15, 6.02]} m={M("#7a3a22", null, 0.7)} />
      <Bx g={[2.3, 1.5, 0.12]} p={[-2.6, PY + 1.5, 6.02]} m={M("#5a3a22", null, 0.8)} /><mesh position={[-2.6, PY + 1.5, 5.95]} rotation={[0, Math.PI, 0]}><planeGeometry args={[2.0, 1.2]} /><meshBasicMaterial map={ttx("ticketWin")} /></mesh><Bx g={[2.4, 0.08, 0.18]} p={[-2.6, PY + 2.28, 5.9]} m={M("#5a3a22", null, 0.8)} /><Bx g={[2.4, 0.12, 0.5]} p={[-2.6, PY + 0.9, 5.9]} m={M("#8a5a34", null, 0.7)} />
      <mesh position={[-2.6, PY + 2.35, 5.96]} rotation={[0, Math.PI, 0]}><planeGeometry args={[1.5, 0.75]} /><meshBasicMaterial map={ttx(staffed ? "staff" : "noStaff")} /></mesh>
      <mesh position={[2.55, PY + 2.95, 5.96]} rotation={[0, Math.PI, 0]}><circleGeometry args={[0.45, 32]} /><meshStandardMaterial color="#f6f1e4" roughness={0.6} /></mesh>
      <Bx g={[0.04, 0.34, 0.03]} p={[2.55, PY + 3.03, 5.93]} m={dark()} /><Bx g={[0.26, 0.04, 0.03]} p={[2.65, PY + 2.95, 5.93]} m={dark()} />
      <Bench p={[-6.5, PY, 4.8]} /><Bench p={[6.6, PY, 4.8]} /><Bench p={[-14, PY, 4.8]} /><Vending p={[6.4, PY, 6.2]} /><Vending p={[7.4, PY, 6.2]} />
      <Lamp p={[-7, PY, 2.6]} /><Lamp p={[0.5, PY, 2.6]} /><Lamp p={[8, PY, 2.6]} /><Lamp p={[-16, PY, 2.6]} />
      {[-30, -15, 0, 15, 30].map((x) => <Pole key={x} x={x} z={-2.6} />)}
      {/* flower beds, signs, bicycles */}
      {[-9, 9, 11.5].map((x, i) => <group key={x} position={[x, 0, 9.4]}><Bx g={[2.2, 0.3, 0.8]} p={[0, 0.15, 0]} m={M("#6a4a30", null, 0.9)} />{Array.from({ length: 8 }, (_, k) => <Sp key={k} r={0.14} p={[-0.9 + k * 0.26, 0.4 + (k % 2) * 0.05, 0]} m={M(["#e8546a", "#f2c53d", "#ffffff", "#c46ad8"][(k + i) % 4], null, 0.6)} />)}</group>)}
      <Forest />
      <fog attach="fog" args={[sun > 0.5 ? "#f3c898" : "#dfe9e0", 40, 190]} /><color attach="background" args={[sun > 0.5 ? "#f3c898" : "#dfe9e0"]} />
      <hemisphereLight args={[sun > 0.5 ? "#ffd2a0" : "#e8f2ff", "#6a7a58", sun > 0.5 ? 0.85 : 1.05]} />
      <directionalLight color={sun > 0.5 ? "#ff9a5a" : "#fff0d0"} intensity={sun > 0.5 ? 2.2 : 1.5} position={[sun > 0.5 ? -14 : 12, sun > 0.5 ? 9 : 20, 10]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={20} shadow-camera-bottom={-12} shadow-camera-near={1} shadow-camera-far={70} shadow-bias={-0.0008} />
    </group>
  );
};

/* ---------------------------------------------------------------- props */
export const Torii: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => <group position={p} scale={s}>{[-1.1, 1.1].map((x) => <Cy key={x} r={0.12} h={2.8} p={[x, 1.4, 0]} m={M("#c7312a", null, 0.5)} s={12} />)}<Bx g={[3.2, 0.2, 0.28]} p={[0, 2.55, 0]} m={M("#c7312a", null, 0.5)} /><Bx g={[3.6, 0.22, 0.34]} p={[0, 2.85, 0]} m={M("#1a1a22", null, 0.5)} /><Bx g={[2.4, 0.12, 0.16]} p={[0, 2.2, 0]} m={M("#c7312a", null, 0.5)} /></group>;
export const Shrine: React.FC<{ p: V3 }> = ({ p }) => <group position={p}><Bx g={[2.4, 0.3, 2.0]} p={[0, 0.15, 0]} m={M("#9a948a", null, 0.9)} /><Bx g={[1.7, 1.5, 1.3]} p={[0, 1.05, 0]} m={M("#ffffff", ttx("wood", 2, 1), 0.8)} /><Bx g={[2.2, 0.14, 0.9]} p={[0, 1.95, 0.35]} r={[0.5, 0, 0]} m={M("#4a5a6a", null, 0.6)} /><Bx g={[2.2, 0.14, 0.9]} p={[0, 1.95, -0.35]} r={[-0.5, 0, 0]} m={M("#4a5a6a", null, 0.6)} /><mesh position={[0, 2.4, -0.7]} rotation={[0, Math.PI, 0]}><planeGeometry args={[1.5, 0.56]} /><meshBasicMaterial map={ttx("shrine")} /></mesh>{[-1.4, 1.4].map((x) => <group key={x} position={[x, 0, -0.9]}><Cy r={0.12} h={0.9} p={[0, 0.45, 0]} m={M("#9a948a", null, 0.9)} s={8} /><Sp r={0.1} p={[0, 1.0, 0]} m={M("#fff4c8", null, 0.3, "#ffd070", 1.6)} /><Glow p={[0, 1.0, 0]} s={1.6} c="#ffd070" o={0.5} /></group>)}</group>;
export const Cans: React.FC<{ p: V3; n: number }> = ({ p, n }) => <group position={p}>{Array.from({ length: n }, (_, i) => { const r = Math.floor(i / 4), c = i % 4; return <group key={i} position={[(c - 1.5) * 0.17 + (r % 2) * 0.08, 0.06 + r * 0.115, 0]}><Cy r={0.075} h={0.11} p={[0, 0, 0]} m={M(["#e8546a", "#f2a62a", "#3fa3d8"][i % 3], null, 0.4)} s={12} /><Cy r={0.077} h={0.04} p={[0, 0.0, 0]} m={M("#f6f1e4", null, 0.4)} s={12} /></group>; })}</group>;
export const Coins: React.FC<{ p: V3; n: number; t?: number; t0?: number }> = ({ p, n, t = 99, t0 = 0 }) => <group position={p}>{Array.from({ length: n }, (_, i) => { const col = i % 7, row = Math.floor(i / 7); const k = sm(clamp((t - t0 - i * 0.035) / 0.3)); return <mesh key={i} position={[(col - 3) * 0.2 + (row % 2) * 0.1, 0.03 + row * 0.04, ((i * 7) % 5) * 0.06 - 0.12]} rotation={[-Math.PI / 2, 0, i]} scale={k}><cylinderGeometry args={[0.1, 0.1, 0.035, 16]} /><meshStandardMaterial map={ttx("coin")} color="#ffffff" roughness={0.35} metalness={0.3} /></mesh>; })}</group>;
export const Graph: React.FC<{ p: V3; t: number; t0: number }> = ({ p, t, t0 }) => {
  const u = sm(clamp((t - t0) / 0.9));
  return <group position={p}><Bx g={[2.6, 1.9, 0.1]} p={[0, 1.2, 0]} m={M("#f6f1e4", null, 0.7)} /><Bx g={[2.7, 2.0, 0.06]} p={[0, 1.2, -0.05]} m={dark()} />{[0, 1].map((i) => { const h = i === 0 ? 0.8 : 0.8 + 0.8 * 0.17 * 5 * u; return <Bx key={i} g={[0.7, h, 0.12]} p={[-0.5 + i * 1.0, 0.45 + h / 2 - 0.1, 0.08]} m={M(i ? "#58b86a" : "#9a948a", null, 0.5)} />; })}<mesh position={[0.5, 1.9, 0.1]} scale={u}><boxGeometry args={[0.8, 0.28, 0.05]} /><meshStandardMaterial color="#c7312a" /></mesh></group>;
};

/* ---------------------------------------------------------------- the train (two cars, stops at the platform) */
export const Train: React.FC<{ x: number }> = ({ x }) => (
  <group position={[x, 0, 0]}>
    {[-6.2, 6.2].map((cx, k) => (
      <group key={cx} position={[cx, 0, 0]}>
        <Bx g={[11.6, 2.9, 2.5]} p={[0, 1.85, 0]} m={M("#f4f0e6", null, 0.45)} />
        <Bx g={[11.65, 0.45, 2.54]} p={[0, 0.9, 0]} m={M(k ? "#2f9f93" : "#e8782a", null, 0.45)} />
        <Bx g={[11.65, 0.16, 2.54]} p={[0, 2.6, 0]} m={M(k ? "#2f9f93" : "#e8782a", null, 0.45)} />
        <Bx g={[11.2, 0.2, 2.2]} p={[0, 3.4, 0]} m={M("#c8c4b8", null, 0.6)} />
        {[-4.2, -1.4, 1.4, 4.2].map((wx) => <group key={wx}><Bx g={[1.3, 0.9, 0.05]} p={[wx, 2.1, 1.27]} m={M("#10202a", null, 0.1, "#3a5a7a", 0.3)} /><Bx g={[1.3, 0.9, 0.05]} p={[wx, 2.1, -1.27]} m={M("#10202a", null, 0.1, "#3a5a7a", 0.3)} /></group>)}
        {[-2.8, 2.8].map((dx) => <Bx key={dx} g={[1.1, 2.1, 0.06]} p={[dx, 1.65, 1.28]} m={M("#14141c", null, 0.5, "#ffe8b0", 0.25)} />)}
        {[-4.2, 4.2].map((wx) => [-0.9, 0.9].map((wz) => <Cy key={`${wx}${wz}`} r={0.45} h={0.2} p={[wx, 0.45, wz * 1.0]} m={dark()} rot={[Math.PI / 2, 0, 0]} s={16} />))}
      </group>
    ))}
    <Bx g={[0.4, 0.5, 1.2]} p={[0, 1.2, 0]} m={dark()} />
    <Sp r={0.2} p={[-12.2, 1.4, 0.7]} m={M("#fff4c8", null, 0.3, "#fff4c8", 2)} /><Glow p={[-12.5, 1.4, 0.7]} s={3} c="#fff0c0" o={0.5} />
  </group>
);

/** a poster wall of cat photos (for the fame shot) */
export const PosterWall: React.FC<{ p: V3; t: number }> = ({ p, t }) => <group position={p}>
  <Bx g={[6, 3.4, 0.2]} p={[0, 1.7, 0]} m={M("#ffffff", ttx("wood", 3, 1.4), 0.8)} />
  {Array.from({ length: 8 }, (_, i) => <group key={i} position={[-2.3 + (i % 4) * 1.55, 2.4 - Math.floor(i / 4) * 1.35, 0.12]} rotation={[0, 0, (i % 3 - 1) * 0.05]}><Bx g={[1.2, 1.0, 0.04]} p={[0, 0, 0]} m={M("#fffdf4", null, 0.6)} /><Sp r={0.28} p={[0, 0.0, 0.05]} m={M(["#e8892f", "#2a2024", "#f7f1e4"][i % 3], null, 0.8)} sc={[1, 0.9, 0.3]} /></group>)}
  {Array.from({ length: 5 }, (_, i) => { const k = (Math.sin(t * 9 + i * 2.3) + 1) / 2; return k > 0.93 ? <Glow key={i} p={[-2.6 + i * 1.3, 0.9 + (i % 2) * 0.6, 1.2]} s={1.6} c="#ffffff" o={0.7} /> : null; })}
</group>;
