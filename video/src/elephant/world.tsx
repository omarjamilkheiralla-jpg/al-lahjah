import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, Glow, M, type V3 } from "../eiffel/kit";
import { Env } from "../jar/pot";
import { Ph } from "../showcase/ph";
import { bake, texOf } from "../japan/models";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { memo } from "../eiffel/tex";
import { rnd } from "../eiffel/tex";
import { surf } from "../mincemeat/tx6";
import { Land } from "../wojtek/world";
import { Rocks, Tufts } from "../stubbs/world";
import { sx9, bubKey } from "./tx9";

const PI = Math.PI;
const SPT: Record<string, { bark: string; leaf: string }> = { MapleTree: { bark: "MapleTree_Bark.jpg", leaf: "MapleTree_Leaves_BW.png" }, BirchTree: { bark: "BirchTree_Bark.jpg", leaf: "Leaves_BW.png" }, NormalTree: { bark: "MapleTree_Bark.jpg", leaf: "Leaves_BW.png" }, PineTree: { bark: "PineTree_Bark.jpg", leaf: "PineTree_Leaves.png" } };
const tMat = (sp: string, leaf: boolean, tint: string) => memo(`etm${sp}${leaf}${tint}`, () => { const t = SPT[sp] ?? SPT.MapleTree; const m = new THREE.MeshStandardMaterial({ map: texOf(leaf ? t.leaf : t.bark) ?? null, roughness: 0.9, side: leaf ? THREE.DoubleSide : THREE.FrontSide, alphaTest: leaf ? 0.5 : 0, color: leaf ? tint : "#a08468" }); if (leaf) { m.emissive.set(tint); m.emissiveIntensity = 0.12; } return m; });
/** props modelled with Sculta (tools/sculta/props/*.pipe -> public/elephant/props/*.glb) */
const SP_FILES = ["trough", "mic", "bench", "sign"]; const spCache: Record<string, THREE.Group> = {}; let spPending: Promise<void> | null = null;
export const loadSculta = () => (spPending ??= Promise.all(SP_FILES.map((n) => new GLTFLoader().loadAsync(staticFile(`elephant/props/${n}.glb`)).then((g) => { g.scene.traverse((o: any) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material) o.material.roughness = Math.max(0.35, o.material.roughness ?? 0.6); } }); spCache[n] = g.scene; }))).then(() => undefined));
export const SProp: React.FC<{ name: string; p: V3; ry?: number; s?: number }> = ({ name, p, ry = 0, s = 1 }) => { const m = React.useMemo(() => spCache[name]?.clone(true) ?? null, [name, !!spCache[name]]); return m ? <group position={p} rotation={[0, ry, 0]} scale={s}><primitive object={m} /></group> : null; };
/** a real tree model where every material group (bark / leaves) gets its own material */
const Tree: React.FC<{ name: string; h: number; p: V3; ry: number; tint: string }> = ({ name, h, p, ry, tint }) => { const sp = name.split("_")[0]; return <group position={p} rotation={[0, ry, 0]}>{bake(name, h).map((part, i) => { const ms = part.kinds.map((k) => tMat(sp, k === "leaf" || k === "flower" || k === "grass", tint)); return <mesh key={i} geometry={part.geo} material={ms.length > 1 ? ms : ms[0]} castShadow />; })}</group>; };
const mat = (c: string, rough = 0.6) => M(c, null, rough, undefined, 1, {});
export const ELE_TEX = ["dry_ground_rocks", "grass_ground", "gravel_embedded_concrete", "weathered_planks", "floor_tiles_06", "wood_floor_worn", "brown_planks_03", "stony_dirt_path", "rocky_terrain", "grey_stone_path", "stone_wall", "mossy_rock", "painted_plaster_wall", "white_plaster_02", "laminate_floor_02", "red_brick_03", "concrete_floor_worn_001", "rubber_tiles", "wood_planks_dirt", "stone_tiles_02"];
export const ELE_PH = ["boulder_01", "rock_07", "rock_09", "rock_moss_set_01", "rock_moss_set_02", "fern_02", "modular_chainlink_fence", "painted_wooden_bench", "street_lamp_01", "street_lamp_02", "wooden_picnic_table", "wooden_bucket_01", "wooden_bucket_02", "tree_stump_01", "tree_stump_02", "planter_box_01", "planter_box_02", "metal_trash_can", "wooden_crate_01", "wooden_crate_02", "SchoolChair_01", "WoodenTable_01", "WoodenTable_02", "Television_01", "desk_lamp_arm_01", "portable_cassette_player", "binoculars", "binder_notebook", "potted_plant_02", "potted_plant_04", "steel_frame_shelves_01", "wooden_bookshelf_worn", "hanging_picture_frame_01", "hanging_picture_frame_02", "alarm_clock_01", "Megaphone_01", "large_iron_gate", "Barrel_01", "cardboard_box_01", "dead_tree_trunk", "book_encyclopedia_set_01", "boombox"];

