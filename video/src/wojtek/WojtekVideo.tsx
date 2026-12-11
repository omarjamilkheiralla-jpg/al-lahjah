import * as THREE from "three";
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, useDelayRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { PostFX } from "../hotel/PostFX";
import { loadFonts } from "../full/fonts";
import { OUT, LOOKS } from "../full/paint";
import { loadModels } from "../japan/models";
import { loadPh, Ph } from "../showcase/ph";
import { Char, ShotAge, Bx, Cy, Sp, M, Glow, type V3 } from "../eiffel/kit";
import { facePerf, type FaceKey } from "../full/face";
import { Env } from "../jar/pot";
import { sfx } from "../sfx";
import { Tree } from "../tama/world";
import { rnd } from "../eiffel/tex";
import { loadSurfaces, surf, sx6 } from "../mincemeat/tx6";
import { BigTable, SkyDome, Sea } from "../mincemeat/world";
import { Bear } from "./bear";
import { Land, landY, Tent, Sack, Bottle, Crate, Sandbags, Paybook, Stamp, Flag, Abbey, Smoke, Flashes, Pier, SignPost, CastleRock, Statue } from "./world";
import { sx7 } from "./tx7";
import timing from "./timing.json";

export const FPS = 30;
export const WJ_TOTAL = (timing as any).total as number;
const SENT = (timing as any).sentences as { text: string; start: number; end: number; words: { w: string; t0: number; t1: number }[] }[];
const ST = SENT.map((s) => s.start);
const PI = Math.PI;

const mk = (name: string, base: string, o: any) => { if (!LOOKS[name]) LOOKS[name] = { ...(LOOKS as any)[base], ...o, toon: true }; };
const KH = { shirt: "#7a7248", shirtShade: "#524c2c", shirtHi: "#a8a06a", pattern: undefined };
mk("polA", "jo", { ...KH, hat: "cap", hatColor: "#7a7248", hatBand: "#4a4428" });
mk("polB", "raj", { ...KH, hat: undefined });
mk("polC", "ombud", { ...KH, shirt: "#6a6a48", hat: "cap", hatColor: "#6a6a48", hatBand: "#c8b868", glasses: true });
mk("polD", "max", { ...KH, hat: "cap", hatColor: "#7a7248", hatBand: "#4a4428", slick: false });
mk("boy", "kid", { shirt: "#d8c8a0", shirtShade: "#a8986c", shirtHi: "#f2e8c8", hat: undefined });
mk("irena", "lena", { shirt: "#5a7a8a", shirtShade: "#3a5260", shirtHi: "#86a8b8", glasses: false, pattern: undefined });
mk("vet", "gus", { shirt: "#4a5a7a", shirtShade: "#2e3a52", shirtHi: "#7a8aaa", hat: "slouch", hatColor: "#4a4a52", hatBand: "#2a2a30" });
mk("keeper", "honestC", { shirt: "#3a6a4a", shirtShade: "#244a32", shirtHi: "#6a9a7a", hat: "cap", hatColor: "#2a5a3a" });
mk("bronzeSol", "jo", { skin: "#c89a5a", skinShade: "#7a5428", hair: "#8a6430", hairHi: "#c8a060", shirt: "#a8782e", shirtShade: "#6a4818", shirtHi: "#e0b868", pants: "#8a6026", hat: "cap", hatColor: "#a8782e", hatBand: "#6a4818" });
mk("walker", "ben", { shirt: "#b04a3a", shirtShade: "#7a2a1e", shirtHi: "#d8806a", hat: undefined });

type Cam = { p: V3; l: V3; fov: number; roll?: number };
const lv = (a: number[], b: number[], k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] as V3;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x: number) => x * x * (3 - 2 * x);
const ez = (u: number) => { const k = clamp(u); return 0.55 * k + 0.45 * sm(k); };
const K = (l: [number, string][]): FaceKey[] => l.map(([t, e]) => ({ t, e }));
const TINT = "#fff0dc";
const ch = (id: string, look: string, t: number, p: V3, c: V3, seed: number, keys: FaceKey[], extra: Partial<React.ComponentProps<typeof Char>> = {}) =>
  <Char key={id} look={look} t={t} p={p} cam={c} scale={1.15} tint={TINT} seed={seed} face={facePerf(keys, t, seed)} {...extra} />;
const fc = (p: V3, c: V3) => Math.atan2(c[0] - p[0], c[2] - p[2]);

const O = { iran: 0, camp: 200, pier: 400, desk: 600, cass: 800, zoo: 1000, gard: 1200 };
let CUR: { c: string; fog: string; n: number; f: number } | null = null;
const bg = (c: string, fogc: string, n = 40, f = 160) => { CUR = { c, fog: fogc, n, f }; return null; };
type Shot = { id: string; at: number; off: number; cam: (u: number, t: number) => Cam; render: (t: number, c: V3) => React.ReactNode };

