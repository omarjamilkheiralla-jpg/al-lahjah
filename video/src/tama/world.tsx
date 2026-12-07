import * as THREE from "three";
import React, { useMemo } from "react";
import { Bx, Cy, Sp, Glow, M, memo, rnd, ShotAge, type V3 } from "../eiffel/kit";
import { bake, texOf, getModel } from "../japan/models";
import { ttx } from "./tex";
import { sm, clamp } from "./timeline";
import { cv } from "../emu/world";

const steel = () => M("#aeb4be", null, 0.3, undefined, 1, { metalness: 0.5 });
const dark = () => M("#2a2c34", null, 0.5);
export const PY = 0.55; // platform surface height (people stand here)

/* ---------------------------------------------------------------- real trees (Quaternius) */
const SPT: Record<string, { bark: string; leaf: string }> = { MapleTree: { bark: "MapleTree_Bark.jpg", leaf: "MapleTree_Leaves_BW.png" }, BirchTree: { bark: "BirchTree_Bark.jpg", leaf: "Leaves_BW.png" }, NormalTree: { bark: "MapleTree_Bark.jpg", leaf: "Leaves_BW.png" }, PineTree: { bark: "PineTree_Bark.jpg", leaf: "PineTree_Leaves.png" }, Bush: { bark: "Bush_Leaves.png", leaf: "Bush_Leaves.png" } };
const treeMat = (sp: string, leaf: boolean, tint: string) => memo(`tm${sp}${leaf}${tint}`, () => { const t = SPT[sp] ?? SPT.MapleTree; const m = new THREE.MeshStandardMaterial({ map: texOf(leaf ? t.leaf : t.bark) ?? null, roughness: 0.9, side: leaf ? THREE.DoubleSide : THREE.FrontSide, alphaTest: leaf ? 0.5 : 0, color: leaf ? tint : "#a08468" }); if (leaf) { m.emissive.set(tint); m.emissiveIntensity = 0.55; } return m; });
export const Tree: React.FC<{ name: string; h: number; p: V3; ry: number; tint: string }> = ({ name, h, p, ry, tint }) => {
  const sp = name.split("_")[0];
  return <group position={p} rotation={[0, ry, 0]}>{bake(name, h).map((part, i) => <mesh key={i} geometry={part.geo} material={part.kinds.map((k) => treeMat(sp, k === "leaf" || k === "flower" || k === "grass", tint))[0]} castShadow />)}</group>;
};
const TREES = (() => { const r = rnd(5); const L: { n: string; h: number; p: V3; ry: number; tint: string }[] = []; const names = ["MapleTree_1", "NormalTree_1", "BirchTree_1", "PineTree_1", "MapleTree_2", "NormalTree_2", "PineTree_2", "BirchTree_2"]; const tints = ["#f2b04a", "#9ad860", "#f0e070", "#4aa86a", "#e8782a", "#7ac860", "#3e9a5a", "#f6e08a"];
  for (let i = 0; i < 46; i++) { const z = 12 + r() * 42, x = -70 + r() * 140; if (Math.abs(x) < 7 && z < 16) continue; const k = Math.floor(r() * names.length); L.push({ n: names[k], h: 6 + r() * 5, p: [x, 0, z], ry: r() * 6, tint: tints[k] }); }
  for (let i = 0; i < 16; i++) { const z = -14 - r() * 26, x = -70 + r() * 140; const k = Math.floor(r() * names.length); L.push({ n: names[k], h: 6 + r() * 5, p: [x, 0, z], ry: r() * 6, tint: tints[k] }); }
  return L; })();