/** speech bubble (billboard on the camera's yaw) */
/** conifers and birches with natural greens (the shared Pines look dark red in daylight) */
const Forest: React.FC<{ n: number; x0: number; x1: number; z0: number; z1: number; seed: number; h?: [number, number] }> = ({ n, x0, x1, z0, z1, seed, h = [8, 15] }) => { const r = rnd(seed); const nm = ["PineTree_1", "PineTree_2", "PineTree_3", "BirchTree_1", "PineTree_1", "BirchTree_2"]; const tn = ["#4e8e56", "#3f7c4c", "#5a9a5e", "#487f50"]; return <>{Array.from({ length: n }, (_, i) => <Tree key={i} name={nm[i % nm.length]} h={h[0] + r() * (h[1] - h[0])} p={[x0 + r() * (x1 - x0), 0, z0 + r() * (z1 - z0)]} ry={r() * 6} tint={nm[i % nm.length].startsWith("Birch") ? "#7fb260" : tn[i % tn.length]} />)}</>; };
export const Bubble: React.FC<{ word: string; p: V3; c: V3; s?: number; pop?: number; dx?: number; dy?: number }> = ({ word, p: p0, c, s = 1, pop = 1, dx = 0, dy = 0 }) => {
  const yaw0 = Math.atan2(c[0] - p0[0], c[2] - p0[2]); const p: V3 = [p0[0] + Math.cos(yaw0) * dx, p0[1] + dy, p0[2] - Math.sin(yaw0) * dx]; const yaw = Math.atan2(c[0] - p[0], c[2] - p[2]); const k = Math.min(1, Math.max(0, pop)); const ov = k < 1 ? 1 + 0.25 * Math.sin(k * PI) : 1; const sc = s * k * ov; if (sc <= 0.001) return null;
  return <group position={p} rotation={[0, yaw, 0]} scale={[sc, sc, sc]}><mesh renderOrder={5}><planeGeometry args={[1.28, 0.6]} /><meshBasicMaterial map={sx9(bubKey(word))} transparent alphaTest={0.05} depthWrite={false} toneMapped={false} /></mesh></group>;
};
/** rings of sound that leave a point */
export const SoundRings: React.FC<{ p: V3; t: number; t0: number; dur?: number; dir?: V3 }> = ({ p, t, t0, dur = 1.4, dir = [0, 0, 1] }) => {
  const u = (t - t0); if (u < 0 || u > dur) return null; const yaw = Math.atan2(dir[0], dir[2]);
  return <group position={p} rotation={[0, yaw, 0]}>{[0, 1, 2].map((i) => { const q = u * 1.1 - i * 0.28; if (q <= 0 || q >= 1) return null; return <mesh key={i} position={[0, 0, 0.3 + q * 1.6]} scale={[0.2 + q * 0.7, 0.2 + q * 0.7, 1]}><ringGeometry args={[0.93, 1.0, 36]} /><meshBasicMaterial color="#fff6d0" transparent opacity={0.55 * (1 - q)} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} /></mesh>; })}</group>;
};

