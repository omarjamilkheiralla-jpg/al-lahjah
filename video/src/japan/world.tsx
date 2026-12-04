import * as THREE from "three";
import React, { useMemo } from "react";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Cy, Sp, Glow, M, BM, Char as CharBase, memo, rnd, type V3 } from "../eiffel/kit";
import { bake, texOf, type Kind, type Part } from "./models";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { facePerf, type FaceKey } from "../full/face";
import { rbox } from "../price/garment";
import { tj } from "./tex";
import { SENT, ss, se, clamp, sm } from "./timeline";

const SWAY = new Set<THREE.Material>();
/** wind: bends geometry more the higher it is above its base (works for plain and instanced meshes) */
const addSway = <M2 extends THREE.Material>(m: M2, amp = 0.05, inst = false): M2 => { if ((m.userData as any).swayed) return m; (m.userData as any).swayed = true; SWAY.add(m); m.onBeforeCompile = (sh) => { sh.uniforms.uT = { value: 0 }; (m.userData as any).sh = sh; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", `#include <begin_vertex>
  ${inst ? "vec3 org = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;" : "vec3 org = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;"}
  float hy = max(0.0, position.y);
  float ph = org.x * 0.31 + org.z * 0.23;
  transformed.x += sin(uT * 1.35 + ph + position.y * 0.5) * ${amp.toFixed(3)} * hy + sin(uT * 3.1 + ph * 2.0 + position.x * 2.0) * ${(amp * 0.25).toFixed(3)} * hy;
  transformed.z += cos(uT * 1.1 + ph * 1.3) * ${(amp * 0.7).toFixed(3)} * hy;`); }; return m; };
const feedSway = (t: number) => SWAY.forEach((m) => { const sh = (m.userData as any).sh; if (sh) sh.uniforms.uT.value = t; });
const rbg = (w: number, h: number, d: number) => memo(`rbg${w},${h},${d}`, () => new RoundedBoxGeometry(w, h, d, 2, Math.min(0.1, Math.min(w, h, d) * 0.42)));
/** soft box: every box in this world has rounded, cartoon edges */
const Bx: React.FC<{ g: V3; p: V3; m: THREE.Material; r?: V3; cast?: boolean; recv?: boolean }> = ({ g, p, m, r, cast = true, recv = true }) => <mesh geometry={rbg(...g)} material={m} position={p} rotation={r} castShadow={cast} receiveShadow={recv} />;
/** characters are drawn bigger so they read clearly in every shot */
const CH_SCALE = 1.05;
const Char = (props: React.ComponentProps<typeof CharBase>) => <CharBase {...props} p={[props.p[0], props.p[1] + 0.1, props.p[2]]} scale={(props.scale ?? 1) * CH_SCALE} />;
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixC = (a: string, b: string, k: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), clamp(k)).getHexString();
/** season weights at time t: autumn until the closure notice, winter, then spring from the first of March */
export const T_WIN = ss(5) - 0.05, T_SPR = ss(6) - 0.05;
export const season = (t: number) => { const w = sm(clamp((t - T_WIN) / 0.5)); const sp = sm(clamp((t - T_SPR) / 0.5)); return { aut: 1 - w, win: w * (1 - sp), spr: sp }; };
export type Seas = ReturnType<typeof season>;
const SC = { leaf: ["#e9a02a", "#7a6a58", "#8fbf5a"], grass: ["#f4d868", "#dfe8f2", "#a8f070"], fog: ["#e9d6b8", "#c9d4e0", "#d8e6ea"], sun: ["#ffc98a", "#d6e2f2", "#fff1d6"] };
const blendS = (arr: string[], s: Seas) => mixC(mixC(arr[0], arr[1], s.win), arr[2], s.spr);

// ---------------------------------------------------------------- terrain
const nz = (x: number, z: number) => Math.sin(x * 0.07 + z * 0.05) * 0.6 + Math.sin(x * 0.19 - z * 0.13) * 0.3 + Math.sin(x * 0.011 + z * 0.021) * 1.4;
export const terrain = (x: number, z: number) => {
  if (z < -26) { const d = -z - 26; return Math.min(46, d * 0.22 + d * d * 0.004) + nz(x, z) * (0.3 + d * 0.05); }
  if (z > 60) { const d = z - 60; return Math.min(30, d * 0.12 + d * d * 0.002) + nz(x, z) * 0.7; }
  if (z < -16) return 0; // river bed
  return Math.max(0, nz(x * 0.4, z * 0.4) * 0.25 * clamp((Math.abs(z) - 14) / 20));
};
const TerrainGeo = () => memo("tGeo", () => { const g = new THREE.PlaneGeometry(420, 340, 140, 110); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) - 10; p.setXYZ(i, x, terrain(x, z), z); } g.computeVertexNormals(); return g; });
const Ground: React.FC<{ s: Seas }> = ({ s }) => {
  const gm = memo("gmat", () => new THREE.MeshStandardMaterial({ map: tj("grass", 90, 70), roughness: 1 }));
  const sm2 = memo("smat", () => new THREE.MeshStandardMaterial({ map: tj("snow", 80, 60), roughness: 0.95, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  gm.color.set(blendS(SC.grass, { aut: s.aut, win: 0, spr: s.spr })); sm2.opacity = s.win;
  return <group><mesh geometry={TerrainGeo()} material={gm} position={[0, -0.02, 10]} receiveShadow /><mesh geometry={TerrainGeo()} material={sm2} position={[0, 0.03, 10]} visible={s.win > 0.02} receiveShadow /></group>;
};

// ---------------------------------------------------------------- forests (instanced)
const noGo = (x: number, z: number) => (z > -16 && z < 54 && Math.abs(x) < 110) || (z > -26 && z < -14);
const placeTrees = (seed: number, n: number, zr: [number, number], xr: [number, number], skip: (x: number, z: number) => boolean, minD = 3.6) => { const r = rnd(seed); const out: { x: number; z: number; s: number; v: number }[] = []; let guard = 0; while (out.length < n && guard++ < n * 14) { const x = mix(xr[0], xr[1], r()), z = mix(zr[0], zr[1], r()); if (skip(x, z)) continue; if (out.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < minD * minD)) continue; out.push({ x, z, s: 0.75 + r() * 0.7, v: 0.78 + r() * 0.3 }); } return out; };
const lump = (r: number, y: number, sy = 1) => { const g = new THREE.SphereGeometry(r, 12, 9); g.scale(1, sy, 1); g.translate(0, y, 0); return g.toNonIndexed(); };
const cedarG = () => memo("cedarG", () => mergeGeometries([lump(1.9, 2.6, 0.95), lump(1.55, 4.2, 0.95), lump(1.2, 5.7, 0.95), lump(0.85, 7.0, 1.0), lump(0.5, 8.0, 1.2)])!);
const larchG = () => memo("larchG", () => mergeGeometries([lump(1.6, 3.0, 0.9), lump(1.3, 4.5, 0.95), lump(1.0, 5.9, 1.0), lump(0.65, 7.1, 1.1)])!);
const trunkG = () => memo("trunkG", () => { const g = new THREE.CylinderGeometry(0.16, 0.26, 3.2, 6); g.translate(0, 1.6, 0); return g; });
const birchG = () => memo("birchG", () => { const a = new THREE.SphereGeometry(1.3, 8, 6); a.translate(0, 5.0, 0); const b = new THREE.SphereGeometry(0.9, 8, 6); b.translate(0.5, 6.4, 0.2); return mergeGeometries([a, b].map((g) => g.toNonIndexed()))!; });
const birchT = () => memo("birchT", () => { const g = new THREE.CylinderGeometry(0.1, 0.16, 5.4, 6); g.translate(0, 2.7, 0); return g; });
const Inst: React.FC<{ geo: THREE.BufferGeometry; mat: THREE.Material; list: { x: number; z: number; s: number; v: number }[]; ground?: boolean; shade?: boolean }> = ({ geo, mat, list, ground = true, shade = false }) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(() => { const m = ref.current!; const o = new THREE.Object3D(); const c = new THREE.Color(); list.forEach((q, i) => { o.position.set(q.x, ground ? terrain(q.x, q.z) - 0.05 : 0, q.z); o.scale.set(q.s, q.s * (0.9 + (q.v - 0.78)), q.s); o.rotation.y = q.x * 7.7; o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setScalar(q.v)); }); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); }, [list]);
  return <instancedMesh ref={ref} args={[geo, mat, list.length]} castShadow={shade} receiveShadow frustumCulled={false} />;
};
const Forest: React.FC<{ s: Seas }> = ({ s }) => {
  const L = useMemo(() => ({
    cedar: placeTrees(3, 330, [-110, 3], [-130, 130], noGo).concat(placeTrees(13, 90, [66, 130], [-130, 130], () => false)),
    larch: placeTrees(5, 420, [-100, -3], [-130, 130], noGo).concat(placeTrees(15, 60, [64, 120], [-130, 130], () => false)),
    birch: placeTrees(7, 150, [-40, -5], [-60, 90], (x, z) => noGo(x, z) || (z > -9)),
    near: placeTrees(21, 14, [-12, -6], [-45, 45], (x) => Math.abs(x) < 16),
  }), []);
  const cm = memo("cedarM", () => addSway(new THREE.MeshStandardMaterial({ color: "#2f7a52", roughness: 0.9 }), 0.012, true));
  const lm = memo("larchM", () => addSway(new THREE.MeshStandardMaterial({ color: "#f2a82a", roughness: 0.9 }), 0.014, true));
  const bm = memo("birchLM", () => new THREE.MeshStandardMaterial({ color: "#e0c040", roughness: 1, flatShading: true }));
  const tm = memo("trunkM", () => new THREE.MeshStandardMaterial({ map: tj("bark"), color: "#6a5040", roughness: 1 }));
  const wm = memo("birchTM", () => new THREE.MeshStandardMaterial({ color: "#efece4", roughness: 0.9 }));
  lm.color.set(blendS(SC.leaf, s)); bm.color.set(mixC(mixC("#e8c838", "#8a7a68", s.win), "#8fc060", s.spr)); cm.color.set(mixC(mixC("#2f7a52", "#d6e4ea", s.win * 0.7), "#3a9a58", s.spr));
  lm.visible = true; bm.visible = true;
  const snowLarch = s.win > 0.5;
  return <group>
    <Inst geo={cedarG()} mat={cm} list={L.cedar} /><Inst geo={trunkG()} mat={tm} list={L.cedar} />
    <Inst geo={larchG()} mat={lm} list={L.larch.concat(L.near)} shade /><Inst geo={trunkG()} mat={tm} list={L.larch.concat(L.near)} />
    <Inst geo={birchG()} mat={bm} list={L.birch} /><Inst geo={birchT()} mat={wm} list={L.birch} />
    {snowLarch ? null : null}
  </group>;
};
// ---------------------------------------------------------------- real tree / bush / grass / rock models (Quaternius, CC0)
type TI = { x: number; z: number; s: number; v: number };
const SPT: Record<string, { bark: string; leaf: string }> = { MapleTree: { bark: "MapleTree_Bark.jpg", leaf: "MapleTree_Leaves_BW.png" }, BirchTree: { bark: "BirchTree_Bark.jpg", leaf: "Leaves_BW.png" }, NormalTree: { bark: "MapleTree_Bark.jpg", leaf: "Leaves_BW.png" }, PineTree: { bark: "PineTree_Bark.jpg", leaf: "PineTree_Leaves.png" }, Bush: { bark: "Bush_Leaves.png", leaf: "Bush_Leaves.png" }, Flower: { bark: "Flowers.png", leaf: "Flowers.png" }, Grass: { bark: "Grass.png", leaf: "Grass.png" }, Rock: { bark: "Rocks.jpg", leaf: "Rocks.jpg" } };
const matFor = (sp: string, kind: Kind, grp: string) => memo(`rm${sp}${kind}${grp}`, () => {
  const t = SPT[sp] ?? SPT.MapleTree; const isLeaf = kind === "leaf" || kind === "flower" || kind === "grass";
  const m = new THREE.MeshStandardMaterial({ map: texOf(kind === "bark" || kind === "rock" ? t.bark : t.leaf) ?? null, roughness: 0.9, side: isLeaf ? THREE.DoubleSide : THREE.FrontSide, alphaTest: isLeaf ? 0.5 : 0 });
  return addSway(m, kind === "rock" ? 0 : sp === "Grass" ? 0.2 : sp === "PineTree" ? 0.012 : 0.02, true);
});
const PartInst: React.FC<{ part: Part; sp: string; grp: string; list: TI[]; leaf: string; bark: string; leafOn: boolean; shade: boolean; ground: boolean }> = ({ part, sp, grp, list, leaf, bark, leafOn, shade, ground }) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  const mats = part.kinds.map((k) => matFor(sp, k, grp));
  mats.forEach((m, i) => { const k = part.kinds[i]; if (k === "leaf" || k === "grass") { (m as THREE.MeshStandardMaterial).color.set(leaf); (m as THREE.MeshStandardMaterial).emissive.set(leaf); (m as THREE.MeshStandardMaterial).emissiveIntensity = 0.32; m.visible = leafOn; } else if (k === "flower") { (m as THREE.MeshStandardMaterial).color.set("#ffffff"); m.visible = leafOn; } else (m as THREE.MeshStandardMaterial).color.set(bark); });
  React.useLayoutEffect(() => { const q = ref.current; if (!q) return; const o = new THREE.Object3D(); const c = new THREE.Color(); list.forEach((t, i) => { o.position.set(t.x, ground ? terrain(t.x, t.z) - 0.04 : 0, t.z); o.scale.setScalar(t.s); o.rotation.set(0, t.x * 7.7 + t.z * 3.1, 0); o.updateMatrix(); q.setMatrixAt(i, o.matrix); q.setColorAt(i, c.setScalar(t.v)); }); q.instanceMatrix.needsUpdate = true; if (q.instanceColor) q.instanceColor.needsUpdate = true; q.computeBoundingSphere(); }, [list, ground]);
  return <instancedMesh ref={ref} args={[part.geo, mats.length > 1 ? mats : mats[0], Math.max(1, list.length)]} castShadow={shade} receiveShadow={shade} frustumCulled={false} count={list.length} />;
};
const Species: React.FC<{ name: string; h: number; list: TI[]; grp: string; leaf?: string; bark?: string; leafOn?: boolean; shade?: boolean; ground?: boolean }> = ({ name, h, list, grp, leaf = "#ffffff", bark = "#ffffff", leafOn = true, shade = false, ground = true }) => {
  if (!list.length) return null; const sp = name.split("_")[0];
  return <>{bake(name, h).map((p, i) => <PartInst key={i} part={p} sp={sp} grp={grp} list={list} leaf={leaf} bark={bark} leafOn={leafOn} shade={shade} ground={ground} />)}</>;
};
const split3 = (l: TI[]) => [l.filter((_, i) => i % 3 === 0), l.filter((_, i) => i % 3 === 1), l.filter((_, i) => i % 3 === 2)];
const RealForest: React.FC<{ s: Seas }> = ({ s }) => {
  const L = useMemo(() => ({
    pine: placeTrees(3, 300, [-110, 3], [-130, 130], noGo).concat(placeTrees(13, 80, [66, 130], [-130, 130], () => false)),
    broad: placeTrees(5, 260, [-100, -3], [-130, 130], noGo).concat(placeTrees(15, 50, [64, 120], [-130, 130], () => false)),
    birch: placeTrees(7, 90, [-40, -5], [-60, 90], (x, z) => noGo(x, z) || (z > -9), 4),
    near: [] as { x: number; z: number; s: number; v: number }[],
  }), []);
  const aut = (a: string, b: string) => mixC(mixC(a, b, s.win), "#8ed860", s.spr); const on = s.win < 0.6;
  const pineC = mixC(mixC("#3e8a5a", "#d2e2ea", s.win * 0.8), "#4aa86a", s.spr);
  return <group>
    {split3(L.pine).map((l, i) => <Species key={`p${i}`} name={`PineTree_${i + 1}`} h={9.5} list={l} grp="forest" leaf={pineC} bark="#8a6a50" />)}
    {split3(L.broad).map((l, i) => <Species key={`m${i}`} name={i === 2 ? "NormalTree_1" : `MapleTree_${i + 1}`} h={8} list={l} grp="forestB" leaf={i === 2 ? aut("#e8902a", "#ffffff") : aut("#f2a82a", "#ffffff")} bark="#9a7a60" leafOn={on} />)}
    {[L.birch.filter((_, i) => i % 2 === 0), L.birch.filter((_, i) => i % 2 === 1)].map((l, i) => <Species key={`b${i}`} name={`BirchTree_${i + 1}`} h={7} list={l} grp="birch" leaf={aut("#f0d850", "#ffffff")} bark="#f0ece4" leafOn={on} />)}
    <Species name="NormalTree_2" h={8.5} list={L.near} grp="near" leaf={aut("#e8902a", "#ffffff")} bark="#9a7a60" leafOn={on} shade />
  </group>;
};
const SAKURA: [number, number][] = [[8.5, 8.5], [12.6, 6.5], [18, 9.8], [-4, 9.5], [-36, 10.2], [24, 9.8], [30, 17], [28, 30.5], [34, 30.6], [37.5, 30.4], [46.5, 30.5], [50, 30.4], [56, 30.6]];
const Blossoms: React.FC<{ s: Seas }> = ({ s }) => {
  const lists = useMemo(() => split3(SAKURA.map(([x, z], i) => ({ x, z, s: 0.95 + (i % 3) * 0.12, v: 0.92 + (i % 4) * 0.05 }))), []);
  const col = mixC(mixC("#e8401e", "#ffffff", s.win), "#ffb4cc", s.spr);
  return <>{lists.map((l, i) => <Species key={i} name={`MapleTree_${i + 1}`} h={7} list={l} grp="sak" leaf={col} bark="#7a5a46" leafOn={s.win < 0.6} shade />)}</>;
};
const SceneryProps: React.FC<{ s: Seas }> = ({ s }) => {
  const L = useMemo(() => {
    const r = rnd(77); const ok = (x: number, z: number) => !(Math.abs(z) < 2.5 || (z > 1.8 && z < 6.6 && x > -8 && x < 9) || (z > 10.4 && z < 16.2) || (Math.abs(x - CROSS_X) < 2.4 && z < 12) || (x > 8.5 && x < 12 && z < 12) || (z > -24 && z < -14));
    const grass: TI[] = []; for (let g = 0; g < 900 && grass.length < 380; g++) { const x = mix(-55, 70, r()), z = mix(-12, 30, r()); if (ok(x, z)) grass.push({ x, z, s: 0.9 + r() * 0.8, v: 0.8 + r() * 0.35 }); }
    const bush: TI[] = []; for (let i = 0; i < 16; i++) bush.push({ x: -6 + i * 1.0, z: 7.6, s: 1.0 + (i % 3) * 0.2, v: 0.9 + (i % 4) * 0.05 }); for (let g = 0; g < 200 && bush.length < 46; g++) { const x = mix(-55, 65, r()), z = mix(16, 34, r()); if (z > 16.4 && !(x > -18 && x < -6 && z < 24) && !(x > -44 && x < -36 && z < 24)) bush.push({ x, z, s: 0.9 + r() * 0.7, v: 0.85 + r() * 0.2 }); }
    const flow: TI[] = []; for (let g = 0; g < 300 && flow.length < 70; g++) { const x = mix(-50, 65, r()), z = mix(-12, 30, r()); if (ok(x, z)) flow.push({ x, z, s: 0.9 + r() * 0.6, v: 0.9 + r() * 0.2 }); }
    const rock: TI[] = []; for (let i = 0; i < 40; i++) rock.push({ x: mix(-70, 70, r()), z: -16.2 - r() * 7.5, s: 0.7 + r() * 1.4, v: 0.7 + r() * 0.3 });
    return { grass, bush, flow, rock };
  }, []);
  const gc = mixC(mixC("#d8c860", "#e8f0f6", s.win), "#7ed860", s.spr); const bc = mixC(mixC("#b8c050", "#dfe9ee", s.win), "#6cc850", s.spr);
  return <group>
    {split3(L.grass).map((l, i) => i === 0 ? <Species key={i} name="Grass_Large" h={0.9} list={l} grp="grass" leaf={gc} leafOn={s.win < 0.85} /> : null)}
    {split3(L.bush).map((l, i) => i === 0 ? <Species key={i} name="Bush_Flowers" h={1.1} list={l} grp="bushF" leaf={bc} leafOn shade /> : i === 1 ? <Species key={i} name="Bush_Large" h={1.4} list={l} grp="bushL" leaf={bc} leafOn shade /> : null)}
    <Species name="Flower_3_Clump" h={0.6} list={L.flow.filter((_, i) => i % 2 === 0)} grp="fl3" leafOn={s.win < 0.6} /><Species name="Flower_4_Clump" h={0.6} list={L.flow.filter((_, i) => i % 2 === 1)} grp="fl4" leafOn={s.win < 0.6} />
    {split3(L.rock).map((l, i) => <Species key={i} name={`Rock_${i + 1}`} h={1.0} list={l} grp="rock" leaf="#ffffff" bark={mixC("#b8b4ac", "#f0f4fa", s.win * 0.6)} shade />)}
  </group>;
};
// big soft mountains far away
const Mountains: React.FC<{ s: Seas }> = ({ s }) => {
  const mm = memo("mtM", () => new THREE.MeshStandardMaterial({ color: "#5a7a8a", roughness: 1, fog: true }));
  const sn = memo("mtS", () => new THREE.MeshStandardMaterial({ color: "#f4f8ff", roughness: 1 }));
  mm.color.set(mixC(mixC("#4f8f7a", "#9aaec4", s.win), "#4f9a78", s.spr)); sn.opacity = 1;
  const pk = useMemo(() => { const r = rnd(9); return Array.from({ length: 16 }, (_, i) => ({ x: -260 + i * 36 + r() * 20, z: -190 - r() * 60, h: 70 + r() * 70, w: 70 + r() * 50 })); }, []);
  return <group>{pk.map((p, i) => <group key={i} position={[p.x, 0, p.z]}><mesh material={mm} position={[0, -8, 0]} scale={[p.w * 1.1, p.h * 0.95, p.w * 1.1]}><sphereGeometry args={[1, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh><mesh material={sn} position={[0, p.h * 0.72 - 8, 0]} scale={[p.w * 0.36, p.h * 0.26, p.w * 0.36]} visible={s.win > 0.3 || i % 3 === 0}><sphereGeometry args={[1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh></group>)}</group>;
};
const River: React.FC<{ t: number; s: Seas }> = ({ t, s }) => {
  const m = memo("riverM", () => new THREE.MeshStandardMaterial({ map: tj("water", 40, 3), roughness: 0.25, metalness: 0.2, color: "#9ac0d8" }));
  m.map!.offset.x = -t * 0.02; m.color.set(mixC("#9ac0d8", "#d8e8f4", s.win * 0.6));
  return <group><mesh material={m} position={[0, 0.02, -20]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[300, 6]} /></mesh>
    {Array.from({ length: 40 }, (_, i) => <mesh key={i} position={[-90 + i * 4.6 + Math.sin(i) * 1.4, 0.15, -17 + (i % 2) * -6.4 + Math.cos(i * 3) * 0.5]} scale={[1 + (i % 3) * 0.4, 0.5, 0.8]} castShadow><dodecahedronGeometry args={[0.45, 0]} /><meshStandardMaterial color="#7e7a72" roughness={1} flatShading /></mesh>)}</group>;
};

// ---------------------------------------------------------------- sky + fog + light
export const Sky2: React.FC<{ s: Seas; cam: V3; warm?: number }> = ({ s, cam, warm = 0 }) => <group position={[cam[0], 0, cam[2]]}>{([["skyAut", s.aut], ["skyWin", s.win], ["skySpr", s.spr]] as [string, number][]).map(([n, w], i) => <mesh key={n} renderOrder={-2 + i} visible={w > 0.01}><sphereGeometry args={[560, 24, 16]} /><meshBasicMaterial map={tj(n)} color={mixC("#ffffff", "#ff9a68", warm * 0.85)} side={THREE.BackSide} fog={false} depthWrite={false} transparent opacity={i === 0 ? 1 : w} /></mesh>)}</group>;
export const Lights: React.FC<{ s: Seas; t: number }> = ({ s, t }) => {
  const sunC = blendS(SC.sun, s); const sunI = mix(mix(2.3, 1.1, s.win), 2.2, s.spr); const hemiI = mix(mix(0.85, 1.15, s.win), 1.1, s.spr);
  const ang = mix(mix(0.55, 0.9, s.win), 0.8, s.spr); const sp: V3 = [-30 * Math.cos(ang) + 8, 46 * Math.sin(ang) + 8, 30];
  return <>
    <hemisphereLight args={[mixC("#ffe6c4", "#d6e2f4", s.win), mixC("#6a5a40", "#a8b4c4", s.win), hemiI]} />
    <directionalLight color={sunC} intensity={sunI} position={sp} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-36} shadow-camera-right={36} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-camera-near={1} shadow-camera-far={140} shadow-bias={-0.0015} shadow-normalBias={0.06} />
  </>;
};
export const fogOf = (s: Seas): [string, number, number] => [blendS(SC.fog, s), 55, 330];

// ---------------------------------------------------------------- the station
const WOODC = "#8a6a4a";
const Hut: React.FC<{ s: Seas; t: number }> = ({ s, t }) => {
  const wood = M("#ffffff", tj("wood", 3, 2), 0.85, "#2a1a10", 0.1); const roof = M("#ffffff", tj("roof", 4, 2), 0.7); const snow = s.win;
  const notice = t > T_WIN - 0.2;
  return <group position={[2.2, 0.5, 5.0]}>
    {/* back + side walls, open front facing the tracks */}
    <Bx g={[5.2, 2.5, 0.2]} p={[0, 1.25, 1.1]} m={wood} /><Bx g={[0.2, 2.5, 2.4]} p={[-2.5, 1.25, 0]} m={wood} /><Bx g={[0.2, 2.5, 2.4]} p={[2.5, 1.25, 0]} m={wood} />
    <Bx g={[5.4, 0.12, 2.8]} p={[0, 0.05, 0]} m={M("#6a5a46", tj("concrete", 3, 1), 0.9)} />
    {/* little gable roof */}
    {[-1, 1].map((sd) => <mesh key={sd} material={roof} position={[0, 2.95, sd * 0.74]} rotation={[sd * 0.5, 0, 0]} castShadow receiveShadow><boxGeometry args={[5.8, 0.12, 1.9]} /></mesh>)}
    <Bx g={[5.9, 0.14, 0.18]} p={[0, 3.35, 0]} m={M("#3a2a28", null, 0.8)} />
    {snow > 0.02 ? [-1, 1].map((sd) => <mesh key={`sn${sd}`} position={[0, 3.04 + 0.16 * snow, sd * 0.74]} rotation={[sd * 0.5, 0, 0]} scale={[1, snow, 1]}><boxGeometry args={[5.9, 0.2, 2.0]} /><meshStandardMaterial color="#f4f8ff" roughness={0.95} /></mesh>) : null}
    {/* inside: bench, window on back wall, a calendar, a lantern */}
    <Bx g={[3.4, 0.1, 0.7]} p={[0, 0.5, 0.55]} m={M("#a8855a", tj("wood", 2, 1), 0.8)} /><Bx g={[0.12, 0.5, 0.5]} p={[-1.5, 0.25, 0.55]} m={M("#7a5a3a", null, 0.9)} /><Bx g={[0.12, 0.5, 0.5]} p={[1.5, 0.25, 0.55]} m={M("#7a5a3a", null, 0.9)} />
    <mesh position={[-1.2, 1.55, 0.99]} rotation={[0, Math.PI, 0]}><planeGeometry args={[1.0, 1.1]} /><meshStandardMaterial map={tj("timetable")} emissive="#fff" emissiveMap={tj("timetable")} emissiveIntensity={0.35} /></mesh>
    <mesh position={[1.0, 1.5, 0.99]} rotation={[0, Math.PI, 0]}><planeGeometry args={[0.8, 0.93]} /><meshStandardMaterial map={tj("calendar")} emissive="#fff" emissiveMap={tj("calendar")} emissiveIntensity={0.35} /></mesh>
    {notice ? <mesh position={[0.0, 1.6, 0.985]} rotation={[0, Math.PI, 0.03]}><planeGeometry args={[0.72, 1.0]} /><meshStandardMaterial map={tj("notice")} emissive="#fff" emissiveMap={tj("notice")} emissiveIntensity={0.5} /></mesh> : null}
    <group position={[-1.9, 0, 0.1]}><Cy r={0.26} h={0.7} p={[0, 0.38, 0]} m={M("#2a2a30", null, 0.4)} s={12} /><Cy r={0.04} h={1.6} p={[0, 1.4, 0]} m={M("#2a2a30", null, 0.4)} s={6} /><Sp r={0.06} p={[0, 0.45, 0.26]} m={M("#ff7030", null, 0.4, "#ff6020", 1.6)} /></group>
    <Sp r={0.14} p={[2.0, 2.45, -0.5]} m={M("#fff0c0", null, 0.4, "#ffd890", 1.4)} /><Glow p={[2.0, 2.45, -0.5]} s={2.4} c="#ffd48a" o={0.5} />
  </group>;
};
const Lamp: React.FC<{ p: V3; on?: number }> = ({ p, on = 1 }) => <group position={p}><Cy r={0.06} h={3.2} p={[0, 1.6, 0]} m={M("#3a3a42", null, 0.6)} s={8} /><Bx g={[0.5, 0.06, 0.06]} p={[0.2, 3.15, 0]} m={M("#3a3a42", null, 0.6)} /><Cy r={0.18} rb={0.26} h={0.3} p={[0.4, 3.0, 0]} m={M("#fff4cc", null, 0.4, "#ffe2a0", 1.2 * on)} s={8} /><Glow p={[0.4, 2.95, 0]} s={3.2} c="#ffe0a0" o={0.38 * on} /></group>;
const Platform: React.FC<{ s: Seas; t: number }> = ({ s, t }) => {
  const conc = M("#ffffff", tj("concrete", 12, 2), 0.95);
  return <group>
    <Bx g={[16, 0.5, 4.5]} p={[0.5, 0.25, 4.15]} m={conc} /><Bx g={[16, 0.02, 0.4]} p={[0.5, 0.505, 2.3]} m={M("#f2c030", null, 0.7, "#f2c030", 0.12)} cast={false} />
    {Array.from({ length: 15 }, (_, i) => <Bx key={i} g={[0.5, 0.01, 0.4]} p={[-6.8 + i * 1.0, 0.512, 2.3]} m={M("#c8a020", null, 0.8)} cast={false} />)}
    {s.win > 0.02 ? <mesh position={[0.5, 0.52, 4.15]} scale={[1, s.win, 1]}><boxGeometry args={[15.9, 0.04, 4.4]} /><meshStandardMaterial color="#f4f8ff" roughness={0.95} /></mesh> : null}
    {/* ramp down to the path + fence */}
    <mesh position={[10.4, 0.25, 4.2]} rotation={[0, 0, -0.1]} castShadow receiveShadow><boxGeometry args={[4.4, 0.2, 3.4]} /><meshStandardMaterial map={tj("concrete", 2, 1)} roughness={0.95} /></mesh>
    {Array.from({ length: 16 }, (_, i) => <Cy key={i} r={0.03} h={1.0} p={[-7.2 + i * 1.0, 1.0, 6.3]} m={M("#6a6a72", null, 0.6)} s={5} cast={false} />)}
    <Bx g={[16, 0.05, 0.05]} p={[0.5, 1.45, 6.3]} m={M("#6a6a72", null, 0.6)} cast={false} /><Bx g={[16, 0.05, 0.05]} p={[0.5, 1.1, 6.3]} m={M("#6a6a72", null, 0.6)} cast={false} />
    {/* station name board on two posts, in front of the shelter */}
    <group position={[-3.4, 0.5, 3.3]}><Cy r={0.05} h={2.8} p={[-1.2, 1.4, 0]} m={M("#4a4a52", null, 0.6)} s={6} /><Cy r={0.05} h={2.8} p={[1.2, 1.4, 0]} m={M("#4a4a52", null, 0.6)} s={6} /><mesh position={[0, 2.25, 0]} castShadow><boxGeometry args={[2.7, 1.0, 0.08]} /><meshStandardMaterial map={tj("stationSign")} emissive="#fff" emissiveMap={tj("stationSign")} emissiveIntensity={0.28} /></mesh></group>
    {t > ss(6) + 4.7 ? <mesh position={[-3.4, 3.05, 3.24]} rotation={[0, Math.PI, -0.04]}><planeGeometry args={[2.0, 0.7]} /><meshStandardMaterial map={tj("closed")} emissive="#fff" emissiveMap={tj("closed")} emissiveIntensity={0.4} /></mesh> : null}<Lamp p={[-5.6, 0.5, 5.4]} /><Lamp p={[6.2, 0.5, 5.4]} /><Lamp p={[-1.0, 0.5, 5.4]} />
    {/* vending machines + trash + bike */}
    <group position={[6.6, 0.5, 5.7]}><Bx g={[0.9, 1.9, 0.8]} p={[0, 0.95, 0]} m={M("#e8e8ee", null, 0.4)} /><mesh position={[0, 1.1, -0.405]} rotation={[0, Math.PI, 0]}><planeGeometry args={[0.8, 1.6]} /><meshStandardMaterial map={tj("vend")} emissive="#fff" emissiveMap={tj("vend")} emissiveIntensity={0.9} /></mesh><Glow p={[0, 1.1, -0.8]} s={2.6} c="#bfe4ff" o={0.4} /></group>
    {[[-6.4, 5.0], [7.5, 3.6]].map(([x, z], i) => <Bicycle key={i} p={[x, 0.5, z]} ry={i ? 1.2 : 0.2} c={i ? "#2f6fb8" : "#c0402a"} />)}
    <group position={[7.9, 0.5, 5.3]}><Cy r={0.26} h={0.8} p={[0, 0.4, 0]} m={M("#2f5a3e", null, 0.6)} s={12} /><Cy r={0.29} h={0.1} p={[0, 0.85, 0]} m={M("#23472f", null, 0.5)} s={12} /></group>
  </group>;
};
export const Bicycle: React.FC<{ p: V3; ry: number; c: string }> = ({ p, ry, c }) => <group position={p} rotation={[0, ry, 0]}>{[-0.55, 0.55].map((x) => <mesh key={x} position={[x, 0.34, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.34, 0.025, 6, 22]} /><meshStandardMaterial color="#222" roughness={0.6} /></mesh>)}
  <mesh position={[0, 0.62, 0]} rotation={[0, 0, 0.12]}><boxGeometry args={[1.1, 0.04, 0.04]} /><meshStandardMaterial color={c} roughness={0.5} /></mesh><mesh position={[-0.1, 0.5, 0]} rotation={[0, 0, -1.0]}><boxGeometry args={[0.7, 0.04, 0.04]} /><meshStandardMaterial color={c} roughness={0.5} /></mesh>
  <mesh position={[0.52, 0.85, 0]}><boxGeometry args={[0.04, 0.04, 0.5]} /><meshStandardMaterial color="#222" roughness={0.5} /></mesh><mesh position={[-0.36, 0.86, 0]}><boxGeometry args={[0.28, 0.06, 0.2]} /><meshStandardMaterial color="#222" roughness={0.6} /></mesh><mesh position={[0.62, 0.62, 0]} rotation={[0, 0, 0.3]}><boxGeometry args={[0.05, 0.5, 0.05]} /><meshStandardMaterial color="#222" roughness={0.6} /></mesh>
  <mesh position={[0.88, 0.72, 0]}><boxGeometry args={[0.3, 0.22, 0.34]} /><meshStandardMaterial color="#bfc4ca" roughness={0.5} /></mesh></group>;

// ---------------------------------------------------------------- track, poles, wires
const Track: React.FC<{ s: Seas }> = ({ s }) => {
  const sl = useMemo(() => { const g = new THREE.BoxGeometry(0.28, 0.14, 2.5); return g; }, []);
  const mt = M("#4a3a30", null, 1); const rm = M("#9a9aa2", null, 0.4, undefined, 1, { metalness: 0.7 } as any);
  const X0 = -150, X1 = 150; const n = Math.round((X1 - X0) / 0.7);
  return <group>
    <mesh position={[0, 0.0, 0]} receiveShadow><boxGeometry args={[300, 0.2, 3.6]} /><meshStandardMaterial map={tj("gravel", 160, 2)} roughness={1} /></mesh>
    <InstSleep n={n} x0={X0} x1={X1} m={mt} />
    {[-0.53, 0.53].map((z) => <mesh key={z} position={[0, 0.2, z]} castShadow><boxGeometry args={[300, 0.16, 0.08]} /><primitive object={rm} attach="material" /></mesh>)}
    {s.win > 0.02 ? <mesh position={[0, 0.12, 0]} scale={[1, s.win, 1]}><boxGeometry args={[300, 0.02, 3.4]} /><meshStandardMaterial color="#f4f8ff" roughness={0.95} /></mesh> : null}
  </group>;
};
const InstSleep: React.FC<{ n: number; x0: number; x1: number; m: THREE.Material }> = ({ n, x0, x1, m }) => { const ref = React.useRef<THREE.InstancedMesh>(null); React.useLayoutEffect(() => { const o = new THREE.Object3D(); for (let i = 0; i < n; i++) { o.position.set(x0 + i * ((x1 - x0) / n), 0.16, 0); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix); } ref.current!.instanceMatrix.needsUpdate = true; ref.current!.computeBoundingSphere(); }, []); return <instancedMesh ref={ref} args={[new THREE.BoxGeometry(0.26, 0.12, 2.3), m, n]} frustumCulled={false} receiveShadow />; };
const catenary = (a: V3, b: V3, sag: number) => memo(`wire${a}${b}${sag}`, () => { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(new THREE.Vector3(mix(a[0], b[0], u), mix(a[1], b[1], u) - sag * 4 * u * (1 - u), mix(a[2], b[2], u))); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.012, 4); });
const Poles: React.FC = () => {
  const xs = Array.from({ length: 14 }, (_, i) => -110 + i * 20);
  const wire = M("#1a1a1e", null, 0.6);
  return <group>{xs.map((x, i) => <group key={x} position={[x, 0, 9.3]}><Cy r={0.14} rb={0.2} h={9} p={[0, 4.5, 0]} m={M("#7a5e44", tj("bark"), 0.95)} s={6} /><Bx g={[0.1, 0.1, 2.2]} p={[0, 8.2, 0]} m={M("#6a5238", null, 0.9)} /><Bx g={[0.1, 0.1, 1.6]} p={[0, 7.4, 0]} m={M("#6a5238", null, 0.9)} />{[-1, 0, 1].map((k) => <Cy key={k} r={0.04} h={0.2} p={[0, 8.35, k * 1.0]} m={M("#dcdcd8", null, 0.5)} s={6} cast={false} />)}
    {i < xs.length - 1 ? [-1, 0, 1].map((k) => <mesh key={k} geometry={catenary([0, 8.4, k * 1.0], [20, 8.4, k * 1.0], 0.9)} material={wire} />) : null}</group>)}</group>;
};

// ---------------------------------------------------------------- the train (JR railcar with a real interior)
export type TrainId = "A" | "B" | "C";
const dep = (t0: number, t: number, k = 2.2) => 0.5 + k * (t - t0) * (t - t0);
export const trainX = (id: TrainId, t: number): number => {
  if (id === "A") { const tA = ss(4) + 1.3; if (t < 10 || t > 26) return -600; return t < tA ? 0.5 - 1.5 * (tA - t) ** 2 : t < tA + 3 ? 0.5 : dep(tA + 3, t); }
  if (id === "B") { const tA = T_SPR + 0.3; if (t < 21 || t > 38) return -600; return t < tA ? 0.5 - 2.4 * (tA - t) ** 2 : t < tA + 3.4 ? 0.5 : dep(tA + 3.4, t); }
  const tA = SENT[9].end + 2.4; if (t < 49) return -600; return t < tA ? 0.5 - 1.3 * (tA - t) ** 2 : 0.5;
};
export const trainOpen = (id: TrainId, t: number) => { const x = trainX(id, t); const tx2 = trainX(id, t + 0.3); const tx0 = trainX(id, t - 0.3); const still = Math.abs(tx2 - tx0) < 0.06 && Math.abs(x - 0.5) < 0.2; return still ? 1 : 0; };
const WL = 2.05;
const ROWS = [-8.0, -6.6, -3.0, -1.4, 0.2, 1.8, 3.4];
const PIL = [-9.6, -8.3, -6.9, -5.8, -4.4, -3.2, -1.9, -0.6, 0.7, 2.0, 3.3, 4.4, 5.8, 7.0, 8.3, 9.6];
const Train: React.FC<{ x: number; open: number; t: number; moving: boolean; lit?: boolean }> = ({ x, open, t, moving, lit = true }) => {
  if (x < -300) return null;
  const cream = M("#ffffff", tj("trainSide", 8, 1), 0.55); const green = M("#2f7a4a", null, 0.5); const dark = M("#3a3c44", null, 0.7); const glass = BM("#a8c8e0", null, 0.16, THREE.NormalBlending, THREE.DoubleSide);
  const seat = M("#ffffff", tj("seat", 4, 1), 0.9); const sway = moving ? Math.sin(t * 9 + x * 0.3) * 0.0025 : 0;
  return <group position={[x, 0, 0]} rotation={[sway, 0, 0]}>
    {/* underframe, skirts and wheel sets */}
    <Bx g={[19.6, 0.4, 2.5]} p={[0, 0.7, 0]} m={dark} />
    {[-6.4, 6.4].map((bx) => <group key={bx} position={[bx, 0, 0]}><Bx g={[2.8, 0.22, 2.0]} p={[0, 0.55, 0]} m={dark} />{[-1.0, 1.0].map((ax) => [-0.62, 0.62].map((z) => <mesh key={`${ax}${z}`} position={[ax, 0.46, z]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.42, 0.42, 0.14, 14]} /><meshStandardMaterial color="#2a2a30" roughness={0.5} metalness={0.4} /></mesh>))}</group>)}
    {/* floor and ceiling */}
    <Bx g={[19.6, 0.16, 2.8]} p={[0, 1.02, 0]} m={M("#b8a890", tj("wood", 6, 1), 0.7)} /><Bx g={[19.6, 0.12, 2.8]} p={[0, 3.95, 0]} m={M("#f0ece0", null, 0.8)} />
    {[-0.55, 0.55].map((z) => <Bx key={z} g={[18.4, 0.04, 0.32]} p={[0, 3.86, z]} m={M("#fffbe8", null, 0.3, "#fff4d0", 1.6)} cast={false} />)}
    {/* both side walls: lower band (with door gaps), upper band, pillars, glass, green stripe */}
    {[1, -1].map((sd) => <group key={sd}>
      {[[-10, -5.8], [-4.4, 4.4], [5.8, 10]].map(([a, b], i) => <Bx key={i} g={[b - a, 1.0, 0.12]} p={[(a + b) / 2, 1.38, sd * 1.4]} m={cream} />)}
      <Bx g={[20, 0.95, 0.12]} p={[0, 3.52, sd * 1.4]} m={cream} />
      {[[-10, -5.8], [-4.4, 4.4], [5.8, 10]].map(([a, b], i) => <Bx key={`g${i}`} g={[b - a, 0.16, 0.14]} p={[(a + b) / 2, 1.93, sd * 1.43]} m={green} cast={false} />)}<Bx g={[20, 0.08, 0.14]} p={[0, 3.04, sd * 1.43]} m={green} cast={false} />
      {PIL.map((px) => <Bx key={px} g={[0.2, 1.2, 0.14]} p={[px, 2.48, sd * 1.4]} m={cream} />)}
      {PIL.slice(0, -1).map((a, i) => { const b = PIL[i + 1]; if ((a === -5.8 && b === -4.4) || (a === 4.4 && b === 5.8)) return null; return <mesh key={i} position={[(a + b) / 2, 2.48, sd * 1.4]} material={glass}><planeGeometry args={[b - a - 0.2, 1.15]} /></mesh>; })}
      {[[-5.1], [5.1]].map(([dx]) => <group key={dx}>{[-1, 1].map((h) => <Bx key={h} g={[0.64, 2.0, 0.07]} p={[dx + h * (0.33 + open * 0.62), 2.0, sd * 1.46]} m={M("#e4e0d0", null, 0.5)} />)}</group>)}
      {[-5.1, 5.1].map((dx) => <Bx key={dx} g={[1.5, 0.05, 0.4]} p={[dx, 0.97, sd * 1.5]} m={dark} cast={false} />)}
    </group>)}
    {/* forward-facing seat rows on both sides of the aisle: cushion, high back behind the passenger, two legs */}
    {[1, -1].map((sd) => ROWS.map((rx) => <group key={`${sd}${rx}`}>
      <Bx g={[0.56, 0.2, 0.92]} p={[rx, 1.52, sd * 0.88]} m={seat} /><Bx g={[0.14, 0.78, 0.92]} p={[rx + 0.31, 1.93, sd * 0.88]} m={seat} />
      {[-0.36, 0.36].map((dz) => <Bx key={dz} g={[0.5, 0.42, 0.06]} p={[rx, 1.31, sd * 0.88 + dz]} m={M("#33384a", null, 0.5)} />)}
    </group>))}
    {/* rails and hanging straps */}
    {[-0.5, 0.5].map((z) => <Cy key={z} r={0.025} h={18} p={[0, 3.55, z]} m={M("#c8cad0", null, 0.3, undefined, 1, { metalness: 0.8 } as any)} rot={[0, 0, Math.PI / 2]} s={6} cast={false} />)}
    {Array.from({ length: 16 }, (_, i) => [-0.5, 0.5].map((z) => <group key={`${i}${z}`} position={[-8.4 + i * 1.12, 3.55, z]} rotation={[moving ? Math.sin(t * 3.1 + i) * 0.08 : 0, 0, moving ? Math.sin(t * 2.3 + i * 1.7) * 0.06 : 0]}><mesh position={[0, -0.3, 0]}><boxGeometry args={[0.02, 0.5, 0.04]} /><meshStandardMaterial color="#d8d8dc" roughness={0.5} /></mesh><mesh position={[0, -0.6, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.1, 0.02, 6, 14]} /><meshStandardMaterial color="#e8e8ee" roughness={0.4} /></mesh></group>))}
    {[1, -1].map((sd) => <group key={`dt${sd}`}>
      {PIL.slice(0, -1).map((a, i) => { const b = PIL[i + 1]; if ((a === -5.8 && b === -4.4) || (a === 4.4 && b === 5.8)) return null; const mx = (a + b) / 2; return <group key={i}><Bx g={[b - a - 0.18, 0.05, 0.1]} p={[mx, 1.9, sd * 1.43]} m={dark} cast={false} /><Bx g={[b - a - 0.18, 0.05, 0.1]} p={[mx, 3.04, sd * 1.43]} m={dark} cast={false} />{(i + (sd > 0 ? 0 : 3)) % 3 === 0 ? <mesh position={[mx, 2.78, sd * 1.355]} rotation={[0, sd > 0 ? 0 : Math.PI, 0]}><planeGeometry args={[b - a - 0.2, 0.55]} /><meshStandardMaterial color="#e8dcc0" roughness={1} side={THREE.DoubleSide} /></mesh> : null}</group>; })}
      {[-5.1, 5.1].map((dx) => <group key={dx}>{[-1, 1].map((h) => <mesh key={h} position={[dx + h * (0.33 + open * 0.62), 2.55, sd * 1.5]} rotation={[0, sd > 0 ? 0 : Math.PI, 0]}><planeGeometry args={[0.42, 0.7]} /><meshStandardMaterial color="#9ec0d8" roughness={0.2} transparent opacity={0.55} /></mesh>)}{[-1, 1].map((h) => <Bx key={`h${h}`} g={[0.04, 0.3, 0.05]} p={[dx + h * (0.08 + open * 0.62), 2.0, sd * 1.52]} m={M("#b8b8bc", null, 0.3)} cast={false} />)}</group>)}
      <Bx g={[19.8, 0.05, 0.12]} p={[0, 1.2, sd * 1.435]} m={M("#c8302a", null, 0.5)} cast={false} />
      {[-3.5, 3.5].map((tx) => <Cy key={tx} r={0.28} h={1.6} p={[tx, 0.55, sd * 0.85]} m={M("#3a3c44", null, 0.5)} rot={[0, 0, Math.PI / 2]} s={10} />)}
    </group>)}
    {[-7.5, -2.5, 2.5, 7.5].map((vx) => <Cy key={vx} r={0.22} h={0.35} p={[vx, 4.62, 0.7]} m={M("#b0b0b6", null, 0.5)} s={10} />)}
    <Bx g={[19.4, 0.06, 0.12]} p={[0, 4.46, 1.18]} m={M("#9a9aa0", null, 0.5)} cast={false} /><Bx g={[19.4, 0.06, 0.12]} p={[0, 4.46, -1.18]} m={M("#9a9aa0", null, 0.5)} cast={false} />
    {[1, -1].map((sd) => <group key={`cp${sd}`} position={[sd * 10.2, 0, 0]}><Bx g={[0.5, 0.22, 0.4]} p={[0, 0.82, 0]} m={M("#2a2a30", null, 0.5)} /><Bx g={[0.06, 0.34, 0.8]} p={[sd * 0.05, 1.2, 0]} m={M("#2a2a30", null, 0.5)} cast={false} />{[-0.5, 0.5].map((z) => <Bx key={z} g={[0.08, 0.04, 0.5]} p={[sd * 0.2, 3.4, z]} m={M("#1a1a1e", null, 0.5)} cast={false} />)}</group>)}
    {/* the roof, aircon box, end caps with windscreen, headlights, destination sign */}
    <mesh geometry={rbox(19.6, 0.5, 2.9, 0.22)} position={[0, 4.2, 0]} castShadow receiveShadow><meshStandardMaterial color="#e2dfd2" roughness={0.6} /></mesh>
    {[-4, 4].map((ax) => <Bx key={ax} g={[2.6, 0.4, 1.3]} p={[ax, 4.6, 0]} m={M("#c8c8cc", null, 0.6)} />)}
    {[1, -1].map((sd) => <group key={sd} position={[sd * 10, 0, 0]}>
      <Bx g={[0.3, 3.1, 2.9]} p={[0, 2.4, 0]} m={cream} /><Bx g={[0.32, 0.16, 2.95]} p={[sd * 0.01, 1.9, 0]} m={green} cast={false} />
      <mesh position={[sd * 0.17, 2.7, 0]} rotation={[0, sd * Math.PI / 2, 0]}><planeGeometry args={[2.1, 1.1]} /><meshStandardMaterial color="#1c2630" roughness={0.1} metalness={0.5} /></mesh>
      <mesh position={[sd * 0.17, 3.52, 0]} rotation={[0, sd * Math.PI / 2, 0]}><planeGeometry args={[1.3, 0.28]} /><meshStandardMaterial color="#201408" emissive="#ff9a3a" emissiveIntensity={lit ? 0.9 : 0.1} /></mesh>
      {[-0.95, 0.95].map((z) => <group key={z}><Sp r={0.17} p={[sd * 0.2, 1.6, z]} m={M(sd > 0 ? "#fff8e0" : "#ff4030", null, 0.3, sd > 0 ? "#fff0b0" : "#ff3020", lit ? 2.2 : 0.1)} />{lit ? <Glow p={[sd * 0.4, 1.6, z]} s={sd > 0 ? 3.0 : 1.4} c={sd > 0 ? "#fff0c0" : "#ff6050"} o={sd > 0 ? 0.55 : 0.4} /> : null}</group>)}
    </group>)}
    {[-6, 0, 6].map((px) => <pointLight key={px} position={[px, 3.4, 0]} color="#fff0d8" intensity={lit ? 9 : 2} distance={8} decay={1.6} />)}
  </group>;
};

// ---------------------------------------------------------------- level crossing (fumikiri)
const CROSS_X = -24;
const Crossing: React.FC<{ act: number; t: number }> = ({ act, t }) => {
  const flash = act > 0.2 ? (Math.floor(t * 2.4) % 2) : -1; const arm = M("#ffffff", tj("bridge", 12, 1), 0.6);
  const ang = (1 - act) * (Math.PI / 2 - 0.05);
  return <group position={[CROSS_X, 0, 0]}>
    <mesh position={[0, 0.215, 0]} receiveShadow><boxGeometry args={[3.6, 0.04, 4.6]} /><meshStandardMaterial map={tj("wood", 1, 1)} color="#c8b8a0" roughness={0.9} /></mesh>
    {[[1, 3.4], [-1, -3.4]].map(([sd, z]) => <group key={z} position={[sd * 1.9, 0, z]}>
      <Cy r={0.06} h={4.2} p={[0, 2.1, 0]} m={M("#2a2a30", null, 0.6)} s={6} />
      <mesh position={[0, 3.6, 0]}><boxGeometry args={[0.06, 0.62, 0.8]} /><meshStandardMaterial color="#f2d030" roughness={0.6} /></mesh>
      {[[0.22, 1], [-0.22, 0]].map(([dz, k], i) => <group key={i}><Sp r={0.11} p={[0.05, 3.9 - i * 0.0, dz * 1.2]} m={M("#800", null, 0.3, flash === k ? "#ff2010" : "#400000", flash === k ? 2.6 : 0.2)} />{flash === k ? <Glow p={[0.2, 3.9, dz * 1.2]} s={1.6} c="#ff3020" o={0.8} /> : null}</group>)}
      <group position={[0, 1.15, 0]} rotation={[0, 0, sd > 0 ? ang : -ang]}><Bx g={[3.5, 0.1, 0.1]} p={[sd > 0 ? -1.75 : 1.75, 0, 0]} m={arm} /></group>
      <mesh position={[0, 2.7, 0]} rotation={[0, 0, 0.78]}><boxGeometry args={[1.0, 0.16, 0.05]} /><meshStandardMaterial color="#f4f4f0" roughness={0.6} /></mesh><mesh position={[0, 2.7, 0]} rotation={[0, 0, -0.78]}><boxGeometry args={[1.0, 0.16, 0.05]} /><meshStandardMaterial color="#f4f4f0" roughness={0.6} /></mesh>
    </group>)}
  </group>;
};
export const crossingAct = (t: number) => { let a = 0; (["A", "B", "C"] as TrainId[]).forEach((id) => { const x = trainX(id, t); if (x > -400 && x + 10 > CROSS_X - 70 && x - 10 < CROSS_X + 16) a = 1; }); return a; };

// ---------------------------------------------------------------- Japanese houses, shop, school, farm
const gableGeo = (w: number, h: number) => memo(`gable${w}${h}`, () => { const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, h); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false }); g.translate(0, 0, -0.1); return g; });
type HouseP = { p: V3; w?: number; d?: number; h?: number; wall: string; roofC: string; s: Seas; ry?: number; porch?: boolean };
const House: React.FC<HouseP> = ({ p, w = 7, d = 6, h = 3.4, wall, roofC, s, ry = 0, porch = true }) => {
  const wm = M(wall, tj("siding", w / 2.5, h / 2.5), 0.85); const rm = M(roofC, tj("roofM", w / 1.5, 2), 0.55); const rise = d * 0.34; const slope = Math.atan2(rise, d / 2); const rl = Math.hypot(d / 2, rise) + 0.5;
  return <group position={p} rotation={[0, ry, 0]}>
    <Bx g={[w, h, d]} p={[0, h / 2, 0]} m={wm} />
    {[-1, 1].map((sd) => <group key={sd}><mesh material={rm} position={[0, h + rise / 2 + 0.05, sd * d / 4 + sd * 0.2]} rotation={[sd * slope, 0, 0]} castShadow receiveShadow><boxGeometry args={[w + 0.9, 0.14, rl]} /></mesh>
      {s.win > 0.02 ? <mesh position={[0, h + rise / 2 + 0.22 * s.win + 0.06, sd * d / 4 + sd * 0.2]} rotation={[sd * slope, 0, 0]} scale={[1, s.win, 1]}><boxGeometry args={[w + 0.9, 0.2, rl + 0.05]} /><meshStandardMaterial color="#f4f8ff" roughness={0.95} /></mesh> : null}</group>)}
    {[-1, 1].map((sd) => <mesh key={sd} geometry={gableGeo(d, rise)} material={wm} position={[sd * (w / 2 + 0.02), h, 0]} rotation={[0, Math.PI / 2, 0]} />)}
    <Bx g={[w + 0.9, 0.12, 0.16]} p={[0, h + rise + 0.08, 0]} m={M("#3a2a28", null, 0.8)} />
    {[-1, 1].map((k) => <group key={k} position={[k * w * 0.27, 1.95, -d / 2 - 0.02]}><Bx g={[1.7, 1.3, 0.1]} p={[0, 0, 0]} m={M("#f4f0e4", null, 0.6)} /><mesh position={[0, 0, -0.06]} rotation={[0, Math.PI, 0]}><planeGeometry args={[1.5, 1.1]} /><meshStandardMaterial color="#bcd8ea" roughness={0.15} metalness={0.3} emissive="#ffe0a8" emissiveIntensity={0.3} /></mesh><Bx g={[0.05, 1.1, 0.06]} p={[0, 0, -0.08]} m={M("#f4f0e4", null, 0.6)} cast={false} /><Bx g={[1.5, 0.05, 0.06]} p={[0, 0.1, -0.08]} m={M("#f4f0e4", null, 0.6)} cast={false} />{[-1, 1].map((c) => <mesh key={c} position={[c * 0.6, 0.1, -0.1]} rotation={[0, Math.PI, 0]}><planeGeometry args={[0.38, 1.0]} /><meshStandardMaterial color={c > 0 ? "#e8b8a8" : "#e8c8a0"} roughness={1} side={THREE.DoubleSide} /></mesh>)}<Bx g={[1.9, 0.08, 0.34]} p={[0, -0.7, -0.14]} m={M("#6a4a30", null, 0.8)} /><mesh position={[0.5, -0.5, -0.2]}><cylinderGeometry args={[0.1, 0.07, 0.18, 8]} /><meshStandardMaterial color="#b86a4a" roughness={0.9} /></mesh><Sp r={0.11} p={[0.5, -0.36, -0.2]} m={M("#4a8a3a", null, 0.9)} /></group>)}
    <Bx g={[1.0, 2.1, 0.08]} p={[0, 1.05, -d / 2 - 0.02]} m={M("#5a3a24", tj("wood", 1, 1), 0.8)} />
    {porch ? <><Bx g={[2.2, 0.1, 1.3]} p={[0, 2.35, -d / 2 - 0.55]} m={rm} /><Bx g={[2.2, 0.16, 1.3]} p={[0, 0.08, -d / 2 - 0.6]} m={M("#9a968c", tj("concrete", 1, 1), 0.9)} /></> : null}
    <Cy r={0.14} h={1.8} p={[w * 0.3, h + rise + 0.5, 0.4]} m={M("#4a4a54", null, 0.6)} s={8} />
    <Bx g={[w + 1.2, 0.3, 0.3]} p={[0, h - 0.05, -d / 2 - 0.1]} m={M("#7a7a82", null, 0.6)} cast={false} />
    <Bx g={[w + 0.4, 0.5, 0.1]} p={[0, 0.25, -d / 2 - 0.04]} m={M("#9a968c", tj("concrete", 3, 1), 0.9)} />
    <Bx g={[w + 3, 0.7, 0.5]} p={[0, 0.35, -d / 2 - 2.4]} m={M("#ffffff", tj("hedge", 4, 1), 0.95)} />
    <Cy r={0.4} h={0.9} p={[w / 2 + 0.9, 0.55, 0.5]} m={M("#3a6aa8", null, 0.5)} s={10} /><Bx g={[0.8, 0.6, 0.35]} p={[-w / 2 - 0.3, 0.7, 0.2]} m={M("#e8e8ee", null, 0.5)} />
    <Bx g={[1.4, 0.8, 0.5]} p={[-w / 2 + 0.2, 0.4, d / 2 + 0.3]} m={M("#8a6a44", tj("bark", 2, 1), 1)} />
  </group>;
};
const Shop: React.FC<{ s: Seas }> = ({ s }) => {
  const wood = M("#ffffff", tj("wood", 3, 2), 0.85, "#2a1a10", 0.1);
  return <group position={[-12, 0, 20]}>
    <Bx g={[8, 3.4, 0.2]} p={[0, 1.7, 2.6]} m={wood} /><Bx g={[0.2, 3.4, 5.2]} p={[-4, 1.7, 0]} m={wood} /><Bx g={[0.2, 3.4, 5.2]} p={[4, 1.7, 0]} m={wood} />
    <Bx g={[8, 0.12, 5.2]} p={[0, 0.06, 0]} m={M("#6a5a46", tj("concrete", 3, 1), 0.9)} /><Bx g={[8, 0.35, 0.2]} p={[0, 0.18, -2.6]} m={wood} /><Bx g={[8.4, 1.0, 0.24]} p={[0, 3.0, -2.62]} m={wood} />
    {[-1, 1].map((sd) => <mesh key={sd} material={M("#ffffff", tj("roof", 5, 2), 0.7)} position={[0, 4.1, sd * 1.5]} rotation={[sd * 0.4, 0, 0]} castShadow><boxGeometry args={[9, 0.14, 3.7]} /></mesh>)}
    {s.win > 0.02 ? [-1, 1].map((sd) => <mesh key={`s${sd}`} position={[0, 4.28 * 1 + 0.1 * s.win, sd * 1.5]} rotation={[sd * 0.4, 0, 0]} scale={[1, s.win, 1]}><boxGeometry args={[9, 0.2, 3.75]} /><meshStandardMaterial color="#f4f8ff" roughness={0.95} /></mesh>) : null}
    <mesh position={[0, 3.55, -2.77]} rotation={[0, Math.PI, 0]}><planeGeometry args={[5.4, 0.8]} /><meshStandardMaterial map={tj("shopBoard")} emissive="#fff" emissiveMap={tj("shopBoard")} emissiveIntensity={0.3} /></mesh>
    {[-1.8, 0, 1.8].map((x, i) => <mesh key={i} position={[x * 1.0, 2.95, -2.75]} rotation={[0, Math.PI, Math.sin(i) * 0.02]}><planeGeometry args={[1.7, 0.6]} /><meshStandardMaterial map={tj("noren")} side={THREE.DoubleSide} roughness={1} /></mesh>)}
    {/* inside: counter, shelves of goods, lantern light */}
    <Bx g={[5.4, 0.6, 0.8]} p={[0, 0.4, 1.0]} m={M("#7a5a3a", tj("wood", 2, 1), 0.8)} />
    {[-2.3, 0, 2.3].map((x) => <group key={x} position={[x, 0, 2.3]}>{[0, 1, 2].map((r) => <Bx key={r} g={[2.1, 0.06, 0.5]} p={[0, 0.9 + r * 0.8, 0]} m={M("#8a6a4a", null, 0.8)} />)}{[0, 1, 2].map((r) => <mesh key={r} position={[0, 1.22 + r * 0.8, -0.06]}><planeGeometry args={[2.0, 0.55]} /><meshStandardMaterial map={tj("goods")} /></mesh>)}</group>)}
    <Sp r={0.22} p={[-2.2, 3.0, -0.8]} m={M("#fff0d0", null, 0.4, "#ffd890", 1.4)} /><Glow p={[-2.2, 3.0, -0.8]} s={3} c="#ffd48a" o={0.5} />
    <pointLight position={[0, 2.8, 0.2]} color="#ffdca0" intensity={20} distance={9} decay={1.5} />
    <group position={[5.1, 0, -2.6]}><Bx g={[0.9, 1.9, 0.8]} p={[0, 0.95, 0]} m={M("#e8e8ee", null, 0.4)} /><mesh position={[0, 1.1, -0.405]} rotation={[0, Math.PI, 0]}><planeGeometry args={[0.8, 1.6]} /><meshStandardMaterial map={tj("vend")} emissive="#fff" emissiveMap={tj("vend")} emissiveIntensity={0.9} /></mesh></group>
  </group>;
};
const School: React.FC<{ s: Seas; t: number }> = ({ s, t }) => {
  const wl = M("#ffffff", tj("schoolWall", 1, 1), 0.85, "#fff4e0", 0.05); const flat = M("#e8e4d8", null, 0.9); const rf = M("#7a8a96", tj("roofM", 8, 3), 0.7);
  return <group position={[42, 0, 38]} rotation={[0, Math.PI, 0]}>
    <mesh position={[0, 0.01, 6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[44, 22]} /><meshStandardMaterial map={tj("gravel", 14, 7)} color="#d8c8a8" roughness={1} /></mesh>
    <mesh position={[0, 3.8, 0]} castShadow receiveShadow material={wl}><boxGeometry args={[30, 7.6, 9]} /></mesh>
    <Bx g={[31, 0.5, 10]} p={[0, 7.85, 0]} m={rf} />
    {s.win > 0.02 ? <mesh position={[0, 8.2 + 0.1 * s.win, 0]} scale={[1, s.win, 1]}><boxGeometry args={[31, 0.3, 10]} /><meshStandardMaterial color="#f4f8ff" roughness={0.95} /></mesh> : null}
    <mesh position={[0, 3.8, 4.55]} material={wl}><planeGeometry args={[30, 7.6]} /></mesh>
    <Bx g={[5, 11, 5]} p={[0, 5.5, 4.2]} m={flat} /><Bx g={[5.6, 0.6, 5.6]} p={[0, 11.1, 4.2]} m={rf} />
    <mesh position={[0, 9.0, 6.72]}><circleGeometry args={[1.4, 24]} /><meshStandardMaterial map={tj("clockface")} emissive="#fff" emissiveMap={tj("clockface")} emissiveIntensity={0.35} /></mesh>
    <mesh position={[0, 5.6, 6.72]}><planeGeometry args={[6, 1.9]} /><meshStandardMaterial map={tj("school")} emissive="#fff" emissiveMap={tj("school")} emissiveIntensity={0.3} /></mesh>
    <mesh position={[0, 3.2, 6.74]}><planeGeometry args={[7.2, 2.4]} /><meshStandardMaterial map={tj("grad")} emissive="#fff" emissiveMap={tj("grad")} emissiveIntensity={0.35} /></mesh>
    <group position={[0, 0, 6.72]}>
      <Bx g={[4.0, 3.0, 0.12]} p={[0, 1.5, -0.02]} m={M("#9a968c", tj("concrete", 2, 1), 0.9)} />
      {[-1, 1].map((sd) => <group key={sd}><Bx g={[1.5, 2.5, 0.08]} p={[sd * 0.78, 1.25, 0.06]} m={M("#4a5560", null, 0.5)} /><mesh position={[sd * 0.78, 1.35, 0.11]}><planeGeometry args={[1.28, 2.0]} /><meshStandardMaterial color="#cfe6f4" roughness={0.1} emissive="#ffe8c0" emissiveIntensity={0.55} /></mesh><Bx g={[0.05, 0.9, 0.06]} p={[sd * 0.1, 1.2, 0.16]} m={M("#c8c8cc", null, 0.3)} cast={false} /></group>)}
      <Bx g={[4.6, 0.14, 1.5]} p={[0, 2.95, 0.7]} m={M("#6a727c", null, 0.6)} /><Cy r={0.07} h={2.9} p={[-2.1, 1.45, 1.35]} m={M("#6a727c", null, 0.5)} s={6} /><Cy r={0.07} h={2.9} p={[2.1, 1.45, 1.35]} m={M("#6a727c", null, 0.5)} s={6} />
      {[0.15, 0.45, 0.75].map((z, i) => <Bx key={i} g={[4.8, 0.12, 0.5]} p={[0, 0.06 + i * 0.12, 1.2 + i * 0.45]} m={M("#b8b4aa", tj("concrete", 2, 1), 0.9)} />)}
    </group>
    {/* flagpole with Hinomaru, gate, bike racks */}
    <group position={[-9, 0, 10]}><Cy r={0.07} h={9} p={[0, 4.5, 0]} m={M("#d8d8de", null, 0.3)} s={6} /><mesh position={[0.95, 8.1, 0]} rotation={[0, 0, Math.sin(t * 2.1) * 0.03]}><planeGeometry args={[1.9, 1.25]} /><meshStandardMaterial map={tj("flag")} side={THREE.DoubleSide} roughness={0.9} /></mesh></group>
    {[-3, 3].map((x) => <group key={x}><Bx g={[0.7, 2.2, 0.7]} p={[x, 1.1, 18]} m={M("#9a968c", tj("concrete", 1, 1), 0.9)} /></group>)}
    <Bx g={[10, 0.12, 0.4]} p={[0, 0.06, 18]} m={M("#8a867c", null, 0.9)} cast={false} />
  </group>;
};
const Farm: React.FC<{ p: V3; s: Seas }> = ({ p, s }) => <group position={p}>
  <Bx g={[8, 3.4, 5]} p={[0, 1.7, 0]} m={M("#c8c0b0", tj("wallW", 3, 1), 0.9)} />
  <mesh position={[0, 4.4, 0]} rotation={[0, 0, 0]} castShadow><boxGeometry args={[8.6, 0.12, 5.6]} /><meshStandardMaterial color="#9a3a30" roughness={0.6} /></mesh>
  {[-1, 1].map((sd) => <mesh key={sd} position={[0, 3.9, sd * 1.35]} rotation={[sd * 0.5, 0, 0]} castShadow><boxGeometry args={[8.6, 0.12, 3.3]} /><meshStandardMaterial color="#9a3a30" roughness={0.6} /></mesh>)}
  <Cy r={1.5} h={9} p={[6.3, 4.5, -1]} m={M("#c4c8cc", null, 0.5)} /><mesh position={[6.3, 9.4, -1]} castShadow><sphereGeometry args={[1.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#4a74b8" roughness={0.5} /></mesh>
  {s.win > 0.02 ? <mesh position={[0, 4.55, 0]} scale={[1, s.win, 1]}><boxGeometry args={[8.7, 0.14, 5.7]} /><meshStandardMaterial color="#f4f8ff" roughness={0.95} /></mesh> : null}
</group>;
const Hay: React.FC<{ p: V3 }> = ({ p }) => <mesh position={[p[0], 0.7, p[2]]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.7, 0.7, 1.2, 14]} /><meshStandardMaterial color="#f2f2ea" roughness={0.6} /></mesh>;
// sakura / maple: real branching trunk + hundreds of small blossoms (instanced); bare + snow in winter
const limb = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number) => { const len = a.distanceTo(b); const g = new THREE.CylinderGeometry(r1, r0, len, 6, 1); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1))); return g.toNonIndexed(); };
const treeShape = (seed: number) => memo(`tshape${seed}`, () => {
  const r = rnd(seed * 17 + 3); const gs: THREE.BufferGeometry[] = []; const tips: THREE.Vector3[] = [];
  const grow = (p: THREE.Vector3, dir: THREE.Vector3, len: number, rad: number, depth: number) => {
    const e = p.clone().add(dir.clone().multiplyScalar(len)); gs.push(limb(p, e, rad, rad * 0.62));
    if (depth === 0) { tips.push(e); return; }
    const n = depth > 2 ? 3 : 2;
    for (let k = 0; k < n; k++) { const d = dir.clone().add(new THREE.Vector3((r() - 0.5) * 1.1, (r() - 0.3) * 0.5 + 0.12, (r() - 0.5) * 1.1)).normalize(); grow(e, d, len * (0.7 + r() * 0.12), rad * 0.62, depth - 1); }
    if (depth <= 2) tips.push(e.clone().add(new THREE.Vector3((r() - 0.5) * 0.3, 0.1, (r() - 0.5) * 0.3)));
  };
  const trunkTop = new THREE.Vector3((r() - 0.5) * 0.3, 2.4, (r() - 0.5) * 0.3); gs.push(limb(new THREE.Vector3(0, -0.1, 0), trunkTop, 0.36, 0.24));
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + r(); grow(trunkTop, new THREE.Vector3(Math.cos(a) * 0.75, 0.7 + r() * 0.3, Math.sin(a) * 0.75).normalize(), 1.5 + r() * 0.5, 0.17, 3); }
  const bark = mergeGeometries(gs)!; const fl: { p: THREE.Vector3; s: number; v: number }[] = [];
  tips.forEach((t) => { for (let k = 0; k < 30; k++) fl.push({ p: new THREE.Vector3(t.x + (r() - 0.5) * 1.5, t.y + (r() - 0.35) * 1.2, t.z + (r() - 0.5) * 1.5), s: 0.08 + r() * 0.12, v: 0.75 + r() * 0.5 }); });
  return { bark, fl };
});
const Sakura: React.FC<{ p: V3; s: Seas; sc?: number; k?: number }> = ({ p, s, sc = 1, k = 0 }) => {
  const sh = treeShape(k % 6); const ref = React.useRef<THREE.InstancedMesh>(null);
  const fm = memo(`fm${k}`, () => addSway(new THREE.MeshStandardMaterial({ color: "#f8b8cc", roughness: 0.8 }), 0.045, true));
  const col = mixC(mixC("#d8501e", "#d8dce4", s.win), "#f8b4c8", s.spr); fm.color.set(col); fm.emissive.set(mixC("#000000", "#8a3a52", s.spr)); fm.emissiveIntensity = 0.16;
  React.useLayoutEffect(() => { const m = ref.current; if (!m) return; const o = new THREE.Object3D(); const c = new THREE.Color(); sh.fl.forEach((f, i) => { o.position.copy(f.p); o.scale.setScalar(f.s); o.rotation.set(i, i * 2, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setScalar(f.v)); }); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); }, [sh]);
  const bm = memo("barkSak", () => addSway(new THREE.MeshStandardMaterial({ map: tj("bark"), color: "#6a4e3e", roughness: 1 }), 0.02));
  const leafy = s.win < 0.7;
  return <group position={p} scale={sc} rotation={[0, k * 1.7, 0]}>
    <mesh geometry={sh.bark} material={bm} castShadow receiveShadow />
    <instancedMesh ref={ref} args={[memo("flG", () => new THREE.IcosahedronGeometry(1, 1)), fm, sh.fl.length]} visible={leafy} castShadow frustumCulled={false} />
    {s.win > 0.2 ? <mesh position={[0, 2.5, 0]} scale={[1, 0.12 * s.win, 1]}><sphereGeometry args={[2.6, 10, 6]} /><meshStandardMaterial color="#f4f8ff" roughness={1} transparent opacity={0.8} /></mesh> : null}
  </group>;
};

// ---------------------------------------------------------------- her bedroom (fly-in through the window)
export const BED = { x: -40, z: 19.2 };
const Bedroom: React.FC<{ t: number; s: Seas }> = ({ t, s }) => {
  const tat = M("#ffffff", tj("tatami", 3, 3), 0.95); const wd = M("#ffffff", tj("wood", 2, 1), 0.8); const cl = M("#f6f1e0", null, 0.9);
  return <group position={[-40, 0, 19]}>
    <Bx g={[7.4, 0.5, 6.4]} p={[0, 0.25, 0]} m={M("#6a5a46", tj("concrete", 2, 2), 0.9)} />
    <Bx g={[7, 0.1, 6]} p={[0, 0.55, 0]} m={tat} />
    {/* walls: back (shoji), two sides, front with the window cut out */}
    <Bx g={[7, 3, 0.2]} p={[0, 2.05, 3]} m={cl} /><mesh position={[0, 2.0, 2.88]} rotation={[0, Math.PI, 0]}><planeGeometry args={[4.4, 2.2]} /><meshStandardMaterial map={tj("shoji")} emissive="#ffe8c0" emissiveMap={tj("shoji")} emissiveIntensity={0.55} /></mesh>
    <Bx g={[0.2, 3, 6]} p={[-3.5, 2.05, 0]} m={cl} /><Bx g={[0.2, 3, 6]} p={[3.5, 2.05, 0]} m={cl} />
    <Bx g={[2.1, 3, 0.2]} p={[-2.45, 2.05, -3]} m={cl} /><Bx g={[2.1, 3, 0.2]} p={[2.45, 2.05, -3]} m={cl} /><Bx g={[3.0, 0.85, 0.2]} p={[0, 0.98, -3]} m={cl} /><Bx g={[3.0, 0.8, 0.2]} p={[0, 3.2, -3]} m={cl} /><Bx g={[3.2, 0.08, 0.3]} p={[0, 1.42, -3.1]} m={wd} /><Bx g={[0.1, 1.9, 0.26]} p={[-1.5, 2.3, -3.08]} m={wd} /><Bx g={[0.1, 1.9, 0.26]} p={[1.5, 2.3, -3.08]} m={wd} />
    <Bx g={[7.2, 0.14, 6.2]} p={[0, 3.62, 0]} m={wd} cast={false} />
    {/* curtains blowing a little */}
    {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 1.2 + Math.sin(t * 1.4 + sd) * 0.06, 2.3, -2.84]}><planeGeometry args={[0.7, 1.9]} /><meshStandardMaterial color="#f2d8d0" side={THREE.DoubleSide} roughness={1} /></mesh>)}
    {/* futon + pillow + blanket (so the girl is half under it) */}
    <mesh geometry={rbox(1.6, 0.18, 2.3, 0.07)} position={[0.0, 0.7, 0.2]} receiveShadow castShadow><meshStandardMaterial color="#f4f0ea" roughness={1} /></mesh>
    <mesh geometry={rbox(0.7, 0.16, 0.45, 0.07)} position={[0.0, 0.84, 1.1]}><meshStandardMaterial color="#e8f0f8" roughness={1} /></mesh>
    <mesh geometry={rbox(1.5, 0.34, 1.2, 0.16)} position={[0.0, 1.0, -0.42]} rotation={[0.05, 0, 0]} castShadow><meshStandardMaterial color="#5a86b8" roughness={0.95} /></mesh>
    <mesh geometry={rbox(1.5, 0.1, 0.3, 0.05)} position={[0, 1.1, -0.95]}><meshStandardMaterial color="#f8f4ec" roughness={1} /></mesh><mesh geometry={rbox(0.5, 0.3, 0.3, 0.12)} position={[-0.55, 0.9, 0.95]}><meshStandardMaterial color="#e8a0b0" roughness={1} /></mesh>
    {/* bedside table with the alarm clock */}
    <Bx g={[0.8, 0.5, 0.7]} p={[1.5, 0.85, 0.5]} m={wd} /><group position={[1.5, 1.28, 0.38]} rotation={[0, 0, 0]}><Bx g={[0.46, 0.3, 0.22]} p={[0, 0, 0]} m={M("#e8d8c0", null, 0.5)} /><mesh position={[0, 0, -0.115]} rotation={[0, Math.PI, 0]}><planeGeometry args={[0.38, 0.19]} /><meshBasicMaterial map={tj("clockd")} /></mesh><Glow p={[0, 0, -0.2]} s={0.9} c="#ff5030" o={0.5} /></group>
    {/* desk with lamp, bookshelf, hanging uniform, paper lantern */}
    <Bx g={[1.8, 0.08, 0.8]} p={[-2.4, 1.3, 2.4]} m={wd} /><Bx g={[0.08, 0.75, 0.7]} p={[-3.2, 0.9, 2.4]} m={wd} /><Bx g={[0.08, 0.75, 0.7]} p={[-1.6, 0.9, 2.4]} m={wd} />
    <Cy r={0.03} h={0.5} p={[-3.0, 1.6, 2.5]} m={M("#4a4a52", null, 0.6)} s={5} /><Sp r={0.13} p={[-2.9, 1.9, 2.5]} m={M("#fff0c0", null, 0.4, "#ffe0a0", 1.5)} />
    <Bx g={[0.4, 2.2, 1.8]} p={[3.2, 1.65, 1.0]} m={wd} />{[0, 1, 2].map((r) => <mesh key={r} position={[2.98, 1.0 + r * 0.7, 1.0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[1.6, 0.6]} /><meshStandardMaterial map={tj("spines")} /></mesh>)}
    <mesh geometry={rbox(0.7, 0.9, 0.2, 0.08)} position={[2.6, 2.3, 2.85]}><meshStandardMaterial color="#1c2a52" roughness={0.9} /></mesh><Bx g={[0.8, 0.04, 0.04]} p={[2.6, 2.78, 2.85]} m={M("#8a6a4a", null, 0.8)} />
    <Cy r={0.012} h={0.7} p={[-0.2, 3.3, 0.4]} m={M("#3a2a20", null, 0.6)} s={4} cast={false} /><Cy r={0.3} rb={0.24} h={0.5} p={[-0.2, 2.82, 0.4]} m={M("#fff4d8", null, 0.7, "#ffe4a8", 0.9)} s={14} cast={false} /><Cy r={0.32} h={0.04} p={[-0.2, 3.09, 0.4]} m={M("#6a4a30", null, 0.7)} s={14} cast={false} /><pointLight position={[0, 2.6, 0.4]} color="#ffe2b8" intensity={22} distance={9} decay={1.4} />
    {/* outer shell of the house: gabled roof so it reads as a home from the street */}
    {[-1, 1].map((sd) => <mesh key={sd} material={M("#2f5a8a", tj("roofM", 5, 3), 0.55)} position={[0, 4.55, sd * 1.75]} rotation={[sd * 0.5, 0, 0]} castShadow><boxGeometry args={[8.2, 0.14, 4.0]} /></mesh>)}
    {s.win > 0.02 ? [-1, 1].map((sd) => <mesh key={`sn${sd}`} position={[0, 4.74 * 1, sd * 1.75]} rotation={[sd * 0.5, 0, 0]} scale={[1, s.win, 1]}><boxGeometry args={[8.2, 0.2, 4.0]} /><meshStandardMaterial color="#f4f8ff" roughness={0.95} /></mesh>) : null}
    <mesh geometry={gableGeo(6.4, 2.0)} material={cl} position={[3.56, 3.7, 0]} rotation={[0, Math.PI / 2, 0]} /><mesh geometry={gableGeo(6.4, 2.0)} material={cl} position={[-3.56, 3.7, 0]} rotation={[0, Math.PI / 2, 0]} />
  </group>;
};

// ---------------------------------------------------------------- weather particles around the camera
const NP = 520;
const Weather: React.FC<{ t: number; cam: V3; s: Seas }> = ({ t, cam, s }) => {
  const ref = React.useRef<THREE.BufferGeometry>(null);
  const seeds = useMemo(() => { const r = rnd(12); return Array.from({ length: NP }, () => [r(), r(), r(), r()]); }, []);
  const arr = useMemo(() => new Float32Array(NP * 3), []);
  React.useLayoutEffect(() => {
    const kind = s.win > 0.5 ? 1 : s.spr > 0.5 ? 2 : 0; const sp = kind === 1 ? 1.6 : kind === 2 ? 0.9 : 1.1; const H = 16;
    for (let i = 0; i < NP; i++) { const q = seeds[i]; const y = (((q[1] * H - t * sp * (0.6 + q[3] * 0.7)) % H) + H) % H; const drift = kind === 1 ? Math.sin(t * 0.7 + q[3] * 9) * 0.5 : Math.sin(t * 1.3 + q[3] * 9) * 1.4 + t * (kind === 2 ? 0.8 : 0.5) * (q[3] + 0.3);
      arr[i * 3] = cam[0] + (((q[0] * 44 + drift) % 44) - 22); arr[i * 3 + 1] = Math.max(0.05, cam[1] - 4 + y); arr[i * 3 + 2] = cam[2] + (q[2] * 44 - 22); }
    ref.current!.attributes.position.needsUpdate = true;
  });
  const kind = s.win > 0.5 ? 1 : s.spr > 0.5 ? 2 : 0; const col = ["#e8782a", "#ffffff", "#ffc8d8"][kind]; const size = [0.34, 0.2, 0.2][kind];
  return <points frustumCulled={false}><bufferGeometry ref={ref}><bufferAttribute attach="attributes-position" args={[arr, 3]} /></bufferGeometry><pointsMaterial map={tj("flake")} color={col} size={size} sizeAttenuation transparent opacity={0.9} depthWrite={false} alphaTest={0.02} /></points>;
};
const Shafts: React.FC<{ s: Seas }> = ({ s }) => <group>{[[-20, 0.5], [-8, 0.1], [6, -0.2], [20, 0.4], [34, 0.2]].map(([x, o], i) => <mesh key={i} position={[x, 8, -9 + o * 6]} rotation={[0.1, 0.2, -0.45 + o * 0.2]}><planeGeometry args={[3.2 + (i % 2), 26]} /><meshBasicMaterial map={tj("glow")} color={mixC("#ffe0a0", "#d8e4f4", s.win)} transparent opacity={0.1 * (1 - s.win * 0.7)} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} side={THREE.DoubleSide} /></mesh>)}</group>;
const GuidePoles: React.FC = () => <group>{Array.from({ length: 24 }, (_, i) => <group key={i} position={[-64 + i * 6, 0, 11]}><Cy r={0.04} h={1.6} p={[0, 0.8, 0]} m={M("#ffffff", tj("bridge", 1, 3), 0.7)} s={5} cast={false} /></group>)}</group>;
const Road: React.FC<{ s: Seas }> = ({ s }) => <group>
  <mesh position={[0, 0.03, 13.3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[320, 5.2]} /><meshStandardMaterial map={tj("road", 100, 2)} roughness={0.95} /></mesh>
  <mesh position={[CROSS_X, 0.04, 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[3.4, 24]} /><meshStandardMaterial map={tj("road", 2, 8)} roughness={0.95} /></mesh>
  <mesh position={[10.2, 0.04, 8]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[3, 11]} /><meshStandardMaterial map={tj("gravel", 2, 5)} roughness={1} /></mesh>
  {s.win > 0.02 ? <mesh position={[0, 0.055, 13.3]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 1, 1]}><planeGeometry args={[320, 5.0]} /><meshStandardMaterial color="#e8eef6" transparent opacity={s.win * 0.8} roughness={0.95} polygonOffset polygonOffsetFactor={-3} /></mesh> : null}
</group>;


// ---------------------------------------------------------------- swaying grass (instanced blades with a wind shader)
const bladeG = () => memo("bladeG", () => { const g = new THREE.BufferGeometry(); const v = [-0.04, 0, 0, 0.04, 0, 0, -0.03, 0.3, 0, 0.03, 0.3, 0, 0, 0.62, 0]; g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]); g.computeVertexNormals(); return g; });
const grassMat = () => memo("grassMat", () => { const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9, side: THREE.DoubleSide }); m.onBeforeCompile = (sh) => { sh.uniforms.uT = { value: 0 }; (m.userData as any).sh = sh; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", `#include <begin_vertex>
  vec4 wpg = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float hh = position.y;
  transformed.x += sin(uT * 2.2 + wpg.x * 0.55 + wpg.z * 0.35) * 0.16 * hh * hh + sin(uT * 5.1 + wpg.x * 1.7) * 0.03 * hh;
  transformed.z += cos(uT * 1.7 + wpg.z * 0.5) * 0.08 * hh * hh;`); }; return m; });
const GrassField: React.FC<{ t: number; s: Seas }> = ({ t, s }) => {
  const N = 9000; const ref = React.useRef<THREE.InstancedMesh>(null); const m = grassMat();
  const sh = (m.userData as any).sh; if (sh) sh.uniforms.uT.value = t;
  React.useLayoutEffect(() => { const q = ref.current!; const r = rnd(33); const o = new THREE.Object3D(); const c = new THREE.Color(); let n = 0, g = 0;
    while (n < N && g++ < N * 6) { const x = mix(-62, 78, r()), z = mix(-13, 30, r()); if (Math.abs(z) < 2.5 || (z > 1.8 && z < 6.6 && x > -8 && x < 9) || (z > 10.4 && z < 16.2) || (Math.abs(x - CROSS_X) < 2.2 && z < 12) || (x > 8.5 && x < 12 && z < 12) || (x > -18 && x < -6 && z > 17 && z < 23) || (x > -44 && x < -36 && z > 15 && z < 23) || (z > -24 && z < -14)) continue;
      o.position.set(x, terrain(x, z) - 0.02, z); o.rotation.set(0, r() * 6.28, (r() - 0.5) * 0.3); o.scale.set(1, 0.6 + r() * 1.1, 1); o.updateMatrix(); q.setMatrixAt(n, o.matrix); q.setColorAt(n, c.setHSL(0.17 + r() * 0.07, 0.45, 0.45 + r() * 0.2)); n++; }
    q.count = n; q.instanceMatrix.needsUpdate = true; if (q.instanceColor) q.instanceColor.needsUpdate = true; q.computeBoundingSphere(); }, []);
  m.color.set(mixC(mixC("#f0d070", "#ffffff", s.win), "#8ed860", s.spr));
  return <instancedMesh ref={ref} args={[bladeG(), m, N]} visible={s.win < 0.75} frustumCulled={false} receiveShadow />;
};

// ---------------------------------------------------------------- cast: positions over time + faces

type Stage = { sp?: number; sit?: number; t0: number; t1?: number; a: V3; b?: V3; pose?: string; rel?: TrainId; hide?: boolean };
const stageAt = (list: Stage[], t: number, tr: (id: TrainId) => number): { p: V3; mv: boolean; pose: string; hide: boolean; sit: number; sp: number } => {
  let cur = list[0]; for (const s of list) if (t >= s.t0) cur = s;
  const rel = cur.rel ? tr(cur.rel) : 0; const off = (v: V3): V3 => [v[0] + rel, v[1], v[2]];
  if (cur.b && cur.t1 !== undefined && t < cur.t1) { const u = sm(clamp((t - cur.t0) / (cur.t1 - cur.t0))); return { p: [mix(cur.a[0], cur.b[0], u) + rel, mix(cur.a[1], cur.b[1], u), mix(cur.a[2], cur.b[2], u)], mv: true, pose: "walk", hide: !!cur.hide, sit: 0, sp: 0 }; }
  return { p: off(cur.b ?? cur.a), mv: false, pose: cur.pose ?? "idle", hide: !!cur.hide, sit: cur.sit ?? 0, sp: cur.sp ?? 0 };
};
const A_ = ss(4) + 1.3, B_ = T_SPR + 0.3;
const CONDA: Stage[] = [{ t0: 0, a: [0, 0, 0], hide: true }, { t0: A_ - 2.4, t1: A_ - 0.9, a: [17, 0.5, 2.7], b: [7.7, 0.5, 2.7] }, { t0: A_ + 3.4, t1: A_ + 5.0, a: [7.7, 0.5, 2.7], b: [17, 0.5, 2.7] }, { t0: A_ + 5.1, a: [0, 0, 0], hide: true }];
const CONDB: Stage[] = [{ t0: 0, a: [0, 0, 0], hide: true }, { t0: B_ - 2.2, t1: B_ - 0.7, a: [17, 0.5, 2.7], b: [7.7, 0.5, 2.7] }, { t0: B_ + 3.0, t1: B_ + 4.6, a: [7.7, 0.5, 2.7], b: [17, 0.5, 2.7] }, { t0: B_ + 4.7, a: [0, 0, 0], hide: true }];
const MASTER: Stage[] = [{ t0: 0, a: [0, 0, 0], hide: true }, { t0: T_WIN - 2.0, t1: T_WIN + 0.2, a: [-8, 0.5, 2.5], b: [0.2, 0.5, 3.9] }, { t0: T_WIN + 0.2, a: [0.2, 0.5, 3.9], pose: "point" }, { t0: se(5), a: [0, 0, 0], hide: true }, { t0: ss(7) - 3.4, t1: ss(7) - 0.9, a: [-10, 0.5, 2.5], b: [-0.9, 0.5, 2.5] }, { t0: ss(7) - 0.9, t1: ss(7) - 0.4, a: [-0.9, 0.5, 2.5], b: [-0.6, 0.5, 3.5] }, { t0: ss(7) - 0.5, a: [-0.6, 0.5, 3.5], pose: "point" }, { t0: ss(7) + 3.6, a: [0, 0, 0], hide: true }];
const MIO: Stage[] = [{ t0: 0, a: [0, 0, 0], hide: true }, { t0: ss(8) - 3.2, t1: ss(8) - 0.9, a: [12, 0.5, 3.4], b: [2.9, 0.5, 5.45] }, { t0: ss(8) - 0.9, a: [2.9, 0.5, 5.45], pose: "hold", sit: 0.23, sp: 0.7 }, { t0: ss(8) + 3.4, a: [0, 0, 0], hide: true }];
const HARU: Stage[] = [
  { t0: 0, a: [-1.2, 0.5, 3.1] },
  { t0: 15.4, t1: 16.9, a: [-1.2, 0.5, 3.1], b: [5.4, 0.5, 3.0] },
  { t0: 16.9, a: [5.4, 0.5, 3.0] },
  { t0: A_ + 0.5, t1: A_ + 0.95, a: [5.4, 0.5, 3.0], b: [5.6, 0.5, 2.1] },
  { t0: A_ + 0.95, t1: A_ + 1.35, a: [5.6, 0.5, 2.1], b: [5.2, 1.1, 0.9] },
  { t0: A_ + 1.35, a: [BED.x - 1.9, 0.6, BED.z + 0.1], pose: "sleep" },
  { t0: ss(4) + 4.15, a: [BED.x - 1.9, 0.6, BED.z + 0.1], pose: "cheer" },
  { t0: T_WIN + 0.15, a: [1.3, 0.5, 3.9], pose: "idle" },
  { t0: ss(5) + 2.6, t1: ss(5) + 3.9, a: [1.3, 0.5, 3.9], b: [5.3, 0.5, 3.0] },
  { t0: ss(5) + 3.9, a: [5.3, 0.5, 3.0] },
  { t0: B_ + 0.9, t1: B_ + 1.3, a: [5.3, 0.5, 3.0], b: [5.6, 0.5, 2.1] },
  { t0: B_ + 1.3, t1: B_ + 1.7, a: [5.6, 0.5, 2.1], b: [5.2, 1.1, 0.9] },
  { t0: B_ + 1.7, t1: B_ + 2.5, a: [5.2, 1.1, 0.9], b: [3.8, 1.1, 1.0] },
  { t0: ss(6) + 2.6, a: [39, 0, 26.5], pose: "idle" },
  { t0: ss(6) + 4.4, t1: ss(6) + 5.6, a: [39, 0, 26.5], b: [42.5, 0, 24.6] },
  { t0: se(6) - 0.0, a: [-500, 0, 0], hide: true },
  { t0: SENT[9].start - 0.2, a: [-3.0, 1.1, 0.88], rel: "C", pose: "sleep", sit: 0.21, sp: 0.73 },
];
const harFaces = (): FaceKey[] => [{ t: 0, e: "neutral" }, { t: ss(0) + 1.0, e: "deadpan" }, { t: ss(2) + 0.2, e: "hopeful" }, { t: 15.5, e: "neutral" }, { t: A_ - 0.6, e: "sleepy" }, { t: A_ + 0.9, e: "smile" }, { t: A_ + 1.6, e: "sleepy" }, { t: ss(4) + 4.3, e: "shock" }, { t: T_WIN + 0.3, e: "worried" }, { t: ss(5) + 2.0, e: "sad" }, { t: ss(5) + 3.4, e: "sad" }, { t: T_SPR + 0.2, e: "determined" }, { t: B_ + 0.8, e: "smile" }, { t: B_ + 1.8, e: "happy" }, { t: ss(6) + 2.4, e: "laugh" }, { t: ss(6) + 3.6, e: "smile" }, { t: ss(6) + 5.0, e: "sad" }, { t: SENT[9].start - 0.4, e: "sleepy" }, { t: SENT[9].start + 3.4, e: "smile" }];
const crowdFaces = (i: number, pool: string[]): FaceKey[] => Array.from({ length: 40 }, (_, k) => ({ t: k * (1.7 + (i % 3) * 0.3) + i * 0.41, e: pool[(k + i * 3) % pool.length] }));
const STU: [string, number, number][] = [["yui", -6.6, 1], ["kaito", -1.4, 1], ["aoi", 1.8, 1], ["riku", 3.4, 1], ["ayu", -8.0, -1], ["sora", -3.0, -1], ["nana", 0.2, -1], ["ren", 3.4, -1]];
const Students: React.FC<{ id: TrainId; x: number; t: number; cam: V3; cheer?: boolean }> = ({ id, x, t, cam, cheer }) => x < -300 ? null : <>
  {STU.map(([look, lx, sd], i) => <Char key={look} look={look} t={t} p={[x + lx, 1.1, sd * 0.88]} cam={cam} scale={0.85} sit={0.11} sitPose={0.86} pose={cheer && i % 2 ? "cheer" : i % 3 === 0 ? "cross" : "idle"} tint="#fff0e0" seed={40 + i + (id === "B" ? 9 : 0)} face={facePerf(crowdFaces(i + (id === "B" ? 3 : 0), cheer ? ["laugh", "grin", "happy"] : ["happy", "smile", "laugh", "neutral", "grin"]), t, 40 + i)} />)}
</>;

const TBoards: React.FC = () => <group>{[[-6.4, "timeline"], [-0.9, "timeline2"], [3.7, "timeline3"]].map(([x, n]) => <group key={n as string} position={[x as number, 0.5, 2.9]}><Cy r={0.04} h={2.0} p={[-0.95, 1.0, 0]} m={M("#4a4a52", null, 0.6)} s={5} /><Cy r={0.04} h={2.0} p={[0.95, 1.0, 0]} m={M("#4a4a52", null, 0.6)} s={5} /><mesh position={[0, 1.7, 0]} castShadow><boxGeometry args={[2.1, 1.06, 0.08]} /><meshStandardMaterial map={tj(n as string)} emissive="#fff" emissiveMap={tj(n as string)} emissiveIntensity={0.35} /></mesh></group>)}</group>;
export const StationWorld: React.FC<{ t: number; cam: V3 }> = ({ t, cam }) => {
  const s = season(t); const tr = (id: TrainId) => trainX(id, t); feedSway(t);
  const xA = tr("A"), xB = tr("B"), xC = tr("C");
  const warm = Math.max(sm(clamp((t - 31.9) / 0.5)) * (1 - sm(clamp((t - 33.8) / 0.5))), sm(clamp((t - (SENT[9].end - 1.0)) / 1.0)));
  const hr = stageAt(HARU, t, tr);
  const fogC = mixC(blendS(SC.fog, s), "#f2b48a", warm * 0.7);
  const doorsA = trainOpen("A", t), doorsB = trainOpen("B", t), doorsC = trainOpen("C", t);
  const stillA = Math.abs(xA - 0.5) < 0.2, stillB = Math.abs(xB - 0.5) < 0.2;
  const sunBoost = 1 - warm * 0.25;
  return (
    <group>
      <fog attach="fog" args={[fogC, 50 + (s.win > 0.5 ? -10 : 0), 300]} /><color attach="background" args={[fogC]} />
      <Sky2 s={s} cam={cam} warm={warm} />
      <Lights s={s} t={t} />
      {warm > 0.02 ? <><directionalLight color="#ff9a5a" intensity={2.4 * warm} position={[-50, 7, 8]} /><hemisphereLight args={["#ffb48a", "#6a4a40", 0.5 * warm]} /></> : null}
      <Ground s={s} /><Mountains s={s} /><River t={t} s={s} /><RealForest s={s} /><Blossoms s={s} /><SceneryProps s={s} />
      <Track s={s} /><Platform s={s} t={t} /><Hut s={s} t={t} /><Poles /><Road s={s} /><GuidePoles />
      <Crossing act={crossingAct(t)} t={t} /><Shafts s={s} />
      {/* trains */}
      <Train x={xA} open={doorsA} t={t} moving={!stillA} /><Train x={xB} open={doorsB} t={t} moving={!stillB} /><Train x={xC} open={doorsC} t={t} moving={Math.abs(xC - 0.5) > 0.3} />
      <Students id="A" x={xA} t={t} cam={cam} /><Students id="B" x={xB} t={t} cam={cam} cheer />
      {/* village */}
      <Shop s={s} /><Bedroom t={t} s={s} /><School s={s} t={t} />
      {[[-66, 24, "#efe6d0", "#8a3a32"], [-54, 33, "#cfe0e8", "#2f5a8a"], [-26, 29, "#f0d8d0", "#3a6a4a"], [-2, 27, "#e8e0c8", "#7a2a2a"], [8, 35, "#d8e4d0", "#2f5a8a"], [14, 22, "#f2e8d8", "#4a4a52"], [-76, 38, "#e8d8c0", "#8a3a32"], [-16, 41, "#dfe8ee", "#6a2a2a"], [22, 45, "#efe6d0", "#2f5a8a"], [-45, 44, "#f0e4d4", "#3a6a4a"]].map(([x, z, w, r], i) => <House key={i} p={[x as number, 0, z as number]} wall={w as string} roofC={r as string} s={s} ry={Math.sin(i * 2.1) * 0.12} w={6 + (i % 3)} d={5.4 + (i % 2)} />)}
      <Farm p={[-80, 0, 55]} s={s} /><Farm p={[78, 0, 50]} s={s} />
      {[[-40, 52], [-34, 55], [-30, 49], [32, 55], [40, 58], [-8, 50], [50, 52]].map(([x, z], i) => <Hay key={i} p={[x, 0, z]} />)}
      {/* kei truck + signs */}
      <group position={[-4.5, 0, 11.6]}><Bx g={[3.6, 0.9, 1.5]} p={[0, 0.8, 0]} m={M("#f2f2f0", null, 0.4)} /><Bx g={[1.3, 1.1, 1.45]} p={[0.9, 1.7, 0]} m={M("#f2f2f0", null, 0.4)} /><Bx g={[1.0, 0.5, 0.05]} p={[1.0, 1.9, 0.74]} m={M("#9ac0d8", null, 0.1)} /><Bx g={[2.0, 0.5, 1.4]} p={[-0.9, 1.4, 0]} m={M("#c8c8c4", null, 0.6)} />{[[-1.1, 0.7], [1.1, 0.7], [-1.1, -0.7], [1.1, -0.7]].map(([x, z], i) => <mesh key={i} position={[x, 0.3, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.3, 0.3, 0.2, 10]} /><meshStandardMaterial color="#222" roughness={0.8} /></mesh>)}</group>
      <group position={[-58, 0, 11.3]}><Cy r={0.05} h={2.4} p={[0, 1.2, 0]} m={M("#6a6a72", null, 0.5)} s={5} /><mesh position={[0, 2.3, 0]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.9, 0.9, 0.04]} /><meshStandardMaterial color="#f2c820" roughness={0.5} /></mesh></group>
      {t > ss(8) + 0.4 && t < ss(8) + 7.2 ? <TBoards /> : null}
      <GrassField t={t} s={s} />
      <Weather t={t} cam={cam} s={s} />
      {/* cast */}
      {!hr.hide ? <Char look="haru" t={t} p={hr.p} cam={cam} scale={1.0} tint="#fff0e0" seed={7} pose={hr.pose as any} sit={hr.sit} sitPose={hr.sp || undefined} gait={0.95} amp={0.95} face={facePerf(harFaces(), t, 7)} /> : null}
      {(() => { const w = stageAt(CONDA, t, tr); return !w.hide ? <Char look="conductor" t={t} p={w.p} cam={cam} scale={1.0} tint="#fff0e0" seed={21} pose={w.mv ? "walk" : "idle"} face={facePerf([{ t: 0, e: "neutral" }, { t: A_ + 1.0, e: "smile" }], t, 21)} /> : null; })()}
      {(() => { const w = stageAt(CONDB, t, tr); return !w.hide ? <Char look="conductor" t={t} p={w.p} cam={cam} scale={1.0} tint="#fff0e0" seed={22} pose={w.mv ? "walk" : "idle"} face={facePerf([{ t: 0, e: "smile" }], t, 22)} /> : null; })()}
      {(() => { const w = stageAt(MASTER, t, tr); return !w.hide ? <Char look="master" t={t} p={w.p} cam={cam} scale={1.0} tint="#fff0e0" seed={9} pose={w.mv ? "walk" : w.pose as any} face={facePerf([{ t: 0, e: "sad" }, { t: ss(5) + 2.2, e: "worried" }, { t: ss(7) - 0.5, e: "think" }, { t: ss(7) + 1.4, e: "deadpan" }], t, 9)} /> : null; })()}
      {t > ss(7) - 0.05 && t < ss(7) + 3.6 ? <>
        <group position={[-2.2, 0.5, 3.0]}><Cy r={0.04} h={2.2} p={[-1.0, 1.1, 0]} m={M("#4a4a52", null, 0.6)} s={5} /><Cy r={0.04} h={2.2} p={[1.0, 1.1, 0]} m={M("#4a4a52", null, 0.6)} s={5} /><mesh position={[0, 1.9, 0]} castShadow><boxGeometry args={[2.3, 1.15, 0.08]} /><meshStandardMaterial map={tj("counter")} emissive="#fff" emissiveMap={tj("counter")} emissiveIntensity={0.3} /></mesh></group></> : null}
      {<><Char look="obaa" t={t} p={[-12.0, 0.45, 21.5]} cam={cam} scale={0.95} tint="#fff0e0" seed={12} face={facePerf([{ t: 0, e: "smile" }, { t: ss(7) + 5.8, e: "think" }], t, 12)} /><Char look="kid" t={t} p={[-10.6, 0.12, 19.0]} cam={cam} scale={0.8} tint="#fff0e0" seed={13} face={facePerf([{ t: 0, e: "grin" }], t, 13)} /></>}
      {(() => { const w = stageAt(MIO, t, tr); return !w.hide ? <Char look="mio" t={t} p={w.p} cam={cam} scale={0.96} sit={w.sit} sitPose={w.sp || undefined} pose={w.mv ? "walk" : w.pose as any} tint="#fff0e0" seed={14} face={facePerf([{ t: 0, e: "shock" }, { t: ss(8) + 1.4, e: "happy" }], t, 14)} handR={<group position={[0.0, 0.07, 0.05]}><mesh geometry={rbox(0.13, 0.26, 0.022, 0.018)}><meshStandardMaterial color="#12161c" roughness={0.35} /></mesh><mesh position={[0, 0, 0.013]}><planeGeometry args={[0.112, 0.235]} /><meshStandardMaterial map={tj("phone")} emissive="#fff" emissiveMap={tj("phone")} emissiveIntensity={0.8} /></mesh><mesh position={[0, 0.105, 0.014]}><circleGeometry args={[0.006, 10]} /><meshBasicMaterial color="#30384a" /></mesh></group>} /> : null; })()}
      {/* school crowd at graduation */}
      {t > ss(6) + 2.4 && t < se(6) ? ["yui", "kaito", "aoi", "riku", "ayu", "sora", "nana", "ren", "mio", "tomo", "yui", "riku", "ayu", "sora"].map((look, i) => <Char key={i} look={look} t={t} p={[33 + (i % 7) * 2.4 + (i > 6 ? 1.2 : 0), 0, 23.5 + Math.floor(i / 7) * 2.2 + Math.sin(i * 3) * 0.4]} cam={cam} scale={0.97} tint="#fff0e0" seed={60 + i} pose={i % 3 === 0 ? "cheer" : "idle"} face={facePerf(crowdFaces(i, ["happy", "laugh", "grin", "smile"]), t, 60 + i)} />) : null}
      {t > ss(6) + 2.4 && t < se(6) ? <Char look="noufu" t={t} p={[28, 0, 24]} cam={cam} scale={1} tint="#fff0e0" seed={70} face={facePerf([{ t: 0, e: "smile" }], t, 70)} /> : null}
      {/* extra life: a farmer in the field, a woman waiting with a bike near the shop */}
      <Char look="noufu" t={t} p={[34 + Math.sin(t * 0.2) * 0.6, 0, 47]} cam={cam} scale={1} tint="#fff0e0" seed={71} pose="idle" face={facePerf([{ t: 0, e: "neutral" }], t, 71)} />
    </group>
  );
};