const tuftMat = () => memo("tuftmat", () => new THREE.MeshStandardMaterial({ map: texOf("Grass.png") ?? null, color: "#9cc060", roughness: 0.9, side: THREE.DoubleSide, alphaTest: 0.4 }));
const flowerMat = () => memo("flowmat", () => new THREE.MeshStandardMaterial({ map: texOf("Flowers.png") ?? null, roughness: 0.9, side: THREE.DoubleSide, alphaTest: 0.4 }));
const TUFTS = (() => { const r = rnd(11); const L: { n: string; p: V3; ry: number; h: number }[] = []; for (let i = 0; i < 300; i++) { const x = -60 + r() * 120, z = 5.6 + r() * 20; if (Math.abs(x) < 6 && z < 9) continue; L.push({ n: r() < 0.7 ? "Grass_Large" : r() < 0.5 ? "Flower_3_Clump" : "Flower_4_Clump", p: [x, 0, z], ry: r() * 6, h: 0.45 + r() * 0.4 }); } for (let i = 0; i < 160; i++) { const x = -60 + r() * 120, z = -3.6 - r() * 26; L.push({ n: "Grass_Large", p: [x, 0, z], ry: r() * 6, h: 0.5 + r() * 0.4 }); } return L; })();
export const Flowers: React.FC<{ pts: [number, number][]; y?: number; h?: number; seed?: number }> = ({ pts, y = 0, h = 0.4, seed = 0 }) => <group>{pts.map(([x, z], i) => <group key={i} position={[x, y, z]} rotation={[0, i * 1.3 + seed, 0]}>{bake(["Flower_3_Clump", "Flower_4_Clump", "Bush_Flowers"][(i + seed) % 3], h * (0.85 + (i % 3) * 0.15)).map((part, j) => <mesh key={j} geometry={part.geo} material={part.kinds[0] === "leaf" ? tuftMat() : flowerMat()} />)}</group>)}</group>;
const FARTREES = (() => { const r = rnd(23); const L: { n: string; h: number; p: V3; ry: number; tint: string }[] = []; const names = ["PineTree_1", "PineTree_2", "NormalTree_1", "MapleTree_1"]; for (let i = 0; i < 90; i++) { const x = -120 + r() * 240, z = -52 - r() * 60; L.push({ n: names[Math.floor(r() * names.length)], h: 7 + r() * 8, p: [x, 0, z], ry: r() * 6, tint: ["#6a8a4a", "#7a9a52", "#5a7a46", "#a8884a"][Math.floor(r() * 4)] }); } return L; })();
const FARHOUSES = (() => { const r = rnd(29); return Array.from({ length: 12 }, (_, i) => ({ x: -90 + i * 16 + r() * 6, z: -38 - r() * 8, w: 3 + r() * 2, h: 2.2 + r(), c: ["#e8dcc0", "#d8c8a0", "#efe4cc", "#c8b890"][i % 4] })); })();
const FarLand: React.FC = () => <group>
  {[[-110, 36, 58, "#5a8a64"], [-50, 44, 70, "#4e7e5a"], [20, 40, 64, "#66946c"], [90, 46, 76, "#547f5c"], [150, 34, 60, "#6a9870"]].map(([x, h, w, c], i) => <mesh key={i} position={[x as number, 0, -145 - (i % 2) * 20]} scale={[(w as number) / 30, (h as number) / 30, 1]}><sphereGeometry args={[34, 28, 16]} /><meshStandardMaterial color={c as string} map={ttx("grass", 6, 3)} roughness={1} /></mesh>)}
  {FARTREES.map((t, i) => <Tree key={i} name={t.n} h={t.h} p={t.p} ry={t.ry} tint={t.tint} />)}
  {FARHOUSES.map((h, i) => <group key={i} position={[h.x, 0, h.z]}><Bx g={[h.w, h.h, h.w * 0.8]} p={[0, h.h / 2, 0]} m={M(h.c, null, 0.9)} /><Bx g={[h.w + 0.6, 0.25, h.w * 0.8 + 0.6]} p={[0, h.h + 0.12, 0]} m={M("#4a5a6a", ttx("roof", 1, 1), 0.7)} /><Bx g={[0.6, 0.8, 0.05]} p={[0, 0.5, h.w * 0.4 + 0.03]} m={M("#6a3a22", null, 0.8)} /></group>)}
  <Bx g={[260, 0.06, 5]} p={[0, 0.02, -34]} m={M("#9a8a70", ttx("gravel", 40, 1), 0.95)} />
</group>;
const Tufts: React.FC = () => { const age = React.useContext(ShotAge); return <group>{TUFTS.map((t, i) => <group key={i} position={t.p} rotation={[Math.sin(age * 1.7 + i * 0.7) * 0.07, t.ry, Math.sin(age * 1.3 + i) * 0.06]}>{bake(t.n, t.h).map((part, j) => <mesh key={j} geometry={part.geo} material={t.n === "Grass_Large" ? tuftMat() : flowerMat()} />)}</group>)}</group>; };
export const Forest: React.FC = () => <group>{TREES.map((t, i) => <Tree key={i} name={t.n} h={t.h} p={t.p} ry={t.ry} tint={t.tint} />)}</group>;