const Post: React.FC<{ p: V3; h?: number }> = ({ p, h = 1.5 }) => <group position={p}><Cy r={0.055} h={h} p={[0, h / 2, 0]} m={surf("rusty_metal_04", 1, 2, "#7a8a94", 0.5)} s={10} /><Sp r={0.075} p={[0, h, 0]} m={mat("#566068", 0.4)} /></group>;

/** the elephant yard of a big zoo: dirt, rocks, pool, trees, rail fence, visitor path, keeper hut, gate, hills */
export const Zoo: React.FC<{ t: number; tod?: number }> = ({ t, tod = 0 }) => {
  const dirt = surf("dry_ground_rocks", 6, 3.4, "#c8b08c", 0.95), grass = surf("grass_ground", 40, 20, "#c8e0a8", 0.95), gravel = surf("gravel_embedded_concrete", 18, 2.4, "#d8d0c0", 0.95);
  const lc = new THREE.Color("#fff0d8").lerp(new THREE.Color("#ff9a58"), tod).getStyle(); const hc = new THREE.Color("#c8dcf0").lerp(new THREE.Color("#e0a8b8"), tod).getStyle();
  const trees = React.useMemo(() => { const r = rnd(21); const names = ["MapleTree_1", "NormalTree_1", "BirchTree_1", "MapleTree_2", "NormalTree_2", "BirchTree_2"]; const tints = ["#9ac060", "#7ab050", "#b0cc70", "#8ab858", "#6aa048", "#a8c868"]; const L: { n: string; h: number; p: V3; ry: number; tint: string }[] = []; for (let i = 0; i < 40; i++) { const z = -26 - r() * 40, x = -80 + r() * 160; const k = Math.floor(r() * names.length); L.push({ n: names[k], h: 7 + r() * 6, p: [x, 0, z], ry: r() * 6, tint: tints[k] }); } for (let i = 0; i < 18; i++) { const z = 22 + r() * 30, x = -70 + r() * 140; if (Math.abs(x) < 6 && z < 30) continue; const k = Math.floor(r() * names.length); L.push({ n: names[k], h: 7 + r() * 5, p: [x, 0, z], ry: r() * 6, tint: tints[k] }); } return L; }, []);
  return (
    <group>
      <Env dusk={tod > 0.35 ? 1 : 0} /><mesh><sphereGeometry args={[900, 40, 24]} /><meshBasicMaterial map={sx9("daySky")} side={THREE.BackSide} fog={false} depthWrite={false} color={tod > 0.3 ? "#ffd8b8" : "#ffffff"} /></mesh><Glow p={[200, 330, -520]} s={80} c="#fff6dc" o={0.12} />
      <Land kind="scotland" w={900} d={520} z0={-250} />
      <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0.03, 1.4]}><planeGeometry args={[34, 26]} /><primitive object={dirt} attach="material" polygonOffset polygonOffsetFactor={-2} /></mesh>
      <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0.035, 20.2]}><planeGeometry args={[110, 4.6]} /><primitive object={gravel} attach="material" polygonOffset polygonOffsetFactor={-3} /></mesh>
      <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0.02, 30]}><planeGeometry args={[160, 20]} /><primitive object={grass} attach="material" polygonOffset polygonOffsetFactor={-1} /></mesh>
      {/* pool with rocks around */}
      <mesh rotation={[-PI / 2, 0, 0]} position={[10, 0.05, -1.5]}><circleGeometry args={[3.4, 40]} /><meshPhysicalMaterial color="#4a8aa8" roughness={0.08} metalness={0.05} transparent opacity={0.82} clearcoat={1} /></mesh>
      <mesh rotation={[-PI / 2, 0, 0]} position={[10, 0.045, -1.5]}><ringGeometry args={[3.35, 3.9, 40]} /><primitive object={surf("mossy_rock", 6, 1, "#9a9a88", 0.95)} attach="material" /></mesh>
      <Rocks n={9} x0={6} x1={14} z0={-5} z1={2} seed={31} h={[0.5, 1.2]} />
      {/* big rocks and logs for the elephant */}
      <Rocks n={7} x0={-16} x1={-6} z0={-8} z1={-1} seed={32} h={[0.8, 2.0]} /><Rocks n={8} x0={-16} x1={16} z0={-9.5} z1={-8} seed={33} h={[1.2, 2.6]} />
      <Ph id="dead_tree_trunk" p={[-9, 0, 4]} h={0.9} r={0.8} /><Ph id="tree_stump_01" p={[-5, 0, -3]} h={0.7} r={0.3} /><Ph id="tree_stump_02" p={[4.5, 0, -4]} h={0.6} r={1.1} />
      <Ph id="Barrel_01" p={[-12.5, 0, 6]} h={0.9} /><Ph id="wooden_crate_01" p={[-12.9, 0, 7.4]} h={0.6} r={0.4} /><Ph id="wooden_bucket_01" p={[-11.2, 0, 6.8]} h={0.45} /><Ph id="wooden_bucket_02" p={[-12.2, 0, 8.4]} h={0.45} />
      {/* hay heap: layered tufts */}
      <Tufts n={5} x0={-11} x1={-9} z0={6} z1={8} seed={35} per={14} tints={["#d8c070", "#c8aa58", "#e6d088"]} />
      {/* trees in the yard and around */}
      <Forest n={34} x0={-90} x1={90} z0={-70} z1={-24} seed={41} h={[8, 15]} /><Forest n={16} x0={-70} x1={70} z0={24} z1={44} seed={42} h={[8, 13]} /><Forest n={6} x0={-20} x1={-14} z0={-12} z1={-6} seed={43} h={[7, 10]} /><Forest n={5} x0={14} x1={20} z0={-12} z1={-7} seed={44} h={[7, 10]} />
      {Array.from({ length: 18 }, (_, i) => <Ph key={i} id="fern_02" h={0.5 + (i % 4) * 0.12} p={[-30 + i * 3.6 + (i % 3), 0, -11 - (i % 4) * 1.6]} r={i} />)}
      <Tufts n={60} x0={-60} x1={60} z0={-20} z1={-10} seed={37} /><Tufts n={30} x0={-60} x1={60} z0={21} z1={34} seed={38} per={8} />
      {/* low stone wall + steel rail fence between yard and visitors */}
      <Bx g={[34, 0.55, 0.7]} p={[0, 0.27, 14.4]} m={surf("stone_wall", 14, 0.3, "#c8c0b0", 0.95)} />
      {Array.from({ length: 18 }, (_, i) => <Post key={i} p={[-17 + i * 2, 0.55, 14.4]} h={1.2} />)}
      <Bx g={[34, 0.07, 0.07]} p={[0, 1.2, 14.4]} m={surf("rusty_metal_04", 8, 1, "#8a98a2", 0.5)} /><Bx g={[34, 0.07, 0.07]} p={[0, 0.95, 14.4]} m={surf("rusty_metal_04", 8, 1, "#8a98a2", 0.5)} />
      {/* side fences: chain link */}
      {[-17.3, 17.3].map((x, i) => <group key={i}>{Array.from({ length: 8 }, (_, k) => <Ph key={k} id="modular_chainlink_fence" p={[x, 0, -7 + k * 2.9]} h={2.2} r={PI / 2} />)}</group>)}
      {/* visitor side: lamps, benches, bins, board, gate */}
      {[-14, 14].map((x, i) => <Ph key={x} id={i ? "street_lamp_01" : "street_lamp_02"} p={[x, 0, 17.2]} h={4.6} />)}
      <Ph id="painted_wooden_bench" p={[-7, 0, 18.2]} h={0.9} r={PI} /><Ph id="painted_wooden_bench" p={[8, 0, 18.2]} h={0.9} r={PI} /><Ph id="metal_trash_can" p={[3, 0, 18.0]} h={0.95} /><Ph id="wooden_picnic_table" p={[-20, 0, 21]} h={0.9} r={0.2} />
      <Ph id="planter_box_01" p={[-3.4, 0, 16.4]} h={0.6} r={PI} /><Ph id="planter_box_02" p={[5.6, 0, 16.4]} h={0.6} r={PI} />
      <group position={[-2.2, 0, 16.2]}><SProp name="sign" p={[0, 0, 0]} s={1.15} /><mesh position={[0, 1.99, 0.085]}><planeGeometry args={[2.06, 0.9]} /><meshStandardMaterial map={sx9("signKoshik")} roughness={0.5} /></mesh></group>
      <SProp name="trough" p={[-7.6, 0, 6.4]} ry={0.5} s={1.35} />
      {/* zoo gate far left */}
      <group position={[-34, 0, 18.4]}><Cy r={0.2} h={4.4} p={[-3.2, 2.2, 0]} m={surf("stone_wall", 1, 3, "#c0b8a8", 0.95)} s={12} /><Cy r={0.2} h={4.4} p={[3.2, 2.2, 0]} m={surf("stone_wall", 1, 3, "#c0b8a8", 0.95)} s={12} /><Bx g={[7.2, 0.5, 0.5]} p={[0, 4.4, 0]} m={surf("stone_wall", 6, 1, "#b8b0a0", 0.95)} /><mesh position={[0, 5.3, 0.1]}><planeGeometry args={[3.6, 1.6]} /><meshStandardMaterial map={sx9("signZoo")} roughness={0.5} /></mesh><Bx g={[3.8, 1.8, 0.2]} p={[0, 5.3, 0]} m={mat("#3a2a1a", 0.8)} /></group>
      {/* keeper hut at the back left */}
      <group position={[-12, 0, -11]}><Bx g={[7, 3.2, 4.4]} p={[0, 1.6, 0]} m={surf("red_brick_03", 3, 1.4, "#d8b0a0", 0.9)} /><mesh position={[0, 3.6, 0]} rotation={[0, 0, 0]}><boxGeometry args={[7.6, 0.3, 5.0]} /><meshStandardMaterial color="#5a4034" roughness={0.8} /></mesh><Bx g={[1.1, 2.1, 0.12]} p={[-1.8, 1.05, 2.26]} m={surf("brown_planks_03", 1, 2, "#6a4a30", 0.8)} /><mesh position={[1.7, 1.9, 2.24]}><planeGeometry args={[1.5, 1.1]} /><meshStandardMaterial color="#f6d8a0" emissive="#f6c878" emissiveIntensity={0.55} /></mesh></group>
      <directionalLight color={lc} intensity={2.5 + 0.8 * tod} position={[-30, 28 - 14 * tod, 24]} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={26} shadow-camera-bottom={-26} shadow-bias={-0.0004} />
      <hemisphereLight args={[hc, "#6a7a48", 1.0]} /><directionalLight color="#8f7ed0" intensity={0.55} position={[24, 8, -14]} />
    </group>
  );
};

