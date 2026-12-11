import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, Glow, M, type V3 } from "../eiffel/kit";
import { Env } from "../jar/pot";
import { Ph } from "../showcase/ph";
import { Tree } from "../tama/world";
import { rnd } from "../eiffel/tex";
import { surf } from "../mincemeat/tx6";
import { SkyDome } from "../mincemeat/world";
import { Land, Smoke } from "../wojtek/world";
import { sx8 } from "./tx8";

const PI = Math.PI;
export const STUB_TEX = ["stony_dirt_path", "weathered_planks", "wood_peeling_paint_weathered", "green_metal_rust", "floor_tiles_06", "wood_floor_worn", "planks_brown_10", "stone_wall", "gravel_embedded_concrete", "rusty_metal_02", "forrest_ground_01", "concrete_floor_worn_001", "brown_planks_03", "painted_plaster_wall", ...["dry_ground_rocks", "rocky_terrain", "grass_ground", "coast_sand_05"]];
export const STUB_PH = ["Camera_01", "CashRegister_01", "WoodenTable_01", "wooden_display_shelves_01", "steel_frame_shelves_01", "barrel_stove", "hanging_industrial_lamp", "postcard_set_01", "Barrel_01", "barrel_03", "wooden_crate_01", "wooden_crate_02", "cardboard_box_01", "metal_trash_can", "street_lamp_01", "street_lamp_02", "painted_wooden_bench", "outdoor_table_chair_set_01", "wooden_picnic_table", "fire_hydrant", "covered_car", "fern_02", "boulder_01", "rock_07", "rock_09", "rock_moss_set_01", "rock_moss_set_02", "binoculars", "vintage_binocular", "compost_bags", "brass_pan_01", "medical_box", "drawer_cabinet", "metal_stool_01", "wooden_bucket_01", "metal_toolbox", "vintage_oil_lamp", "Lantern_01", "wooden_stool_01", "planter_box_02", "tree_stump_01", "tree_stump_02", "dead_tree_trunk", "WoodenChair_01", "wooden_ladder", "hand_truck", "WetFloorSign_01", "CoffeeCart_01", "painted_wooden_cabinet", "vintage_cabinet_01", "tea_set_01", "wooden_bowl_01", "jug_01", "Lantern_01", "utility_box_01", "metal_stool_02", "industrial_wall_lamp"];
const mat = (c: string, rough = 0.7, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => M(c, null, rough, undefined, 1, extra);

export const Rocks: React.FC<{ n: number; x0: number; x1: number; z0: number; z1: number; seed: number; h?: [number, number] }> = ({ n, x0, x1, z0, z1, seed, h = [0.4, 1.6] }) => { const r = rnd(seed); const ids = ["boulder_01", "rock_07", "rock_09", "rock_moss_set_01", "rock_moss_set_02"]; return <>{Array.from({ length: n }, (_, i) => <Ph key={i} id={ids[i % ids.length]} h={h[0] + r() * (h[1] - h[0])} p={[x0 + r() * (x1 - x0), -0.05, z0 + r() * (z1 - z0)]} r={r() * 6} />)}</>; };
export const Pines: React.FC<{ n: number; x0: number; x1: number; z0: number; z1: number; seed: number; h?: [number, number] }> = ({ n, x0, x1, z0, z1, seed, h = [7, 13] }) => { const r = rnd(seed); const nm = ["PineTree_1", "PineTree_2", "PineTree_3", "BirchTree_1", "PineTree_1", "PineTree_2"]; const tn = ["#5a8a4a", "#4a7e48", "#6a9a50", "#4e8450"]; return <>{Array.from({ length: n }, (_, i) => <Tree key={i} name={nm[i % nm.length]} h={h[0] + r() * (h[1] - h[0])} p={[x0 + r() * (x1 - x0), 0, z0 + r() * (z1 - z0)]} ry={r() * 6} tint={nm[i % nm.length].startsWith("Birch") ? "#8ab858" : tn[i % tn.length]} />)}</>; };
export const Tufts: React.FC<{ n: number; x0: number; x1: number; z0: number; z1: number; seed: number; per?: number; tints?: string[] }> = ({ n, x0, x1, z0, z1, seed, per = 10, tints = ["#7aa458", "#6a9a4c", "#8ab060", "#5e8e44"] }) => { const r = rnd(seed); return <>{Array.from({ length: n }, (_, i) => { const cx = x0 + r() * (x1 - x0), cz = z0 + r() * (z1 - z0); return <group key={i}>{Array.from({ length: per }, (_, k) => <Tree key={k} name={k % 5 === 4 ? "Flower_3_Clump" : "Grass_Large"} h={0.35 + r() * 0.4} p={[cx + (r() - 0.5) * 1.4, 0, cz + (r() - 0.5) * 1.4]} ry={r() * 6} tint={k % 5 === 4 ? ["#b8b8e0", "#d8c870", "#c8c0b8"][i % 3] : tints[(i + k) % tints.length]} />)}</group>; })}</>; };

/** wooden clapboard wall with windows */
const Win: React.FC<{ p: V3; w?: number; h?: number; lit?: boolean }> = ({ p, w = 1.3, h = 1.5, lit = true }) => (
  <group position={p}>
    <Bx g={[w + 0.24, h + 0.24, 0.12]} p={[0, 0, 0]} m={mat("#f2ead4", 0.6)} />
    <mesh position={[0, 0, 0.07]}><planeGeometry args={[w, h]} /><meshStandardMaterial map={sx8(lit ? "windowGlass" : "windowDark")} emissiveMap={sx8(lit ? "windowGlass" : "windowDark")} emissive={lit ? "#ff9a40" : "#000000"} emissiveIntensity={lit ? 0.42 : 0} roughness={0.12} metalness={0.15} /></mesh>
    {lit ? <><Bx g={[w * 0.2, h * 0.92, 0.04]} p={[-w * 0.4, 0, 0.1]} m={mat("#c8483a", 0.9)} /><Bx g={[w * 0.2, h * 0.92, 0.04]} p={[w * 0.4, 0, 0.1]} m={mat("#c8483a", 0.9)} /></> : null}
    <Bx g={[0.07, h, 0.05]} p={[0, 0, 0.09]} m={mat("#f2ead4", 0.6)} /><Bx g={[w, 0.07, 0.05]} p={[0, 0, 0.09]} m={mat("#f2ead4", 0.6)} />
    <Bx g={[w + 0.4, 0.1, 0.22]} p={[0, -h / 2 - 0.16, 0.08]} m={mat("#d8ceb4", 0.6)} />
  </group>
);
export const Store: React.FC<{ t: number }> = ({ t }) => {
  const wall = surf("wood_peeling_paint_weathered", 3, 1.6, "#d8a888", 0.85); const roof = surf("green_metal_rust", 6, 2, "#8aa898", 0.55); const deck = surf("weathered_planks", 5, 1.2, "#d8c8b0", 0.9);
  return (
    <group>
      {/* main block + false front */}
      <Bx g={[11.5, 4.4, 6.5]} p={[0, 2.2, -3.2]} m={wall} />
      <Bx g={[11.9, 1.9, 0.5]} p={[0, 5.3, -0.1]} m={wall} />
      <Bx g={[12.1, 0.2, 0.8]} p={[0, 6.35, -0.1]} m={mat("#5a3420", 0.7)} />
      <mesh position={[0, 5.3, 0.18]}><planeGeometry args={[7.6, 1.6]} /><meshStandardMaterial map={sx8("signStore")} roughness={0.55} /></mesh>
      <mesh position={[0, 5.3, 0.17]}><planeGeometry args={[7.9, 1.75]} /><meshStandardMaterial color="#3a2210" roughness={0.8} /></mesh>
      {/* roof (low slope behind the false front) */}
      <mesh position={[0, 4.62, -3.5]} rotation={[0.13, 0, 0]}><boxGeometry args={[12.2, 0.18, 7.4]} /><primitive object={roof} attach="material" /></mesh>
      <Bx g={[0.55, 1.6, 0.55]} p={[3.2, 5.2, -5]} m={surf("stone_wall", 1, 2, "#c8b8a8", 0.9)} />
      {/* porch deck, posts, rail, steps */}
      <Bx g={[12.4, 0.28, 3.0]} p={[0, 0.14, 1.5]} m={deck} />
      <Bx g={[12.4, 0.12, 0.2]} p={[0, 3.5, 2.9]} m={mat("#5a3420", 0.7)} />
      {[-5.9, -3, 3, 5.9].map((x) => <Bx key={x} g={[0.24, 3.4, 0.24]} p={[x, 1.85, 2.9]} m={surf("weathered_planks", 0.5, 2, "#9a7a5a", 0.9)} />)}
      <mesh position={[0, 3.7, 1.7]} rotation={[0.25, 0, 0]}><boxGeometry args={[12.6, 0.14, 3.6]} /><primitive object={roof} attach="material" /></mesh>
      {Array.from({ length: 14 }, (_, i) => <Bx key={i} g={[0.07, 0.8, 0.07]} p={[-5.9 + i * 0.9, 0.7, 2.9]} m={mat("#e8e0cc", 0.6)} />)}
      <Bx g={[12.4, 0.08, 0.1]} p={[0, 1.1, 2.9]} m={mat("#e8e0cc", 0.6)} />
      <Bx g={[2.6, 0.2, 1.0]} p={[0, 0.1, 3.4]} m={deck} /><Bx g={[2.6, 0.2, 0.7]} p={[0, 0.0, 3.9]} m={deck} />
      {/* door + windows */}
      <Bx g={[1.7, 2.8, 0.1]} p={[0, 1.55, -0.02]} m={mat("#efe6cc", 0.6)} /><Bx g={[1.3, 2.5, 0.12]} p={[0, 1.55, 0.0]} m={surf("brown_planks_03", 1, 2, "#4a8a6a", 0.8)} />
      <mesh position={[0, 2.2, 0.075]}><planeGeometry args={[0.7, 0.9]} /><meshStandardMaterial map={sx8("windowGlass")} emissiveMap={sx8("windowGlass")} emissive="#ff9a40" emissiveIntensity={0.4} roughness={0.12} /></mesh><Bx g={[0.8, 0.06, 0.05]} p={[0, 2.2, 0.09]} m={mat("#efe6cc", 0.6)} /><Cy r={0.04} h={0.04} p={[0.45, 1.5, 0.1]} m={mat("#d8b050", 0.3, { metalness: 0.8 })} rot={[PI / 2, 0, 0]} s={10} />
      <Win p={[-3.4, 2.0, 0.02]} /><Win p={[3.4, 2.0, 0.02]} /><Win p={[-1.9, 4.9, 0.0]} w={0.01} h={0.01} />
      <Win p={[-5.5, 2.0, -3.2]} w={0.01} h={0.01} />
      {/* porch goods */}
      <Ph id="Barrel_01" p={[-4.6, 0.28, 1.4]} h={1.0} /><Ph id="wooden_crate_01" p={[-4.0, 0.28, 2.0]} h={0.7} r={0.3} /><Ph id="wooden_crate_02" p={[-4.5, 0.98, 1.5]} h={0.55} r={-0.2} />
      <Ph id="painted_wooden_bench" p={[4.3, 0.28, 1.0]} h={0.95} r={PI} /><Ph id="Lantern_01" p={[2.2, 3.0, 2.9]} h={0.45} emissive={0.5} /><Ph id="compost_bags" p={[5.2, 0.28, 0.5]} h={0.7} r={0.5} />
      <Ph id="wooden_bucket_01" p={[-2.2, 0.28, 2.2]} h={0.4} />
      {/* window glow */}
      <pointLight color="#ffb85a" intensity={9} distance={9} decay={1.8} position={[0, 2.5, 3]} />
      <Smoke p={[3.2, 6.1, -5]} t={t} s={0.55} n={10} color="#d8d4cc" />
    </group>
  );
};
export const Cafe: React.FC<{ t: number }> = ({ t }) => {
  const log = surf("planks_brown_10", 3, 1.4, "#c89870", 0.9); const roof = surf("green_metal_rust", 4, 2, "#7a5a50", 0.6);
  return (
    <group>
      <Bx g={[8.5, 3.6, 5.5]} p={[0, 1.8, -2.8]} m={log} />
      {[0, 1].map((k) => <mesh key={k} position={[0, 4.2, -2.8 + (k ? 1.7 : -1.7)]} rotation={[k ? 0.5 : -0.5, 0, 0]}><boxGeometry args={[9.2, 0.18, 3.6]} /><primitive object={roof} attach="material" /></mesh>)}
      <Bx g={[9.2, 0.26, 2.4]} p={[0, 0.13, 1.2]} m={surf("weathered_planks", 4, 1, "#d8c8b0", 0.9)} />
      <mesh position={[0, 3.0, 0.06]}><planeGeometry args={[4.6, 1.2]} /><meshStandardMaterial map={sx8("signCafe")} roughness={0.5} /></mesh>
      <Bx g={[1.55, 2.65, 0.1]} p={[0, 1.4, -0.02]} m={mat("#efe6cc", 0.6)} /><Bx g={[1.2, 2.4, 0.12]} p={[0, 1.4, 0.0]} m={surf("brown_planks_03", 1, 2, "#3a6a9a", 0.8)} />
      <Win p={[-2.6, 1.9, 0.02]} w={1.5} h={1.3} /><Win p={[2.6, 1.9, 0.02]} w={1.5} h={1.3} />
      <Ph id="outdoor_table_chair_set_01" p={[-2.6, 0.26, 2.0]} h={1.1} r={0.3} /><Ph id="outdoor_table_chair_set_01" p={[2.8, 0.26, 2.2]} h={1.1} r={-0.4} />
      <Ph id="planter_box_02" p={[-4.0, 0.26, 0.5]} h={0.5} /><Ph id="Lantern_01" p={[-1.2, 2.6, 0.3]} h={0.4} emissive={0.5} />
      <pointLight color="#ffb85a" intensity={8} distance={8} decay={1.8} position={[0, 2.2, 2.4]} />
      <Smoke p={[2.6, 5.4, -3.8]} t={t + 2} s={0.5} n={9} color="#d8d4cc" />
    </group>
  );
};
/** a wine glass with catnip water */
export const WineGlass: React.FC<{ p: V3; s?: number; fill?: number }> = ({ p, s = 1, fill = 0.7 }) => {
  const glass = React.useMemo(() => new THREE.LatheGeometry([[0.0, 0], [0.05, 0.0], [0.05, 0.012], [0.009, 0.02], [0.007, 0.1], [0.012, 0.115], [0.06, 0.15], [0.074, 0.2], [0.07, 0.25], [0.06, 0.29]].map(([x, y]) => new THREE.Vector2(x, y)), 36), []);
  const water = React.useMemo(() => new THREE.LatheGeometry([[0, 0.155], [0.058, 0.158], [0.068, 0.2], [0.066, 0.18 + 0.12 * fill]].map(([x, y]) => new THREE.Vector2(x, y)), 36), [fill]);
  return <group position={p} scale={s}><mesh geometry={glass}><meshPhysicalMaterial color="#e8f4ee" transparent opacity={0.32} roughness={0.04} clearcoat={1} side={THREE.DoubleSide} /></mesh><mesh geometry={water}><meshStandardMaterial color="#9ad868" transparent opacity={0.8} roughness={0.12} emissive="#4a8a20" emissiveIntensity={0.25} /></mesh></group>;
};
/** the town: one continuous street */
export const Town: React.FC<{ t: number; golden?: boolean; tod?: number }> = ({ t, golden = true, tod = 0 }) => {
  const lc = new THREE.Color("#fff0d8").lerp(new THREE.Color("#ff9a58"), tod).getStyle(); const hc = new THREE.Color("#c8dcf0").lerp(new THREE.Color("#e0a8b8"), tod).getStyle();
  const dirt = surf("stony_dirt_path", 30, 3, "#d8c8b0", 0.95);
  return (
    <group>
      <Env dusk={tod > 0.35 ? 1 : 0} /><SkyDome sun={[260, 40 - 34 * tod, -700]} />
      <Land kind="alaska" w={900} d={520} z0={-250} />
      {/* road along x, gravel lot beside the store */}
      <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0.03, 8.4]}><planeGeometry args={[140, 7]} /><primitive object={dirt} attach="material" polygonOffset polygonOffsetFactor={-2} /></mesh>
      <mesh rotation={[-PI / 2, 0, 0]} position={[-16, 0.03, 2.5]}><planeGeometry args={[14, 9]} /><primitive object={surf("gravel_embedded_concrete", 7, 4.5, "#d8d0c4", 0.95)} attach="material" polygonOffset polygonOffsetFactor={-3} /></mesh>
      <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0.03, 4.9]}><planeGeometry args={[40, 1.6]} /><primitive object={surf("weathered_planks", 20, 1, "#c8b8a0", 0.9)} attach="material" polygonOffset polygonOffsetFactor={-3} /></mesh>
      <Store t={t} />
      <group position={[19, 0, 0]}><Cafe t={t} /></group>
      {/* houses behind (clapboard cabins) */}
      {[[-26, -14, 0.2, "#7a8aa0"], [-10, -22, -0.1, "#a8584a"], [34, -16, -0.3, "#d8c890"], [46, -26, 0.2, "#6a8a6a"]].map(([x, z, ry, c], i) => <group key={i} position={[x as number, 0, z as number]} rotation={[0, ry as number, 0]}>
        <Bx g={[7, 3.4, 5.4]} p={[0, 1.7, 0]} m={surf("wood_peeling_paint_weathered", 2, 1.2, c as string, 0.85)} />
        <mesh position={[0, 4.3, 0]} rotation={[0, PI / 4, 0]} scale={[1.0, 1, 0.78]}><coneGeometry args={[4.4, 1.9, 4]} /><primitive object={surf("green_metal_rust", 4, 2, "#7a6a60", 0.6)} attach="material" /></mesh>
        <Win p={[-1.6, 1.9, 2.72]} w={1.0} h={1.1} lit /><Win p={[1.8, 1.9, 2.72]} w={1.0} h={1.1} lit={false} />
        <Bx g={[1.0, 2.1, 0.1]} p={[0, 1.1, 2.72]} m={surf("brown_planks_03", 1, 2, "#6a4a30", 0.8)} />
      </group>)}
      {/* street furniture */}
      {[-18, 24, 36].map((x, i) => <Ph key={x} id={i % 2 ? "street_lamp_01" : "street_lamp_02"} p={[x, 0, 5.6]} h={4.6} />)}
      <Ph id="fire_hydrant" p={[-6.4, 0, 5.2]} h={0.8} /><Ph id="metal_trash_can" p={[-11.5, 0, 6.2]} h={0.95} />
      <group position={[-8.2, 0, 5.3]}><Cy r={0.06} h={1.3} p={[0, 0.65, 0]} m={mat("#4a3a2a")} s={8} /><Bx g={[0.4, 0.28, 0.2]} p={[0, 1.4, 0]} m={mat("#8a2a24", 0.4)} /></group>
      {/* welcome sign on posts at the road edge */}
      <group position={[-34, 0, 5.5]} rotation={[0, 0.25, 0]}><Cy r={0.1} h={3.2} p={[-1.7, 1.6, 0]} m={mat("#4a3020")} s={10} /><Cy r={0.1} h={3.2} p={[1.7, 1.6, 0]} m={mat("#4a3020")} s={10} /><mesh position={[0, 2.5, 0.05]}><planeGeometry args={[4.4, 1.55]} /><meshStandardMaterial map={sx8("signTown")} roughness={0.55} /></mesh><Bx g={[4.7, 1.75, 0.1]} p={[0, 2.5, -0.03]} m={mat("#2a1a0e")} /></group>
      {/* wooden rail fence along the lot */}
      {Array.from({ length: 12 }, (_, i) => <group key={i} position={[-23 + i * 1.4, 0, -1.8]}><Bx g={[0.12, 1.1, 0.12]} p={[0, 0.55, 0]} m={surf("weathered_planks", 0.5, 2, "#a89880", 0.9)} />{i < 11 ? <><Bx g={[1.45, 0.09, 0.05]} p={[0.7, 0.9, 0]} m={surf("weathered_planks", 2, 0.3, "#a89880", 0.9)} /><Bx g={[1.45, 0.09, 0.05]} p={[0.7, 0.5, 0]} m={surf("weathered_planks", 2, 0.3, "#a89880", 0.9)} /></> : null}</group>)}
      <Ph id="covered_car" p={[-18, 0, 4.2]} h={1.5} r={0.4} /><Ph id="WetFloorSign_01" p={[-10, 0, 3.5]} h={0.6} r={0.4} /><Ph id="wooden_picnic_table" p={[-26, 0, 3.4]} h={0.9} r={0.2} />
      {/* nature: pines in depth, birch, ferns, rocks, grass in clumps */}
      <Pines n={34} x0={-60} x1={70} z0={-60} z1={-22} seed={4} /><Pines n={22} x0={-60} x1={70} z0={-120} z1={-62} seed={5} h={[10, 18]} /><Pines n={10} x0={-40} x1={-30} z0={-10} z1={4} seed={6} h={[6, 10]} /><Pines n={8} x0={52} x1={64} z0={-12} z1={4} seed={7} h={[6, 10]} />
      <Rocks n={16} x0={-50} x1={60} z0={-30} z1={-4} seed={9} h={[0.4, 1.4]} /><Rocks n={9} x0={-50} x1={60} z0={11} z1={16} seed={10} h={[0.3, 0.9]} />
      {Array.from({ length: 22 }, (_, i) => <Ph key={i} id="fern_02" h={0.55 + (i % 4) * 0.12} p={[-40 + i * 4.3 + (i % 3), 0, -6 - (i % 5) * 2.2]} r={i} />)}
      <Tufts n={46} x0={-50} x1={66} z0={-24} z1={-3} seed={11} /><Tufts n={22} x0={-50} x1={66} z0={11.5} z1={20} seed={12} per={8} />
      <directionalLight color={lc} intensity={2.4 + 0.8 * tod} position={[-30, 26 - 14 * tod, 24]} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-camera-far={120} /><hemisphereLight args={[hc, "#6a7a58", 1.0 - 0.25 * tod]} />
    </group>
  );
};
/** the general store, inside */
export const StoreInside: React.FC<{ t: number }> = ({ t }) => {
  const floor = surf("wood_floor_worn", 4, 3, "#e0c8a8", 0.8); const wall = surf("weathered_planks", 4, 1.4, "#c8a880", 0.9);
  const cans = React.useMemo(() => { const r = rnd(3); const cols = ["#c83a30", "#e8b830", "#3a7ab8", "#58a050", "#e87830", "#a05aa0"]; return Array.from({ length: 36 }, (_, i) => ({ c: cols[i % cols.length], x: (i % 12) * 0.16, y: Math.floor(i / 12) * 0.2, h: 0.14 + r() * 0.04 })); }, []);
  return (
    <group>
      <Env dusk={1} />
      <Bx g={[10, 0.2, 7]} p={[0, -0.1, 0]} m={floor} />
      <Bx g={[10, 3.6, 0.2]} p={[0, 1.8, -3.5]} m={wall} /><Bx g={[0.2, 3.6, 7]} p={[-5, 1.8, 0]} m={wall} /><Bx g={[0.2, 3.6, 7]} p={[5, 1.8, 0]} m={wall} />
      <Bx g={[10.2, 0.2, 7.2]} p={[0, 3.6, 0]} m={surf("planks_brown_10", 4, 3, "#a88868", 0.9)} />
      {[-3.6, -1.2, 1.2, 3.6].map((x) => <Bx key={x} g={[0.2, 0.2, 7]} p={[x, 3.45, 0]} m={mat("#4a2e1a", 0.8)} />)}
      {/* counter */}
      <Bx g={[4.2, 1.05, 0.9]} p={[-1.6, 0.52, -1.2]} m={surf("brown_planks_03", 2, 1, "#8a5a38", 0.6)} /><Bx g={[4.3, 0.08, 1.0]} p={[-1.6, 1.07, -1.2]} m={surf("dark_wood", 2, 1, "#a8784a", 0.35)} />
      <Ph id="CashRegister_01" p={[-3.0, 1.1, -1.2]} h={0.42} r={0.4} /><Ph id="postcard_set_01" p={[-0.6, 1.1, -1.1]} h={0.1} r={0.2} /><Ph id="wooden_bowl_01" p={[0.2, 1.1, -1.3]} h={0.12} />
      <mesh position={[-1.7, 1.2, -0.72]} rotation={[-0.35, 0, 0]}><boxGeometry args={[0.8, 0.28, 0.03]} /><meshStandardMaterial map={sx8("signMayor")} roughness={0.5} /></mesh>
      <mesh position={[-1.7, 1.12, -1.1]}><cylinderGeometry args={[0.32, 0.36, 0.09, 24]} /><meshStandardMaterial color="#a8302a" roughness={0.9} /></mesh>
      {/* shelves along the back wall, full of cans, jars and goods */}
      {[-3.2, -0.6, 2.0].map((x, i) => <group key={i} position={[x, 0, -3.25]}>
        <Ph id="wooden_display_shelves_01" p={[0, 0, 0]} h={2.4} r={0} />
        {cans.slice(0, 24).map((c, k) => <Cy key={k} r={0.065} h={c.h} p={[-0.7 + (k % 8) * 0.2, 0.32 + Math.floor(k / 8) * 0.62, 0.05]} m={mat(c.c, 0.4, { metalness: 0.4 })} s={14} />)}
      </group>)}
      <Ph id="steel_frame_shelves_01" p={[3.9, 0, -2.6]} h={2.2} r={-PI / 2} /><Ph id="barrel_stove" p={[3.6, 0, 1.2]} h={1.1} /><Ph id="Barrel_01" p={[-4.2, 0, 1.2]} h={0.95} /><Ph id="wooden_crate_01" p={[-4.2, 0, 2.4]} h={0.6} r={0.2} /><Ph id="compost_bags" p={[-4.2, 0.6, 2.4]} h={0.5} />
      <Ph id="hanging_industrial_lamp" p={[-1.6, 2.1, -0.2]} h={1.5} emissive={0.8} /><Ph id="hanging_industrial_lamp" p={[2.2, 2.1, 0.8]} h={1.5} emissive={0.8} />
      {/* front window with a sunbeam */}
      <Bx g={[3.4, 2.2, 0.12]} p={[0, 1.9, 3.45]} m={mat("#f2ead4", 0.6)} /><mesh position={[0, 1.9, 3.38]}><planeGeometry args={[3.1, 1.9]} /><meshStandardMaterial color="#fff0d0" emissive="#ffe0a0" emissiveIntensity={1.4} /></mesh>
      <mesh position={[0.4, 1.6, 1.6]} rotation={[0.3, 0, -0.1]}><planeGeometry args={[3, 3.8]} /><meshBasicMaterial color="#ffe0a0" transparent opacity={0.1} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} /></mesh>
      <pointLight color="#ffc880" intensity={22} distance={12} decay={1.6} position={[-1.6, 2.4, -0.2]} /><pointLight color="#ffd8a0" intensity={30} distance={12} decay={1.6} position={[0, 2.2, 3]} /><hemisphereLight args={["#ffe8c8", "#7a5a3a", 0.9]} />
    </group>
  );
};
export const Kitchen: React.FC<{ t: number }> = ({ t }) => {
  const tile = surf("floor_tiles_06", 3, 1.6, "#e8e8e0", 0.35);
  return (
    <group>
      <Env dusk={0} />
      <Bx g={[8, 0.2, 6]} p={[0, -0.1, 0]} m={surf("floor_tiles_06", 4, 3, "#c8c8c0", 0.4)} />
      <Bx g={[8, 3.4, 0.2]} p={[0, 1.7, -3]} m={tile} /><Bx g={[0.2, 3.4, 6]} p={[-4, 1.7, 0]} m={tile} /><Bx g={[0.2, 3.4, 6]} p={[4, 1.7, 0]} m={tile} />
      {/* steel counter with fryer (switched off, cold) */}
      <Bx g={[5.2, 0.95, 1.0]} p={[0, 0.48, -2.3]} m={mat("#b8bcc4", 0.28, { metalness: 0.85 })} /><Bx g={[5.3, 0.06, 1.1]} p={[0, 0.98, -2.3]} m={mat("#d0d4dc", 0.2, { metalness: 0.9 })} />
      <group position={[1.2, 1.0, -2.3]}>
        {/* stainless fryer: body, rim, oil vat (cold, switched off), front controls, hanging basket */}
        <Bx g={[1.5, 0.5, 1.1]} p={[0, 0.25, 0]} m={mat("#b4b8c0", 0.28, { metalness: 0.9 })} />
        <Bx g={[1.5, 0.06, 0.2]} p={[0, 0.8, 0.45]} m={mat("#d0d4dc", 0.2, { metalness: 0.9 })} /><Bx g={[1.5, 0.06, 0.2]} p={[0, 0.8, -0.45]} m={mat("#d0d4dc", 0.2, { metalness: 0.9 })} />
        <Bx g={[0.2, 0.06, 0.7]} p={[0.65, 0.8, 0]} m={mat("#d0d4dc", 0.2, { metalness: 0.9 })} /><Bx g={[0.2, 0.06, 0.7]} p={[-0.65, 0.8, 0]} m={mat("#d0d4dc", 0.2, { metalness: 0.9 })} />
        <Bx g={[1.1, 0.3, 0.04]} p={[0, 0.66, 0.37]} m={mat("#7a7e86", 0.35, { metalness: 0.85 })} /><Bx g={[1.1, 0.3, 0.04]} p={[0, 0.66, -0.37]} m={mat("#7a7e86", 0.35, { metalness: 0.85 })} /><Bx g={[0.04, 0.3, 0.7]} p={[0.55, 0.66, 0]} m={mat("#7a7e86", 0.35, { metalness: 0.85 })} /><Bx g={[0.04, 0.3, 0.7]} p={[-0.55, 0.66, 0]} m={mat("#7a7e86", 0.35, { metalness: 0.85 })} />
        <mesh position={[0, 0.62, 0]} rotation={[-PI / 2, 0, 0]}><planeGeometry args={[1.08, 0.68]} /><meshStandardMaterial color="#d89a28" emissive="#c07818" emissiveIntensity={0.9} roughness={0.55} metalness={0} /></mesh>
        <Bx g={[1.46, 0.3, 0.05]} p={[0, 0.46, 0.57]} m={mat("#3a3e46", 0.4, { metalness: 0.7 })} />
        {[-0.5, -0.25, 0, 0.25].map((x, i) => <Cy key={i} r={0.045} h={0.05} p={[x, 0.46, 0.62]} m={mat("#1a1a1e", 0.4)} rot={[PI / 2, 0, 0]} s={14} />)}
        <Cy r={0.04} h={0.03} p={[0.52, 0.5, 0.61]} m={mat("#5a1410", 0.4)} rot={[PI / 2, 0, 0]} s={12} />
        <mesh position={[0.52, 0.4, 0.595]}><planeGeometry args={[0.2, 0.125]} /><meshStandardMaterial map={sx8("tagOff")} roughness={0.5} /></mesh>
        {[-0.55, 0.55].map((x) => <Cy key={x} r={0.03} h={0.09} p={[x, 0.04, 0.45]} m={mat("#2a2c32", 0.5)} s={10} />)}
        <group position={[-0.95, 0.9, -0.25]}><Bx g={[0.4, 0.04, 0.5]} p={[0, 0, 0]} m={mat("#c8ccd4", 0.3, { metalness: 0.85 })} /><Bx g={[0.4, 0.22, 0.02]} p={[0, 0.11, 0.25]} m={mat("#a8acb4", 0.4, { metalness: 0.8 })} /><Bx g={[0.4, 0.22, 0.02]} p={[0, 0.11, -0.25]} m={mat("#a8acb4", 0.4, { metalness: 0.8 })} /><Cy r={0.018} h={0.6} p={[0.1, 0.1, 0.55]} m={mat("#1a1a1e", 0.5)} rot={[PI / 2, 0, 0]} s={8} />{Array.from({ length: 12 }, (_, i) => <Bx key={i} g={[0.04, 0.03, 0.2]} p={[-0.14 + (i % 4) * 0.09, 0.07 + Math.floor(i / 4) * 0.025, -0.1 + (i % 3) * 0.1]} r={[0, (i % 5) * 0.2, 0]} m={mat(["#e8b848", "#d8a030", "#f0c860"][i % 3], 0.7)} />)}</group>
      </group>
      <Bx g={[5.4, 0.3, 0.5]} p={[0, 3.0, -2.5]} m={mat("#a0a4ac", 0.3, { metalness: 0.8 })} />
      {[-1.8, -0.6, 2.4].map((x, i) => <Ph key={i} id="brass_pan_01" p={[x, 1.0, -2.3]} h={0.18} r={i} />)}
      {[0, 1, 2, 3, 4].map((i) => <Cy key={i} r={0.02} h={0.5} p={[-2.2 + i * 0.5, 2.55, -2.8]} m={mat("#c8ccd4", 0.3, { metalness: 0.85 })} s={8} />)}
      <Ph id="metal_stool_01" p={[-1.5, 0, 0]} h={0.7} /><Ph id="metal_toolbox" p={[3.4, 0, -1.4]} h={0.4} /><Ph id="drawer_cabinet" p={[-3.5, 0, -1.0]} h={1.1} r={PI / 2} /><Ph id="wooden_bowl_01" p={[-2.8, 1.0, -2.3]} h={0.12} />
      <mesh position={[3.9, 1.9, 0]} rotation={[0, -PI / 2, 0]}><planeGeometry args={[1.8, 1.2]} /><meshStandardMaterial color="#fff0d0" emissive="#ffe8b0" emissiveIntensity={0.6} /></mesh>
      <pointLight color="#fff0d8" intensity={32} distance={13} decay={1.6} position={[0, 3, 0]} /><hemisphereLight args={["#f4f4ff", "#8a8a88", 1.0]} />
    </group>
  );
};
export const VetRoom: React.FC<{ t: number }> = ({ t }) => {
  const tile = surf("floor_tiles_06", 3, 1.6, "#d8ece6", 0.35);
  return (
    <group>
      <Env dusk={0} />
      <Bx g={[8, 0.2, 6]} p={[0, -0.1, 0]} m={surf("floor_tiles_06", 4, 3, "#bcd0c8", 0.4)} />
      <Bx g={[8, 3.4, 0.2]} p={[0, 1.7, -3]} m={tile} /><Bx g={[0.2, 3.4, 6]} p={[-4, 1.7, 0]} m={tile} /><Bx g={[0.2, 3.4, 6]} p={[4, 1.7, 0]} m={tile} />
      <Bx g={[2.2, 0.12, 1.2]} p={[0, 0.95, -1]} m={mat("#c8ccd4", 0.25, { metalness: 0.85 })} /><Bx g={[0.12, 0.95, 1.0]} p={[-0.95, 0.47, -1]} m={mat("#a0a4ac", 0.3, { metalness: 0.8 })} /><Bx g={[0.12, 0.95, 1.0]} p={[0.95, 0.47, -1]} m={mat("#a0a4ac", 0.3, { metalness: 0.8 })} />
      <mesh position={[0, 1.02, -1]}><boxGeometry args={[1.2, 0.06, 0.8]} /><meshStandardMaterial color="#6aa898" roughness={0.9} /></mesh>
      <mesh position={[-2.2, 2.0, -2.88]}><planeGeometry args={[1.3, 1.3]} /><meshStandardMaterial map={sx8("xray")} emissive="#4aa0d0" emissiveIntensity={0.5} /></mesh>
      <Bx g={[1.5, 1.5, 0.08]} p={[-2.2, 2.0, -2.92]} m={mat("#e8ece8", 0.5)} />
      <mesh position={[2.4, 2.2, -2.88]}><planeGeometry args={[1.5, 0.7]} /><meshStandardMaterial map={sx8("signVet")} roughness={0.5} /></mesh>
      <Ph id="medical_box" p={[3.2, 0, -2.4]} h={0.5} /><Ph id="drawer_cabinet" p={[-3.4, 0, -2.2]} h={1.1} /><Ph id="metal_stool_02" p={[1.8, 0, 0.4]} h={0.6} /><Ph id="metal_trash_can" p={[3.3, 0, 0.8]} h={0.8} />
      <Ph id="industrial_wall_lamp" p={[0, 3.0, -2.8]} h={0.5} emissive={1} />
      <mesh position={[3.94, 1.9, 0]} rotation={[0, -PI / 2, 0]}><planeGeometry args={[1.8, 1.2]} /><meshStandardMaterial color="#e8f4ff" emissive="#d0e8ff" emissiveIntensity={1.1} /></mesh>
      <pointLight color="#f0f8ff" intensity={30} distance={13} decay={1.6} position={[0, 3, 0]} /><hemisphereLight args={["#f4faff", "#a0b0b0", 1.1]} />
    </group>
  );
};
/** simple but detailed garbage truck (drives along +x) */
export const Truck: React.FC<{ p: V3; wheel?: number }> = ({ p, wheel = 0 }) => {
  const body = surf("green_metal_rust", 3, 2, "#6aa078", 0.5); const dark = mat("#1c1c20", 0.8); const metal = mat("#b8bcc4", 0.3, { metalness: 0.85 });
  return (
    <group position={p}>
      <Bx g={[1.9, 1.6, 2.2]} p={[2.4, 1.5, 0]} m={body} />
      <Bx g={[0.1, 0.8, 1.9]} p={[3.4, 1.9, 0]} m={mat("#a8d0e8", 0.1, { metalness: 0.3 })} />
      <Bx g={[5.2, 2.1, 2.3]} p={[-1.0, 1.75, 0]} m={body} /><mesh position={[-1.0, 2.85, 0]} rotation={[0, 0, PI / 2]}><cylinderGeometry args={[1.1, 1.1, 5.2, 28, 1, false, 0, PI]} /><primitive object={body} attach="material" /></mesh>
      <Bx g={[0.4, 1.4, 2.0]} p={[-3.7, 1.7, 0]} m={metal} /><Bx g={[8.2, 0.35, 1.9]} p={[0.2, 0.55, 0]} m={dark} />
      {[[2.5, 1], [2.5, -1], [-0.2, 1], [-0.2, -1], [-2.4, 1], [-2.4, -1]].map(([x, z], i) => <group key={i} position={[x, 0.55, z * 1.0]} rotation={[wheel, 0, 0]}><Cy r={0.55} h={0.4} p={[0, 0, 0]} m={dark} rot={[PI / 2, 0, 0]} s={22} /><Cy r={0.3} h={0.42} p={[0, 0, 0]} m={metal} rot={[PI / 2, 0, 0]} s={14} /></group>)}
      <Glow p={[3.45, 1.0, 0.8]} s={0.7} c="#fff0c0" o={0.6} /><Glow p={[3.45, 1.0, -0.8]} s={0.7} c="#fff0c0" o={0.6} />
      <Bx g={[0.1, 0.1, 6.0]} p={[-0.6, 3.9, 0]} m={mat("#e8b830", 0.5)} />
    </group>
  );
};
/** envelopes and cards flying in a cloud toward the store */
export const Letters: React.FC<{ t: number; n?: number; from?: V3; to?: V3; seed?: number }> = ({ t, n = 40, from = [-24, 12, 14], to = [0, 1.5, 2], seed = 3 }) => {
  const r = React.useMemo(() => { const q = rnd(seed); return Array.from({ length: n }, () => ({ o: q(), dx: (q() - 0.5) * 6, dy: (q() - 0.5) * 3, dz: (q() - 0.5) * 4, sp: 0.07 + q() * 0.04, spin: q() * 6 })); }, [n, seed]);
  return <>{r.map((l, i) => { const u = (t * l.sp + l.o) % 1; const x = from[0] + (to[0] - from[0]) * u + l.dx * (1 - u), y = from[1] + (to[1] - from[1]) * u + l.dy * (1 - u) + Math.sin(u * 9 + i) * 0.4, z = from[2] + (to[2] - from[2]) * u + l.dz * (1 - u); return <mesh key={i} position={[x, y, z]} rotation={[t * 1.2 + l.spin, t * 0.9 + i, Math.sin(t * 2 + i) * 0.6]}><planeGeometry args={[0.5, 0.34]} /><meshStandardMaterial map={sx8("envelope")} side={THREE.DoubleSide} roughness={0.85} /></mesh>; })}</>;
};