/* ---------------------------------------------------------------- the station yard */
export const Roof: React.FC<{ p: V3; w: number; d: number }> = ({ p, w, d }) => {
  const geo = useMemo(() => {
    const H = (d / 2 + 0.35) * Math.tan(0.5), D = d / 2 + 0.35, t = 0.12; const sh = new THREE.Shape();
    sh.moveTo(-D, 0); sh.lineTo(0, H); sh.lineTo(D, 0); sh.lineTo(D, -t); sh.lineTo(0, H - t); sh.lineTo(-D, -t); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: w + 0.8, bevelEnabled: false }); g.translate(0, 0, -(w + 0.8) / 2); g.rotateY(Math.PI / 2); g.computeVertexNormals(); return { g, H };
  }, [w, d]);
  const tile = M("#ffffff", ttx("roof", w / 2.2, 3), 0.65, "#2a3a4e", 0.35);
  return (
    <group position={p}>
      <mesh geometry={geo.g} material={tile} castShadow receiveShadow />
      <Cy r={0.11} h={w + 0.9} p={[0, geo.H + 0.02, 0]} rot={[0, 0, Math.PI / 2]} m={M("#33414f", ttx("roof", 4, 1), 0.5)} s={14} />
      <Bx g={[w + 0.8, 0.07, 0.1]} p={[0, -0.02, D2(d)]} m={M("#6a4a30", null, 0.8)} /><Bx g={[w + 0.8, 0.07, 0.1]} p={[0, -0.02, -D2(d)]} m={M("#6a4a30", null, 0.8)} />
    </group>
  );
};
const D2 = (d: number) => d / 2 + 0.33;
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
      <Tufts /><FarLand />
      <Torii p={[14, 0, 6.0]} s={1.2} /><Shrine p={[14, 0, 9.0]} />
      <Bx g={[140, 0.16, 5]} p={[0, 0.02, 0]} m={M("#ffffff", ttx("gravel", 24, 1), 0.95)} />
      <Sleepers />
      {[-0.72, 0.72].map((z) => <Bx key={z} g={[140, 0.14, 0.1]} p={[0, 0.25, z]} m={steel()} />)}
      <Bx g={[80, PY, 3.8]} p={[0, PY / 2, 3.5]} m={M("#ffffff", ttx("platform", 24, 1), 0.85)} />
      <Bx g={[80, 0.02, 0.4]} p={[0, PY + 0.011, 1.8]} m={M("#f2c030", null, 0.6)} cast={false} />
      <Bx g={[80, 0.3, 0.1]} p={[0, PY - 0.15, 1.58]} m={M("#8a847a", null, 0.9)} cast={false} />
      {/* station building: wooden walls, tile roof, door, window, sign, clock */}
      <Bx g={[9.5, 3.4, 3.2]} p={[0, PY + 1.7, 7.6]} m={M("#ffffff", ttx("wood", 4, 1.4), 0.85)} />
      <Roof p={[0, PY + 3.7, 7.6]} w={9.5} d={3.8} />
      <mesh position={[0, PY + 2.75, 5.9]} rotation={[0, Math.PI, 0]}><planeGeometry args={[3.6, 1.12]} /><meshBasicMaterial map={ttx("stationName")} /></mesh>
      <Bx g={[1.2, 2.3, 0.1]} p={[3.2, PY + 1.15, 6.02]} m={M("#7a3a22", null, 0.7)} />
      <Bx g={[2.3, 1.5, 0.12]} p={[-2.6, PY + 1.5, 6.02]} m={M("#5a3a22", null, 0.8)} /><mesh position={[-2.6, PY + 1.5, 5.95]} rotation={[0, Math.PI, 0]}><planeGeometry args={[2.0, 1.2]} /><meshBasicMaterial map={ttx("ticketWin")} /></mesh><Bx g={[2.4, 0.08, 0.18]} p={[-2.6, PY + 2.28, 5.9]} m={M("#5a3a22", null, 0.8)} /><Bx g={[2.4, 0.12, 0.5]} p={[-2.6, PY + 0.9, 5.9]} m={M("#8a5a34", null, 0.7)} />
      <mesh position={[-2.6, PY + 2.98, 5.9]} rotation={[0, Math.PI, 0]}><planeGeometry args={[1.5, 0.75]} /><meshBasicMaterial map={ttx(staffed ? "staff" : "noStaff")} /></mesh>
      <mesh position={[2.55, PY + 2.95, 5.96]} rotation={[0, Math.PI, 0]}><circleGeometry args={[0.45, 32]} /><meshStandardMaterial color="#f6f1e4" roughness={0.6} /></mesh>
      <Bx g={[0.04, 0.34, 0.03]} p={[2.55, PY + 3.03, 5.93]} m={dark()} /><Bx g={[0.26, 0.04, 0.03]} p={[2.65, PY + 2.95, 5.93]} m={dark()} />
      <Bench p={[-12.5, PY, 5.1]} /><Bench p={[12.5, PY, 5.1]} /><Bench p={[-22, PY, 5.1]} /><Vending p={[6.4, PY, 6.2]} /><Vending p={[7.4, PY, 6.2]} />
      <Lamp p={[-9.6, PY, 5.3]} /><Lamp p={[9.6, PY, 5.3]} /><Lamp p={[-18, PY, 5.3]} /><Lamp p={[18, PY, 5.3]} />
      {[-34, -22, -10, 10, 22, 34].map((x) => <Pole key={x} x={x} z={-2.6} />)}
      {/* flower beds, signs, bicycles */}
      {[-9, 9, 11.5].map((x, i) => <group key={x} position={[x, 0, 9.4]}><Bx g={[2.2, 0.3, 0.8]} p={[0, 0.15, 0]} m={M("#ffffff", ttx("wood", 2, 1), 0.9)} /><Bx g={[2.0, 0.08, 0.6]} p={[0, 0.32, 0]} m={M("#4a3020", null, 1)} /><Flowers pts={[[-0.8, 0.0], [-0.4, 0.1], [0, -0.05], [0.4, 0.1], [0.8, 0.0]]} y={0.33} h={0.45} seed={i} /></group>)}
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
  const u = sm(clamp((t - t0) / 1.4)); const pop = u < 1 ? 1 + Math.sin(u * Math.PI) * 0.06 : 1; const h1 = 0.8; const h2 = h1 * (1 + 0.17 * 5) * u + h1 * (1 - u);
  const gridTex = memo("grfx", () => cv(256, 256, (g, w, h) => { g.fillStyle = "#f6f1e4"; g.fillRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(255,255,255,.7)"); gr.addColorStop(1, "rgba(200,190,160,.5)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(120,110,90,.35)"; g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, i * 42); g.lineTo(w, i * 42); g.stroke(); } for (let i = 0; i < 700; i++) { g.fillStyle = "rgba(120,100,70,.06)"; g.fillRect((i * 37) % w, (i * 91) % h, 2, 2); } }, false));
  const barTex = (c0: string, c1: string) => memo("grb" + c0, () => cv(128, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, c0); gr.addColorStop(0.5, c1); gr.addColorStop(1, c0); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = "rgba(255,255,255,.08)"; g.fillRect(0, y, w, 4); } for (let i = 0; i < 400; i++) { g.fillStyle = "rgba(0,0,0,.06)"; g.fillRect((i * 29) % w, (i * 53) % h, 2, 3); } }, false));
  return (
    <group position={p}>
      <Bx g={[2.9, 2.2, 0.14]} p={[0, 1.25, -0.08]} m={M("#6a4a30", ttx("wood", 2, 2), 0.8)} />
      <mesh position={[0, 1.25, 0.0]}><planeGeometry args={[2.6, 1.95]} /><meshStandardMaterial map={gridTex} roughness={0.7} /></mesh>
      <Bx g={[2.4, 0.06, 0.1]} p={[0, 0.34, 0.04]} m={M("#3a2a22", null, 0.6)} />
      {[0, 1].map((i) => { const h = i === 0 ? h1 : h2; const c0 = i ? "#2f9a4a" : "#8a847a"; const c1 = i ? "#7ae08a" : "#c8c2b6"; return (
        <group key={i} position={[-0.55 + i * 1.1, 0.37, 0.12]} scale={[1, i ? pop : 1, 1]}>
          <mesh position={[0, h / 2, 0]} castShadow><boxGeometry args={[0.8, h, 0.3]} /><meshStandardMaterial map={barTex(c0, c1)} roughness={0.45} metalness={0.1} emissive={i ? "#1a6a2a" : "#000000"} emissiveIntensity={i ? 0.25 : 0} /></mesh>
          <mesh position={[0, h + 0.015, 0]}><boxGeometry args={[0.84, 0.05, 0.34]} /><meshStandardMaterial color={i ? "#c8ffd0" : "#e8e4da"} roughness={0.3} /></mesh>
        </group>); })}
      <mesh position={[0.55, 0.37 + h2 + 0.32, 0.3]} scale={u} rotation={[0, 0, -0.04]}><boxGeometry args={[1.0, 0.34, 0.08]} /><meshStandardMaterial color="#c7312a" roughness={0.4} emissive="#7a1410" emissiveIntensity={0.5} /></mesh>
      <Glow p={[0.55, 0.37 + h2 * 0.6, 0.5]} s={2.2 * u} c="#7aff9a" o={0.35 * u} />
    </group>
  );
};