/* ---- scenes ---- */
const Rocks: React.FC<{ n: number; x0: number; x1: number; z0: number; z1: number; seed: number; h?: [number, number]; tint?: string }> = ({ n, x0, x1, z0, z1, seed, h = [0.3, 1.4], tint = "#c8b8a0" }) => { const r = rnd(seed); return <>{Array.from({ length: n }, (_, i) => <Tree key={i} name={["Rock_1", "Rock_2", "Rock_3"][i % 3]} h={h[0] + r() * (h[1] - h[0])} p={[x0 + r() * (x1 - x0), 0, z0 + r() * (z1 - z0)]} ry={r() * 6} tint={tint} />)}</>; };
const Scrub: React.FC<{ n: number; x0: number; x1: number; z0: number; z1: number; seed: number; tints: string[]; kind?: string; h?: [number, number] }> = ({ n, x0, x1, z0, z1, seed, tints, kind = "Bush_Large", h = [0.5, 1.2] }) => { const r = rnd(seed); return <>{Array.from({ length: n }, (_, i) => <Tree key={i} name={i % 4 === 3 ? "Grass_Large" : kind} h={h[0] + r() * (h[1] - h[0])} p={[x0 + r() * (x1 - x0), 0, z0 + r() * (z1 - z0)]} ry={r() * 6} tint={tints[i % tints.length]} />)}</>; };
const IranScene: React.FC<{ t: number }> = ({ t }) => (
  <>
    {bg("#ecc890", "#efd5a8", 30, 260)}<Env dusk={1} /><SkyDome sun={[180, 40, -700]} />
    <Land kind="iran" w={360} d={260} z0={-110} seg={170} />
    <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0.02, 0.5]} receiveShadow><planeGeometry args={[160, 5.4]} /><meshStandardMaterial map={sx6("sandFine", 30, 1)} color="#8a6a44" roughness={1} /></mesh>
    {[-0.9, 0.9].map((z) => <mesh key={z} rotation={[-PI / 2, 0, 0]} position={[0, 0.03, 0.5 + z]}><planeGeometry args={[160, 0.5]} /><meshStandardMaterial color="#6a4e30" roughness={1} /></mesh>)}
    <Rocks n={50} x0={-40} x1={40} z0={-34} z1={-4} seed={3} /><Rocks n={22} x0={-30} x1={30} z0={4} z1={18} seed={4} h={[0.2, 0.8]} />
    <Scrub n={60} x0={-45} x1={45} z0={-40} z1={-3} seed={5} tints={["#a89050", "#9a8448", "#b89c5c", "#8a7c44"]} /><Scrub n={30} x0={-30} x1={30} z0={4} z1={18} seed={6} tints={["#a89050", "#b89c5c"]} h={[0.4, 0.8]} />
    {/* a mud-brick hut and a stone wall beside the road */}
    <group position={[-9, 0, -7]}><Bx g={[4.2, 2.6, 3.4]} p={[0, 1.3, 0]} m={mat2("#c8a878", "sandFine")} /><Bx g={[4.5, 0.2, 3.7]} p={[0, 2.7, 0]} m={mat2("#a8845a", "sandFine")} /><Bx g={[0.9, 1.7, 0.1]} p={[0.8, 0.85, 1.73]} m={M("#3a2a1a", null, 0.9)} /><Bx g={[0.7, 0.6, 0.1]} p={[-1.1, 1.7, 1.73]} m={M("#1a1410", null, 0.9)} /></group>
    {Array.from({ length: 14 }, (_, i) => <mesh key={i} position={[-4 + i * 1.1, 0.35 + (i % 3) * 0.05, -8.6]} rotation={[0, (i % 5) * 0.1, 0]} castShadow><boxGeometry args={[1.0, 0.7 + (i % 3) * 0.1, 0.8]} /><meshStandardMaterial map={sx6("sandFine", 1, 1)} color={["#b8a888", "#a89878", "#c8b898"][i % 3]} roughness={1} /></mesh>)}
    <Ph id="wooden_barrels_01" p={[7, 0, -5]} h={1.0} /><Ph id="wooden_crate_01" p={[8.2, 0, -4.4]} h={0.8} r={0.4} />
    <directionalLight color="#ffd8a0" intensity={2.6} position={[-12, 14, 18]} castShadow /><hemisphereLight args={["#f6e8c8", "#8a7048", 0.8]} />
  </>
);
const mat2 = (c: string, tex: string) => M(c, sx6(tex, 1, 1), 0.95);
const CampScene: React.FC<{ t: number; wide?: boolean }> = ({ t }) => (
  <>
    {bg("#f0c898", "#f2d4ac", 30, 300)}<Env dusk={1} /><SkyDome sun={[-240, 30, -700]} />
    <Land kind="iran" w={400} d={260} z0={-110} seg={150} />
    <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow><planeGeometry args={[60, 40]} /><meshStandardMaterial map={sx6("sandFine", 12, 8)} bumpMap={sx6("sandFine", 12, 8)} bumpScale={0.6} color="#d8c08a" roughness={1} /></mesh>
    <Tent p={[-6.5, 0, -6]} ry={0.3} /><Tent p={[-1.5, 0, -9]} ry={-0.1} w={3.6} h={2.5} d={4.6} /><Tent p={[6, 0, -7]} ry={-0.35} />
    <Flag p={[3.2, 0, -3.6]} t={t} s={0.9} />
    <Ph id="wooden_military_crate" p={[-4, 0, -2.4]} h={0.55} r={0.2} /><Ph id="old_military_crate" p={[-3.4, 0, -2.2]} h={0.5} r={-0.4} /><Ph id="ammo_box" p={[-3.6, 0.55, -2.4]} h={0.3} r={0.6} /><Ph id="wooden_barrels_01" p={[7.5, 0, -2.5]} h={1.0} />
    <Sandbags p={[0, 0, -12.5]} n={9} />
    {/* campfire with logs, stones and a flickering flame */}
    <group position={[-2.6, 0, -0.4]}>{Array.from({ length: 8 }, (_, i) => <Tree key={i} name="Rock_1" h={0.22} p={[Math.cos(i * 0.785) * 0.55, 0, Math.sin(i * 0.785) * 0.55]} ry={i} tint="#a8a090" />)}{[0, 1, 2].map((i) => <Cy key={i} r={0.06} h={0.7} p={[0, 0.12, 0]} m={M("#4a3220", null, 0.9)} rot={[0.35, i * 2.1, PI / 2 - 0.35]} s={8} />)}<Glow p={[0, 0.45, 0]} s={1.6 + 0.3 * Math.sin(t * 11)} c="#ff9a3a" o={0.85} /><Glow p={[0, 0.7, 0]} s={0.8 + 0.2 * Math.sin(t * 13)} c="#ffe08a" o={0.9} /><pointLight color="#ff9a4a" intensity={22 + 6 * Math.sin(t * 12)} distance={9} decay={1.7} position={[0, 0.8, 0]} /></group>
    <Rocks n={30} x0={-30} x1={30} z0={-30} z1={-14} seed={9} /><Scrub n={40} x0={-30} x1={30} z0={-26} z1={-12} seed={10} tints={["#a89050", "#9a8448", "#b89c5c"]} />
    <directionalLight color="#ffd8a0" intensity={2.6} position={[-14, 12, 16]} castShadow /><hemisphereLight args={["#f6e8c8", "#8a7048", 0.8]} />
  </>
);
const DeskScene: React.FC<{ t: number; mark: number }> = ({ t, mark }) => (
  <>
    {bg("#ecc898", "#f0d4aa", 30, 260)}<Env dusk={1} /><SkyDome sun={[200, 30, -700]} />
    <Land kind="iran" w={300} d={200} z0={-90} seg={120} />
    <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow><planeGeometry args={[40, 30]} /><meshStandardMaterial map={sx6("sandFine", 8, 6)} color="#d4bc86" roughness={1} /></mesh>
    <Tent p={[-5, 0, -7]} ry={0.2} /><Tent p={[5.5, 0, -8]} ry={-0.3} /><Flag p={[3.6, 0, -3]} t={t} s={0.9} />
    <group position={[0, 0, 0]}><BigTable />
      <Paybook p={[0.1, 0.955, 0.25]} ry={0.05} />
      <mesh position={[0.17, 0.958 + 0.0, 0.33]} rotation={[-PI / 2, 0, -0.14]}><planeGeometry args={[0.26, 0.13]} /><meshStandardMaterial map={sx7("stampOk")} transparent opacity={mark} roughness={0.9} depthWrite={false} /></mesh>
      <Stamp p={[0.25, 0.955 + (1 - mark) * 0.25 * Math.abs(Math.sin(t * 2.2)), 0.52]} />
      <Cy r={0.008} h={0.16} p={[-0.2, 0.975, 0.4]} m={M("#1a1a2a", null, 0.4, undefined, 1, { metalness: 0.5 })} rot={[0, 0, PI / 2]} s={8} />
      <Ph id="desk_lamp_arm_01" p={[-1.2, 0.95, -0.4]} h={0.6} r={0.7} emissive={0.5} /><Ph id="binder_notebook" p={[-0.9, 0.95, 0.4]} h={0.05} r={0.3} />
    </group>
    <Ph id="wooden_crate_01" p={[-3.2, 0, -3]} h={0.8} r={0.3} /><Ph id="wooden_military_crate" p={[-2.5, 0, -3.5]} h={0.5} r={-0.2} /><Sandbags p={[0, 0, -11]} n={8} />
    <Rocks n={22} x0={-26} x1={26} z0={-30} z1={-14} seed={12} />
    <directionalLight color="#ffd8a0" intensity={2.6} position={[-12, 12, 14]} castShadow /><hemisphereLight args={["#f6e8c8", "#8a7048", 0.8]} />
  </>
);
const CassinoScene: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Env dusk={1} /><SkyDome sun={[-200, 14, -700]} />
    <Land kind="cassino" w={420} d={240} z0={-120} seg={170} />
    <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0.03, -2]} receiveShadow><planeGeometry args={[40, 20]} /><meshStandardMaterial map={sx6("sandFine", 8, 4)} color="#7a6e5a" roughness={1} /></mesh>
    <Abbey t={t} at={[0, landY("cassino", 0, -92) + 0.4, -92]} />
    <Smoke p={[-14, landY("cassino", -14, -90), -90]} t={t} s={1.6} n={14} color="#2a2420" /><Smoke p={[10, landY("cassino", 10, -90), -88]} t={t + 3} s={1.3} n={12} color="#3a2e28" /><Smoke p={[0, 1, -40]} t={t + 1.5} s={1.2} n={10} color="#3a322c" />
    <Flashes t={t} at={[[-30, landY("cassino", -30, -70) + 3, -70], [24, landY("cassino", 24, -64) + 3, -64], [4, landY("cassino", 4, -55) + 3, -55]]} />
    <Rocks n={70} x0={-40} x1={40} z0={-40} z1={-8} seed={14} h={[0.4, 2.2]} tint="#9a8e7c" /><Rocks n={26} x0={-18} x1={18} z0={2} z1={14} seed={15} h={[0.2, 0.8]} tint="#9a8e7c" />
    <Scrub n={40} x0={-40} x1={40} z0={-40} z1={-6} seed={16} tints={["#6a5c34", "#58502c", "#7a6a3c"]} />
    <Sandbags p={[-9, 0, -6]} n={7} ry={0.4} /><Sandbags p={[9, 0, -8]} n={6} ry={-0.5} />
    {Array.from({ length: 5 }, (_, i) => <Ph key={i} id={i % 2 ? "wooden_military_crate" : "ammo_box"} p={[-6 + i * 0.1, i * 0.3, 4]} h={0.4} r={i * 0.3} />)}
    <directionalLight color="#ffc080" intensity={2.6} position={[-16, 10, 14]} /><hemisphereLight args={["#c8b8b4", "#6a5a52", 2.6]} /><directionalLight color="#8aa0d0" intensity={1.0} position={[10, 14, 10]} />
  </>
);
const ZooScene: React.FC<{ t: number }> = ({ t }) => (
  <>
    {bg("#b8c4cc", "#c8d0d6", 24, 220)}<Env />
    <Land kind="scotland" w={360} d={220} z0={-100} seg={140} />
    <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow><planeGeometry args={[60, 40]} /><meshStandardMaterial map={sx7("moss", 14, 10)} color="#7a9a5a" roughness={1} /></mesh>
    <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0.03, 7.4]}><planeGeometry args={[60, 3.2]} /><meshStandardMaterial map={sx6("sandFine", 20, 2)} color="#a89c84" roughness={1} /></mesh>
    <Rocks n={14} x0={-9} x1={9} z0={-9} z1={3.6} seed={20} h={[0.5, 2.0]} tint="#a8a498" />
    <Scrub n={36} x0={-14} x1={14} z0={-12} z1={3} seed={21} tints={["#6a8a4a", "#58733c", "#7a9a52"]} h={[0.5, 1.1]} />
    {Array.from({ length: 10 }, (_, i) => <Tree key={i} name={["BirchTree_1", "NormalTree_1", "PineTree_1"][i % 3]} h={6 + (i % 4)} p={[-24 + i * 5.2, landY("scotland", -24 + i * 5.2, -16) - 0.2, -16 - (i % 3) * 2]} ry={i} tint={["#6a8a4a", "#7a9a52", "#5a7a40"][i % 3]} />)}
    {/* wooden rail fence along the front of the enclosure */}
    {Array.from({ length: 13 }, (_, i) => <group key={i} position={[-9.6 + i * 1.6, 0, 4.6]}><Bx g={[0.14, 1.3, 0.14]} p={[0, 0.65, 0]} m={surf("weathered_planks", 1, 2, "#a89c84", 0.9)} />{i < 12 ? <><Bx g={[1.62, 0.1, 0.07]} p={[0.8, 1.1, 0]} m={surf("weathered_planks", 2, 1, "#a89c84", 0.9)} /><Bx g={[1.62, 0.1, 0.07]} p={[0.8, 0.7, 0]} m={surf("weathered_planks", 2, 1, "#a89c84", 0.9)} /><Bx g={[1.62, 0.1, 0.07]} p={[0.8, 0.32, 0]} m={surf("weathered_planks", 2, 1, "#a89c84", 0.9)} /></> : null}</group>)}
    <Ph id="street_lamp_01" p={[-4, 0, 8.4]} h={4.2} /><Ph id="painted_wooden_bench" p={[4.5, 0, 9.2]} h={0.9} r={PI} />
    <directionalLight color="#fff0d8" intensity={1.9} position={[8, 14, 10]} castShadow /><hemisphereLight args={["#dde6f0", "#6a7a5a", 0.9]} />
  </>
);
const GardenScene: React.FC<{ t: number; cam: V3 }> = ({ t, cam }) => (
  <>
    <Env /><SkyDome sun={[200, 60, -700]} />
    <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0, -20]} receiveShadow><planeGeometry args={[300, 160]} /><meshStandardMaterial map={sx7("moss", 50, 25)} color="#78a05a" roughness={1} /></mesh>
    <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0.02, 4]}><planeGeometry args={[40, 3.4]} /><meshStandardMaterial map={sx6("sandFine", 20, 2)} color="#b4a890" roughness={1} /></mesh>
    <mesh rotation={[-PI / 2, 0, 0]} position={[2, 0.02, -8]}><planeGeometry args={[3.2, 40]} /><meshStandardMaterial map={sx6("sandFine", 2, 14)} color="#b4a890" roughness={1} /></mesh>
    <CastleRock at={[0, 0, -78]} s={1.5} />
    {Array.from({ length: 16 }, (_, i) => <Tree key={i} name={["BirchTree_1", "MapleTree_1", "NormalTree_2", "PineTree_2"][i % 4]} h={7 + (i % 5)} p={[-34 + i * 4.6, 0, -16 - (i % 4) * 4]} ry={i} tint={["#7a9a52", "#c88a3a", "#6a8a4a", "#d8a04a"][i % 4]} />)}
    {Array.from({ length: 30 }, (_, i) => <Tree key={`f${i}`} name={["Flower_3_Clump", "Flower_4_Clump"][i % 2]} h={0.5} p={[-12 + (i % 15) * 1.7, 0, -1.6 - Math.floor(i / 15) * 1.4]} ry={i} tint={["#e0607a", "#f2d060", "#f2f2f2", "#9a6ad8", "#e8884a"][i % 5]} />)}
    <Scrub n={30} x0={-20} x1={20} z0={-14} z1={-4} seed={30} tints={["#6a8a4a", "#58733c"]} h={[0.6, 1.3]} />
    <Ph id="painted_wooden_bench" p={[-5, 0, 3]} h={0.9} r={0.2} /><Ph id="street_lamp_02" p={[6, 0, 1.6]} h={4.2} />
    <Statue t={t} cam={cam} />
    <directionalLight color="#fff0d8" intensity={2.0} position={[10, 14, 12]} castShadow /><hemisphereLight args={["#e0e8f2", "#6a7a5a", 0.95]} />
  </>
);
const wrapTent = (el: React.ReactNode) => el;