/** a small lab / classroom for the sound study */
export const Lab: React.FC<{ t: number }> = ({ t }) => {
  const floor = surf("laminate_floor_02", 7, 6, "#e8d8c0", 0.7); const wall = surf("painted_plaster_wall", 6, 1.6, "#d8e4ec", 0.9);
  return (
    <group>
      {/* a big room (60 x 40) so no camera can ever see past a wall or the floor edge */}
      <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0, 5]}><planeGeometry args={[60, 40]} /><primitive object={floor} attach="material" /></mesh>
      <mesh position={[0, 3.2, -7]}><planeGeometry args={[60, 6.4]} /><primitive object={wall} attach="material" /></mesh>
      <mesh position={[-20, 3.2, 5]} rotation={[0, PI / 2, 0]}><planeGeometry args={[40, 6.4]} /><primitive object={wall} attach="material" /></mesh>
      <mesh position={[20, 3.2, 5]} rotation={[0, -PI / 2, 0]}><planeGeometry args={[40, 6.4]} /><primitive object={wall} attach="material" /></mesh>
      <mesh position={[0, 3.2, 27]} rotation={[0, PI, 0]}><planeGeometry args={[60, 6.4]} /><primitive object={wall} attach="material" /></mesh>
      <mesh position={[0, 6.4, 5]} rotation={[PI / 2, 0, 0]}><planeGeometry args={[60, 40]} /><meshStandardMaterial color="#f2f0ea" roughness={0.95} /></mesh>
      <Bx g={[18, 0.14, 0.1]} p={[0, 0.07, -6.95]} m={mat("#8a6a4a", 0.8)} />
      {/* windows with daylight on the left wall */}
      {[-3.6, 3.2].map((z, i) => <group key={i} position={[-19.94, 3.0, z]} rotation={[0, PI / 2, 0]}><mesh><planeGeometry args={[2.6, 2.2]} /><meshStandardMaterial color="#cfe8ff" emissive="#bcdcff" emissiveIntensity={1.0} /></mesh><Bx g={[2.8, 0.1, 0.1]} p={[0, 1.15, 0.02]} m={mat("#f2f2ee", 0.6)} /><Bx g={[2.8, 0.1, 0.1]} p={[0, -1.15, 0.02]} m={mat("#f2f2ee", 0.6)} /><Bx g={[0.1, 2.3, 0.1]} p={[0, 0, 0.02]} m={mat("#f2f2ee", 0.6)} /></group>)}
      {/* whiteboard wall: two boards */}
      <group position={[-2.6, 3.2, -6.88]}><Bx g={[4.6, 3.0, 0.12]} p={[0, 0, -0.04]} m={mat("#c8ccd0", 0.4)} /><mesh position={[0, 0, 0.04]}><planeGeometry args={[4.4, 2.75]} /><meshStandardMaterial map={sx9("boardThroat")} roughness={0.4} /></mesh></group>
      <group position={[2.8, 3.2, -6.88]}><Bx g={[4.6, 3.0, 0.12]} p={[0, 0, -0.04]} m={mat("#c8ccd0", 0.4)} /><mesh position={[0, 0, 0.04]}><planeGeometry args={[4.4, 2.75]} /><meshStandardMaterial map={sx9("boardBars")} roughness={0.4} /></mesh></group>
      <mesh position={[0, 5.55, -6.9]}><planeGeometry args={[4, 1.1]} /><meshStandardMaterial map={sx9("signLab")} roughness={0.5} /></mesh>
      <SProp name="bench" p={[1.3, 0, -4.6]} ry={0} s={0.7} /><SProp name="mic" p={[-0.3, 0, -3.9]} ry={0.3} s={1.0} />
      <Ph id="wooden_bookshelf_worn" p={[7.8, 0, -4.5]} h={2.4} r={-PI / 2} /><Ph id="steel_frame_shelves_01" p={[7.9, 0, 0.5]} h={2.3} r={-PI / 2} />
      <Ph id="potted_plant_02" p={[-8, 0, -5.8]} h={1.2} /><Ph id="potted_plant_04" p={[8, 0, -6.2]} h={1.0} />
      <Ph id="hanging_picture_frame_01" p={[8.9, 3.4, -2]} h={0.9} r={-PI / 2} /><Ph id="alarm_clock_01" p={[0, 0.0, 0]} h={0.001} />
      {/* ceiling lights */}
      {[-4.5, 0, 4.5].map((x) => [-3, 2.5].map((z) => <group key={`${x}${z}`} position={[x, 6.3, z]}><Bx g={[2.4, 0.08, 0.5]} p={[0, 0, 0]} m={M("#f8f8f4", null, 0.4, "#fff8e0", 1.6, {})} /><pointLight color="#fff4dc" intensity={13} distance={14} decay={1.6} position={[0, -0.3, 0]} /></group>))}
      <hemisphereLight args={["#f4f8ff", "#a89880", 0.9]} /><directionalLight color="#dce8ff" intensity={0.8} position={[-8, 5, 2]} />
    </group>
  );
};