/* ---------------------------------------------------------------- the train (two cars, stops at the platform) */
const trainMat = (name: string) => memo("trm" + name, () => {
  const c: Record<string, [string, number, number, string?, number?]> = { White: ["#f4f1ea", 0.35, 0.25], Blue: ["#2f6fb8", 0.3, 0.35], DarkBlue: ["#10243a", 0.08, 0.5, "#2a5a8a", 0.25], Black: ["#1a1a20", 0.6, 0.2], Grey: ["#9aa2ac", 0.4, 0.5], Wheels: ["#2a2c34", 0.35, 0.7] };
  const [col, rough, metal, em, ei] = c[name] ?? ["#cccccc", 0.5, 0.2]; return new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: metal, emissive: em ?? "#000000", emissiveIntensity: ei ?? 0 });
});
const TrainPart: React.FC<{ name: string; x: number }> = ({ name, x }) => {
  const g = getModel(name); const parts = useMemo(() => { if (!g) return []; const out: { geo: THREE.BufferGeometry; mat: string[] }[] = []; g.updateMatrixWorld(true); g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const geo = m.geometry.clone(); geo.applyMatrix4(m.matrixWorld); const mats = Array.isArray(m.material) ? m.material : [m.material]; out.push({ geo, mat: mats.map((x) => x?.name ?? "White") }); }); return out; }, [g, name]);
  return <group position={[x, 0.33, 0]} scale={0.01}>{parts.map((p, i) => <mesh key={i} geometry={p.geo} material={p.mat.length > 1 ? p.mat.map((n) => trainMat(n)) : trainMat(p.mat[0])} castShadow receiveShadow />)}</group>;
};
/** a real modular commuter train (Quaternius, CC0): front car + wagon, length ~23 m, travels along x, front toward +x */
export const Train: React.FC<{ x: number }> = ({ x }) => (
  <group position={[x, 0, 0]}>
    <TrainPart name="HighSpeed_Wagon" x={-6.4} /><TrainPart name="HighSpeed_Front" x={5.6} />
  </group>
);