const SHOTS: Shot[] = [
  { id: "hook", at: 0, off: O.camp, cam: (u) => ({ p: lv([-1.4, 1.4, 5.8], [-0.7, 1.3, 5.0], ez(u)), l: [0, 1.15, 0], fov: 42 }), render: (t, c) => { const p: V3 = [0, 0, 0]; return <><CampScene t={t} /><Bear t={t} p={p} ry={fc(p, c)} up={1} arms="salute" cap mood="happy" seed={2} />{ch("polC", "polC", t, [2.7, 0, -0.6], c, 11, K([[0, "proud"]]), { pose: "salute" })}{ch("polA", "polA", t, [-2.7, 0, -1.4], c, 12, K([[0, "smile"]]), { pose: "salute" })}{ch("polB", "polB", t, [4.4, 0, -2.4], c, 13, K([[0, "smile"]]), { pose: "salute" })}</>; } },
  { id: "road", at: ST[1], off: O.iran, cam: (u) => ({ p: lv([-3.6, 1.5, 6.6], [-1.6, 1.4, 5.2], ez(u)), l: [0.2, 1.0, 0], fov: 44 }), render: (t, c) => <><IranScene t={t} />{ch("boy", "boy", t, [0.4, 0, 0], c, 21, K([[0, "shy"]]), { scale: 0.85 })}<Sack p={[1.15, 0, 0.1]} ry={0.4} /><Bear t={t} p={[1.15, 0.3, 0.1]} cub sit mood="surprised" ry={fc([1.15, 0, 0.1], c)} seed={5} shadow={false} />{ch("polA", "polA", t, [-2.1, 0, -0.5], c, 22, K([[0, "curious"]]))}{ch("polB", "polB", t, [-3.5, 0, -1.3], c, 23, K([[0, "smile"]]))}</> },
  { id: "cub", at: ST[1] + 3.6, off: O.iran, cam: (u) => ({ p: lv([1.3, 0.95, 2.5], [1.0, 0.85, 2.0], ez(u)), l: [1.15, 0.7, 0.1], fov: 34 }), render: (t, c) => <><IranScene t={t} />{ch("boy", "boy", t, [0.35, 0, -0.5], c, 21, K([[0, "shy"]]), { scale: 0.85 })}<Sack p={[1.15, 0, 0.1]} ry={0.4} /><Bear t={t} p={[1.15, 0.3, 0.1]} cub sit mood="surprised" ry={fc([1.15, 0, 0.1], c)} seed={5} shadow={false} /></> },
  { id: "mother", at: ST[2], off: O.iran, cam: (u) => ({ p: lv([-0.4, 1.5, 4.6], [0.4, 1.4, 4.0], ez(u)), l: [0, 1.15, 0], fov: 44 }), render: (t, c) => <><IranScene t={t} />{ch("irena", "irena", t, [0, 0, 0], c, 24, K([[0, "tender"]]), { pose: "hold" })}<Bear t={t} p={[0.05, 0.96, 0.48]} cub sit mood="sleepy" ry={fc([0, 0, 0.5], c)} seed={5} shadow={false} />{ch("polA", "polA", t, [-2.0, 0, -0.6], c, 22, K([[0, "worried"]]))}{ch("polC", "polC", t, [2.4, 0, -0.9], c, 25, K([[0, "worried"], [ST[2] + 2.0, "tender"]]))}</> },
  { id: "milk", at: ST[3], off: O.camp, cam: (u) => ({ p: lv([0.9, 0.95, 2.6], [0.2, 0.85, 2.0], ez(u)), l: [0, 0.55, 0], fov: 36 }), render: (t, c) => <><CampScene t={t} /><Ph id="wooden_crate_01" p={[0, 0, 0]} h={0.45} r={0.2} /><Bear t={t} p={[0, 0.45, 0]} cub sit arms="paws" mood="happy" ry={fc([0, 0, 0], c) - 0.2} seed={5} shadow={false} holding={<Bottle p={[0.06, 0.12, 0.2]} rot={[0.9, 0, 0]} s={1.8} kind="vodka" />} />{ch("irena", "irena", t, [-1.4, 0, 0.5], c, 24, K([[0, "tender"], [ST[3] + 3, "smile"]]), { pose: "hold" })}</> },
  { id: "beer", at: ST[4], off: O.camp, cam: (u) => ({ p: lv([2.6, 1.5, 4.8], [1.4, 1.4, 4.2], ez(u)), l: [0, 1.1, 0], fov: 44 }), render: (t, c) => { const p: V3 = [0, 0, 0]; return <><CampScene t={t} /><Bear t={t} p={p} scale={0.8} ry={fc(p, c)} up={1} arms="drink" mood="happy" seed={6} holding={<Bottle p={[0, 0.1, 0.1]} rot={[-0.5, 0, 0]} s={1.5} kind="beer" />} />{ch("polA", "polA", t, [-2.5, 0, -0.4], c, 12, K([[0, "laugh"]]), { pose: "cheer" })}{ch("polB", "polB", t, [2.8, 0, -1.2], c, 13, K([[0, "laugh"]]), { pose: "cheer" })}</>; } },
  { id: "nopets", at: ST[5], off: O.pier, cam: (u) => ({ p: lv([0.8, 1.6, 8.5], [0.2, 1.5, 7.4], ez(u)), l: [0.3, 1.3, 0], fov: 46 }), render: (t, c) => <><Pier t={t} /><SignPost p={[-1.6, 0, 0]} tex="signNoPets" ry={0.15} />{ch("polC", "polC", t, [1.4, 0, 0.2], c, 31, K([[0, "stern"]]), { pose: "shake" })}{ch("polA", "polA", t, [-3.6, 0, -4.4], c, 12, K([[0, "worried"]]))}<Bear t={t} p={[3.4, 0, -4]} ry={fc([3.4, 0, -4], c)} up={1} cap mood="sleepy" seed={2} />{ch("polB", "polB", t, [5.4, 0, -4.6], c, 13, K([[0, "worried"]]))}</> },
  { id: "paybook", at: ST[6], off: O.desk, cam: (u) => ({ p: lv([0.4, 1.9, 1.5], [0.2, 1.55, 1.1], ez(u)), l: [0.15, 0.96, 0.3], fov: 42 }), render: (t) => { const mark = clamp((t - ST[6] - 1.3) / 0.25); return <DeskScene t={t} mark={mark} />; } },
  { id: "board", at: ST[6] + 3.4, off: O.pier, cam: (u) => ({ p: lv([-3.2, 1.7, 9.0], [-1.8, 1.6, 7.6], ez(u)), l: [0, 1.5, 0], fov: 50 }), render: (t, c) => { const x = clamp((t - ST[6] - 3.4) / 2.0); return <><Pier t={t} /><Bear t={t} p={[3.2 - x * 2.2, 0, -x * 0.0 - 1]} ry={fc([3, 0, -1], c) - 0.6} up={0.1} cap mood="happy" seed={2} walk={(t * 0.8) % 1} />{ch("polA", "polA", t, [5.0, 0, -2.2], c, 12, K([[0, "smile"]]))}{ch("polB", "polB", t, [-1.0, 0, -3.8], c, 13, K([[0, "smile"]]))}{ch("polD", "polD", t, [1.6, 0, 3.0], c, 14, K([[0, "smile"]]))}</>; } },
  { id: "abbey", at: ST[7], off: O.cass, cam: (u) => ({ p: lv([0, 2.6, 12], [0.6, 3.2, 8], ez(u)), l: [0, 34, -92], fov: 52 }), render: (t) => <CassinoScene t={t} /> },
  { id: "carry", at: ST[7] + 2.8, off: O.cass, cam: (u) => ({ p: lv([1.4, 1.4, 7.5], [0.6, 1.3, 6.2], ez(u)), l: [0, 1.2, 0], fov: 48 }), render: (t, c) => { const w = (t * 0.7) % 1; const p: V3 = [0, 0, 0]; return <><CassinoScene t={t} /><Bear t={t} p={p} ry={fc(p, c)} up={1} arms="carry" mood="calm" seed={2} holding={<group position={[0, -0.32, 0.05]}><Ph id="wooden_military_crate" h={0.42} /></group>} />{ch("polA", "polA", t, [-1.9, 0, -2.6], c, 12, K([[0, "determined"]]), { pose: "walk", handR: <Bx g={[0.4, 0.26, 0.3]} p={[0, -0.1, 0.1]} m={M("#5a4228", null, 0.8)} /> })}{ch("polB", "polB", t, [1.8, 0, -4.4], c, 13, K([[0, "determined"]]), { pose: "walk", handR: <Bx g={[0.4, 0.26, 0.3]} p={[0, -0.1, 0.1]} m={M("#5a4228", null, 0.8)} /> })}{ch("polD", "polD", t, [-1.4, 0, -6.2], c, 14, K([[0, "determined"]]), { pose: "walk" })}</>; } },
  { id: "corporal", at: ST[8], off: O.camp, cam: (u) => ({ p: lv([-3.0, 1.5, 5.4], [-2.2, 1.45, 4.6], ez(u)), l: [0.3, 1.3, 0], fov: 44 }), render: (t, c) => { const p: V3 = [0.6, 0, 0]; return <><CampScene t={t} /><Bear t={t} p={p} ry={fc(p, c) + 0.5} up={1} arms="down" cap chevrons mood="happy" seed={2} />{ch("polC", "polC", t, [-1.5, 0, 0.2], c, 11, K([[0, "proud"]]), { pose: "salute" })}{ch("polA", "polA", t, [3.2, 0, -1.4], c, 12, K([[0, "smile"]]), { pose: "salute" })}</>; } },
  { id: "badge", at: ST[8] + 2.5, off: O.camp, cam: (u) => ({ p: lv([0.4, 3.1, 4.6], [1.2, 3.0, 3.6], ez(u)), l: [0.9, 2.7, 0], fov: 40 }), render: (t) => <><CampScene t={t} /></> },
  { id: "zoo", at: ST[9], off: O.zoo, cam: (u) => ({ p: lv([-4.5, 1.7, 11], [-3.4, 1.6, 10], ez(u)), l: [0.4, 1.0, 0], fov: 46 }), render: (t, c) => { const p: V3 = [1.0, 0, 0]; return <><ZooScene t={t} /><Bear t={t} p={p} ry={fc(p, c)} sit up={0.0} mood="calm" seed={2} />{ch("vet", "vet", t, [-3.2, 0, 6.6], c, 41, K([[0, "tender"], [ST[9] + 2.5, "smile"]]))}{ch("keeper", "keeper", t, [3.8, 0, -1.4], c, 42, K([[0, "smile"]]))}</>; } },
  { id: "polish", at: ST[10], off: O.zoo, cam: (u) => ({ p: lv([1.0, 1.35, 5.2], [0.4, 1.3, 4.6], ez(u)), l: [-0.3, 1.1, 1.8], fov: 40 }), render: (t, c) => { const p: V3 = [0.6, 0, 0.6]; return <><ZooScene t={t} /><Bear t={t} p={p} ry={-0.9} up={0.7} arms="wave" mood="happy" seed={2} />{ch("vet", "vet", t, [-1.6, 0, 3.6], c, 41, K([[0, "tender"], [ST[10] + 1.2, "smile"]]), { pose: "point" })}</>; } },
  { id: "statue", at: ST[11], off: O.gard, cam: (u) => ({ p: lv([4.2, 0.9, 7.6], [2.6, 1.1, 6.0], ez(u)), l: [0, 2.0, 0], fov: 50 }), render: (t, c) => <GardenScene t={t} cam={c} /> },
  { id: "end", at: ST[12], off: O.gard, cam: (u) => ({ p: lv([2.6, 1.1, 6.0], [-7, 6.0, 17], ez(u) * ez(u)), l: lv([0, 1.8, 0], [0, 14, -60], ez(u) * ez(u)), fov: 50 }), render: (t, c) => <><GardenScene t={t} cam={c} />{ch("walker", "walker", t, [-6 + ((t * 0.5) % 12), 0, 3.6], c, 51, K([[0, "smile"]]), { pose: "walk" })}</> },
];
const shotIdx = (t: number) => { let k = 0; for (let i = 0; i < SHOTS.length; i++) if (t >= SHOTS[i].at) k = i; return k; };
const Rig: React.FC<{ p: number[]; l: number[]; fov: number; roll: number }> = ({ p, l, fov, roll }) => { const c = useThree((s) => s.camera) as THREE.PerspectiveCamera; useLayoutEffect(() => { c.fov = fov; c.near = 0.08; c.far = 1800; c.updateProjectionMatrix(); c.position.set(p[0], p[1], p[2]); c.up.set(0, 1, 0); c.lookAt(l[0], l[1], l[2]); c.rotateZ(roll); c.updateMatrixWorld(); }); return null; };
const chunks = (() => { const out: { t0: number; t1: number; words: { w: string; t0: number }[] }[] = []; SENT.forEach((s) => { let cur: { w: string; t0: number; t1: number }[] = []; s.words.forEach((w, i) => { cur.push(w); const end = /[.,!?:]$/.test(w.w) || cur.length >= 3 || i === s.words.length - 1; if (end) { out.push({ t0: cur[0].t0, t1: w.t1, words: cur.map((c) => ({ w: c.w, t0: c.t0 })) }); cur = []; } }); }); return out; })();
const Captions: React.FC<{ t: number }> = ({ t }) => {
  let ci = -1; for (let i = 0; i < chunks.length; i++) if (chunks[i].t0 <= t + 0.02) ci = i;
  if (ci < 0) return null; const c = chunks[ci]; const nxt = chunks[ci + 1]; if (t > c.t1 + 0.28 && !(nxt && nxt.t0 - c.t1 < 0.1)) return null;
  const cur = c.words.reduce((a, w, i) => (w.t0 <= t + 0.02 ? i : a), 0);
  return (
    <div style={{ position: "absolute", left: 40, right: 40, bottom: 330, display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: 26, textAlign: "center", fontFamily: "'Lilita One', sans-serif", fontSize: 88, lineHeight: 1.05, color: "#fff", WebkitTextStroke: "11px #1a1014", paintOrder: "stroke fill", textShadow: "0 8px 0 rgba(0,0,0,.4)" }}>
      {c.words.map((w, i) => <span key={i} style={{ display: "inline-block", whiteSpace: "pre", transformOrigin: "50% 80%", color: i === cur ? "#ffd84a" : "#fff", transform: i === cur ? `scale(${1 + 0.1 * Math.max(0, 1 - (t - w.t0) / 0.18)})` : "none" }}>{w.w.replace(/[“”"]/g, "")}</span>)}
    </div>
  );
};
const PH_IDS = ["wooden_crate_01", "wooden_crate_02", "wooden_military_crate", "old_military_crate", "ammo_box", "wooden_barrels_01", "desk_lamp_arm_01", "binder_notebook", "street_lamp_01", "street_lamp_02", "painted_wooden_bench", "hand_truck"];
export const useAssets = () => {
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("assets"); Promise.all([loadFonts(), loadModels(), loadSurfaces(["weathered_brown_planks", "weathered_planks", "stone_brick_wall_001", "rustic_stone_wall_02", "granite_tile", "dark_wood"]), loadPh(PH_IDS)]).then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  return ok;
};
const SND = (cat: string, i: number, at: number, vol: number) => <Sequence key={`${cat}${i}${at}`} from={Math.max(0, Math.round(at * FPS))} layout="none"><Audio src={staticFile(sfx(cat, i))} volume={vol} /></Sequence>;
export const WojtekVideo: React.FC = () => {
  OUT.k = 1.35;
  const f = useCurrentFrame(); const { width, height } = useVideoConfig(); const t = f / FPS; const ok = useAssets();
  if (!ok) return <AbsoluteFill style={{ background: "#2a1c14" }} />;
  const si = shotIdx(t); const S = SHOTS[si]; const d = (SHOTS[si + 1]?.at ?? WJ_TOTAL) - S.at; const s = t - S.at; const u = clamp(s / d);
  const cam = S.cam(u, t); const ox = S.off; const jit = (a: number) => Math.sin(t * 0.9 + a) * 0.01;
  const p: V3 = [cam.p[0] + ox + jit(0), cam.p[1] + jit(1), cam.p[2] + jit(2)]; const l: V3 = [cam.l[0] + ox, cam.l[1] + jit(3) * 0.5, cam.l[2]];
  const focus = new THREE.Vector3(...p).distanceTo(new THREE.Vector3(...l)); const local: V3 = [p[0] - ox, p[1], p[2]];
  const content = S.render(t, local);
  const BGS: Record<number, { c: string; fog: string; n: number; f: number }> = { [O.iran]: { c: "#ecc890", fog: "#efd5a8", n: 30, f: 260 }, [O.camp]: { c: "#f0c898", fog: "#f2d4ac", n: 30, f: 300 }, [O.desk]: { c: "#ecc898", fog: "#f0d4aa", n: 30, f: 260 }, [O.pier]: { c: "#c8d8e4", fog: "#d4dee6", n: 40, f: 300 }, [O.cass]: { c: "#6a5262", fog: "#7a5a60", n: 16, f: 260 }, [O.zoo]: { c: "#b8c4cc", fog: "#c8d0d6", n: 24, f: 220 }, [O.gard]: { c: "#c8d4e0", fog: "#d4dce6", n: 30, f: 360 } };
  const B = BGS[S.off];
  const duck = (fr: number) => { const tt = fr / FPS; for (const x of SENT) if (tt > x.start - 0.25 && tt < x.end + 0.35) return 0.05; return 0.1; };
  const zone = (tt: number) => SHOTS[shotIdx(tt)].off;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: cam.fov, position: p }} gl={{ antialias: true }}>
        <Rig p={p} l={l} fov={cam.fov} roll={(cam.roll ?? 0) + Math.sin(t * 0.6) * 0.004} />
        <color attach="background" args={[B ? B.c : "#000"]} />{B ? <fog attach="fog" args={[B.fog, B.n, B.f]} /> : null}
        <ShotAge.Provider value={s}><group position={[ox, 0, 0]} key={S.id}>{content}</group></ShotAge.Provider>
        <PostFX focus={Math.min(focus, 60)} range={Math.max(2.0, focus * 0.7)} bokeh={1.6} frame={f} grain={0.16} contrast={0.14} sat={0.14} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0) 52%, rgba(10,6,4,.45) 100%)" }} />
      <Captions t={t} />
      <Audio src={staticFile("wojtek/narration.wav")} volume={1} />
      <Audio src={staticFile("music_cc0/field_of_dreams.mp3")} volume={duck} loop />
      <Audio src={staticFile(sfx("wind_howl", 0))} volume={(fr) => { const o = zone(fr / FPS); return o === O.iran || o === O.camp || o === O.desk ? 0.1 : 0; }} loop />
      <Audio src={staticFile(sfx("fire_crackle", 0))} volume={(fr) => (zone(fr / FPS) === O.camp ? 0.22 : 0)} loop />
      <Audio src={staticFile(sfx("sea_waves", 0))} volume={(fr) => (zone(fr / FPS) === O.pier ? 0.3 : 0)} loop />
      <Audio src={staticFile(sfx("rain_loop", 0))} volume={(fr) => { const o = zone(fr / FPS); return o === O.zoo || o === O.gard ? 0.06 : 0; }} loop />
      <Audio src={staticFile("japan/real_sfx/birds_morning_874864.mp3")} volume={(fr) => { const o = zone(fr / FPS); return o === O.iran || o === O.gard ? 0.14 : 0; }} loop />
      <Audio src={staticFile(sfx("rumble_earthquake", 0))} volume={(fr) => (zone(fr / FPS) === O.cass ? 0.3 : 0)} loop />
      {SHOTS.slice(1).map((x, i) => SND("whoosh", i % 6, x.at - 0.1, 0.15))}
      {SND("boom_hit_cinematic", 0, ST[7] + 0.2, 0.3)}{SND("explosion", 0, ST[7] + 1.4, 0.18)}{SND("explosion", 1, ST[7] + 3.8, 0.16)}{SND("metal_clang_soft", 0, ST[6] + 1.5, 0.3)}{SND("paper_page", 0, ST[6] + 0.2, 0.3)}
      {SND("ship_horn", 0, ST[5] + 0.3, 0.16)}{SND("laugh_giggle_crowd", 0, ST[4] + 1.0, 0.12)}{SND("pop_click_ui", 0, ST[3] + 1, 0.25)}{SND("cloth_rustle", 0, ST[1] + 3.6, 0.3)}
      {SND("chime_bell_small", 0, ST[8] + 2.6, 0.22)}{SND("bell_temple", 0, ST[11] + 0.4, 0.22)}{SND("sparkle_magic", 0, ST[12] + 3.0, 0.12)}
    </AbsoluteFill>
  );
};
export const WojtekThumb: React.FC = () => {
  OUT.k = 1.35; const { width, height } = useVideoConfig(); const ok = useAssets();
  if (!ok) return <AbsoluteFill style={{ background: "#2a1c14" }} />;
  const t = 1; const p: V3 = [-1.2, 1.35, 4.6]; const l: V3 = [0, 1.25, 0]; const c = p;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: 40, position: p }} gl={{ antialias: true }}>
        <Rig p={p} l={l} fov={40} roll={0} />
        <CampScene t={t} /><Bear t={t} p={[0, 0, 0]} ry={fc([0, 0, 0], c)} up={1} arms="salute" cap mood="happy" seed={2} />
        <PostFX focus={4.8} range={4} bokeh={1.3} frame={0} grain={0.14} contrast={0.14} sat={0.16} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