/** a poster wall of cat photos (for the fame shot) */
export const PosterWall: React.FC<{ p: V3; t: number }> = ({ p, t }) => <group position={p}>
  <Bx g={[6, 3.4, 0.2]} p={[0, 1.7, 0]} m={M("#ffffff", ttx("wood", 3, 1.4), 0.8)} />
  {Array.from({ length: 8 }, (_, i) => <group key={i} position={[-2.3 + (i % 4) * 1.55, 2.4 - Math.floor(i / 4) * 1.35, 0.12]} rotation={[0, 0, (i % 3 - 1) * 0.05]}><Bx g={[1.2, 1.0, 0.04]} p={[0, 0, 0]} m={M("#fffdf4", null, 0.6)} /><Sp r={0.28} p={[0, 0.0, 0.05]} m={M(["#e8892f", "#2a2024", "#f7f1e4"][i % 3], null, 0.8)} sc={[1, 0.9, 0.3]} /></group>)}
  {Array.from({ length: 5 }, (_, i) => { const k = (Math.sin(t * 9 + i * 2.3) + 1) / 2; return k > 0.93 ? <Glow key={i} p={[-2.6 + i * 1.3, 0.9 + (i % 2) * 0.6, 1.2]} s={1.6} c="#ffffff" o={0.7} /> : null; })}
</group>;
