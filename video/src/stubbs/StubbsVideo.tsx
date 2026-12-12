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
import { Char, ShotAge, Bx, Cy, Sp, Glow, M, type V3 } from "../eiffel/kit";
import { facePerf, type FaceKey } from "../full/face";
import { sfx } from "../sfx";
import { Tree } from "../tama/world";
import { rnd } from "../eiffel/tex";
import { loadSurfaces, surf } from "../mincemeat/tx6";
import { RealCat as Cat, loadCats } from "./realcat";
import { Town, StoreInside, Kitchen, VetRoom, Truck, Letters, WineGlass, STUB_TEX, STUB_PH } from "./world";
import { sx8 } from "./tx8";
import { LAND_TEX } from "../wojtek/world";
import timing from "./timing.json";

export const FPS = 30;
export const ST_TOTAL = (timing as any).total as number;
const SENT = (timing as any).sentences as { text: string; start: number; end: number; words: { w: string; t0: number; t1: number }[] }[];
const ST = SENT.map((s) => s.start);
const PI = Math.PI;

const mk = (name: string, base: string, o: any) => { if (!LOOKS[name]) LOOKS[name] = { ...(LOOKS as any)[base], ...o, toon: true }; };
mk("tourA", "ben", { shirt: "#2a7ab8", shirtShade: "#1a5080", shirtHi: "#5aa0d8", hat: "cap", hatColor: "#c8402a", hatBand: "#7a2210" });
mk("tourB", "lena", { shirt: "#e0a030", shirtShade: "#a87018", shirtHi: "#f6cc68", glasses: true });
mk("tourC", "gus", { shirt: "#58a058", shirtShade: "#36703a", shirtHi: "#88c888", hat: "slouch", hatColor: "#6a5a3a", hatBand: "#3a2a1a" });
mk("tourD", "raj", { shirt: "#b04a7a", shirtShade: "#7a2a50", shirtHi: "#d880a8" });
mk("mgr", "pia", { shirt: "#c04a3a", shirtShade: "#8a2a20", shirtHi: "#e88070", apron: "#f2ead4" });
mk("teenA", "teen", { shirt: "#3a3a58", shirtShade: "#22223a", shirtHi: "#6a6a90", hat: "cap", hatColor: "#222", hatBand: "#111" });
mk("teenB", "max", { shirt: "#d8d040", shirtShade: "#a09a20", shirtHi: "#f2ee80" });
mk("vet", "honestC", { shirt: "#f2f2ee", shirtShade: "#c8c8c8", shirtHi: "#ffffff", glasses: true });
mk("voterA", "granny", { shirt: "#7a5aa0", shirtShade: "#4a3470", shirtHi: "#a888c8" });
mk("voterB", "ned", { shirt: "#8a6a3a", shirtShade: "#5a4220", shirtHi: "#b89a62", hat: "bowler", hatColor: "#4a3a2a", hatBand: "#2a1a10" });
mk("voterC", "ivy", { shirt: "#3a9a8a", shirtShade: "#1c6a5a", shirtHi: "#6ac8b8" });
mk("kidT", "kid", { shirt: "#e05a3a", shirtShade: "#a03018", shirtHi: "#f09070" });

type Cam = { p: V3; l: V3; fov: number; roll?: number };
const lv = (a: number[], b: number[], k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] as V3;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x: number) => x * x * (3 - 2 * x);
const ez = (u: number) => { const k = clamp(u); return 0.55 * k + 0.45 * sm(k); };
const K = (l: [number, string][]): FaceKey[] => l.map(([t, e]) => ({ t, e }));
const TINT = "#fff0dc";
const PALETTE: Record<string, string[]> = { happy: ["happy", "grin", "smile", "laugh"], grin: ["grin", "laugh", "happy", "smug"], smile: ["smile", "happy", "hopeful", "smug"], worried: ["worried", "nervous", "sad", "hopeful"], shock: ["shock", "panic", "nervous", "worried"], relieved: ["relieved", "happy", "smile"], determined: ["determined", "smug", "angry"], sad: ["sad", "worried", "relieved"], embarrassed: ["embarrassed", "nervous", "smile"], laugh: ["laugh", "grin", "happy"] };
/** expressions never sit still: a new face every ~1.1-2 s, different for every person */
const alive = (keys: FaceKey[], seed: number): FaceKey[] => {
  if (keys.length > 1) return keys; const base = keys[0].e; const pal = PALETTE[base] ?? [base, "smile", "deadpan"]; const out: FaceKey[] = []; let tt = 0; let i = 0; const r = rnd(seed * 13 + 5);
  while (tt < 90) { out.push({ t: tt, e: i % 2 === 0 ? base : pal[Math.floor(r() * pal.length)] }); tt += 0.9 + r() * 1.1; i++; }
  return out;
};
const ch = (id: string, look: string, t: number, p: V3, c: V3, seed: number, keys: FaceKey[], extra: Partial<React.ComponentProps<typeof Char>> = {}) =>
  <Char key={id} look={look} t={t} p={[p[0] + 0.03 * Math.sin(t * 1.3 + seed), p[1] + 0.05, p[2]]} cam={c} scale={1.12 * (1 + 0.014 * Math.sin(t * 2.6 + seed * 1.7))} tint={TINT} seed={seed} face={facePerf(alive(keys, seed), t, seed)} {...extra} />;
const fc = (p: V3, c: V3) => Math.atan2(c[0] - p[0], c[2] - p[2]);
const O = { town: 0, store: 22, kit: 44, vet: 66 };
const OY = (o: number) => (o === 0 ? 0 : 120);
const PODIUM: V3 = [0, 0.28, 1.8];
/** a landing pose: where the camera ends up when a push "lands" on a subject (h = subject height, frac = how much of the frame height it fills) */
const FP = (subj: V3, h: number, az: number, el: number, frac = 0.4, fov = 40): Cam => {
  const dist = h / frac / (2 * Math.tan((fov * PI) / 360)); const ce = Math.cos(el);
  return { p: [subj[0] + Math.sin(az) * dist * ce, subj[1] + Math.sin(el) * dist, subj[2] + Math.cos(az) * dist * ce] as V3, l: [subj[0], subj[1] + h * 0.05, subj[2]] as V3, fov };
};
const mixCam = (a: Cam, b: Cam, k: number): Cam => ({ p: lv(a.p, b.p, k), l: lv(a.l, b.l, k), fov: a.fov + (b.fov - a.fov) * k });
const creep = (c: Cam, k: number): Cam => ({ p: [c.l[0] + (c.p[0] - c.l[0]) * (1 - k), c.l[1] + (c.p[1] - c.l[1]) * (1 - k), c.l[2] + (c.p[2] - c.l[2]) * (1 - k)] as V3, l: c.l, fov: c.fov });
const approach = (c: Cam): Cam => { const dx = c.p[0] - c.l[0], dz = c.p[2] - c.l[2]; const co = Math.cos(-0.14), si = Math.sin(-0.14); return { p: [c.l[0] + (dx * co - dz * si) * 1.28, c.l[1] + (c.p[1] - c.l[1]) * 1.1, c.l[2] + (dx * si + dz * co) * 1.28] as V3, l: c.l, fov: c.fov }; };
const MOVE = 0.7; const CREEP = 0.08;
/** move, land, hold: each pose is reached by one eased move (smootherstep) over the first part of its slot, then the camera holds with a slow creep */
const camFromPoses = (poses: Cam[], start: Cam) => (u: number): Cam => {
  const k = poses.length; const x = clamp(u) * k; const i = Math.min(k - 1, Math.floor(x)); const loc = x - i;
  const from = i === 0 ? start : creep(poses[i - 1], CREEP); const to = poses[i];
  if (loc < MOVE) { const q = loc / MOVE; const e = q * q * q * (q * (6 * q - 15) + 10); return mixCam(from, to, e); }
  return creep(to, CREEP * ((loc - MOVE) / (1 - MOVE)));
};
type Shot = { id: string; at: number; off: number; cam: (u: number, t: number) => Cam; render: (t: number, c: V3) => React.ReactNode; poses?: Cam[]; keep?: boolean };

/* ---- shared pieces ---- */
const SP: V3 = [0, 0, 6.6];
const Podium: React.FC<{ t: number; c: V3; lie?: boolean; mood?: any; look?: number; sash?: boolean; bandage?: boolean; at?: V3 }> = ({ t, c, lie, mood = "happy", look = 0, sash = true, bandage, at = PODIUM }) => (
  <group>
    <Ph id="wooden_crate_02" p={at} h={0.55} r={0.1} />
    <Cy r={0.27} h={0.05} p={[at[0], at[1] + 0.575, at[2]]} m={M("#b02a26", null, 0.9)} s={28} />
    <Cat t={t} p={[at[0], at[1] + 0.6, at[2]]} ry={fc(at, c) + look} scale={1.75} pose={lie ? "lie" : "sit"} mood={mood} sash={sash} bandage={bandage} seed={3} />
  </group>
);
const Crowd: React.FC<{ t: number; c: V3; pose?: any; street?: boolean }> = ({ t, c, pose = "cheer", street }) => street ? (
  <>
    {ch("tA", "tourA", t, [-3.0, 0, 7.6], c, 21, K([[0, "happy"]]), { pose })}
    {ch("tB", "tourB", t, [3.2, 0, 7.9], c, 22, K([[0, "grin"]]), { pose })}
    {ch("tC", "tourC", t, [-5.4, 0, 9.6], c, 23, K([[0, "smile"]]), { pose: "idle" })}
    {ch("tD", "tourD", t, [5.6, 0, 9.9], c, 24, K([[0, "happy"]]), { pose: "idle" })}
    {ch("mg", "mgr", t, [1.9, 0, 5.6], c, 25, K([[0, "smile"]]), { pose: "idle" })}
  </>
) : (
  <>
    {ch("tA", "tourA", t, [-3.3, 0.28, 3.9], c, 21, K([[0, "happy"]]), { pose })}
    {ch("tB", "tourB", t, [3.4, 0.28, 4.0], c, 22, K([[0, "grin"]]), { pose })}
    {ch("tC", "tourC", t, [-5.5, 0, 7.0], c, 23, K([[0, "smile"]]), { pose: "idle" })}
    {ch("tD", "tourD", t, [5.8, 0, 7.4], c, 24, K([[0, "happy"]]), { pose: "idle" })}
    {ch("mg", "mgr", t, [1.9, 0.28, 3.0], c, 25, K([[0, "smile"]]), { pose: "idle" })}
  </>
);
const KittenBox: React.FC<{ t: number; c: V3; stubbsLook?: boolean }> = ({ t, c, stubbsLook }) => (
  <>
    <Ph id="cardboard_box_01" p={[-12.6, 0, 2.5]} h={0.42} r={0.2} />
    <Cat t={t} p={[-13.45, 0, 2.7]} ry={fc([-13.45, 0, 2.7], c) + 0.3} scale={1.3} kit pose="sit" tail mood="sleepy" seed={11} shadow={false} />
    <Cat t={t} p={[-11.75, 0, 2.95]} ry={fc([-11.75, 0, 2.95], c) - 0.3} scale={1.3} kit pose="sit" tail mood="happy" seed={12} shadow={false} look={0.3} />
    <Cat t={t} p={[-12.5, 0, 3.4]} ry={fc([-12.5, 0, 3.4], c)} scale={1.3} kit pose="sit" tail mood="calm" seed={13} shadow={false} look={-0.3} />
    <Cat t={t} p={[-12.6, 0.42, 2.5]} ry={fc([-12.6, 0, 2.5], c)} scale={1.3} kit pose="sit" mood={stubbsLook ? "happy" : "surprised"} seed={14} shadow={false} />
  </>
);
const WALK0 = ST[1] + 2.3, WALKD = 1.8;
const walkPath = (t: number) => { const u = clamp((t - WALK0) / WALKD); return { x: 6.2 + (11.5 - 6.2) * u, z: 4.8 - 0.8 * u, ph: ((t - WALK0) * 2.1) % 1, moving: u > 0 && u < 1 }; };
const GunSpark: React.FC<{ p: V3; t: number; t0: number }> = ({ p, t, t0 }) => { const u = (t - t0); if (u < 0 || u > 0.35) return null; const s = 0.1 + u * 1.4; return <group position={p}><Glow p={[0, 0, 0]} s={0.5 * (1 - u * 2.5)} c="#fff0b0" o={0.9} />{[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} position={[Math.cos(i * 1.05) * s * 0.5, Math.sin(i * 1.7) * s * 0.4 + u * 0.3, Math.sin(i * 1.05) * s * 0.3]}><sphereGeometry args={[0.018, 6, 5]} /><meshBasicMaterial color="#ffe8a0" /></mesh>)}</group>; };
const Ballot: React.FC<{ from: V3; to: V3; t: number; t0: number; dur?: number; rot?: number }> = ({ from, to, t, t0, dur = 1.1, rot = 0 }) => {
  const u = clamp((t - t0) / dur); if (u <= 0) return null;
  if (u >= 1) return <mesh position={to} rotation={[-PI / 2, 0, rot]}><planeGeometry args={[0.2, 0.2]} /><meshStandardMaterial map={sx8("ballot")} side={THREE.DoubleSide} /></mesh>;
  const p = lv(from, to, ez(u)); p[1] += Math.sin(u * PI) * 0.55; return <mesh position={p} rotation={[-PI / 2 * u - (1 - u) * 0.6, (1 - u) * 2.6, rot * u]}><planeGeometry args={[0.2, 0.2]} /><meshStandardMaterial map={sx8("ballot")} side={THREE.DoubleSide} /></mesh>;
};
const VoteStation: React.FC<{ t: number; c: V3; mythT?: number }> = ({ t, c, mythT = 1e9 }) => {
  const P: V3 = [-2, 0, 13.4];
  const slam = clamp((t - mythT) / 0.35); const sy = slam < 1 ? 3.2 * (1 - slam * slam) : 0; const bounce = t > mythT + 0.35 && t < mythT + 0.7 ? Math.sin((t - mythT - 0.35) * 18) * 0.05 * (1 - (t - mythT - 0.35) / 0.35) : 0;
  return (
    <group position={P}>
      <Bx g={[2.0, 0.07, 1.0]} p={[0, 0.95, 0]} m={surf("brown_planks_03", 2, 1, "#a07850", 0.7)} />{[[-0.9, -0.4], [0.9, -0.4], [-0.9, 0.4], [0.9, 0.4]].map(([x, z], i) => <Bx key={i} g={[0.08, 0.95, 0.08]} p={[x, 0.47, z]} m={surf("brown_planks_03", 0.4, 2, "#8a6040", 0.7)} />)}
      <group position={[0.2, 1.0, 0]}><Bx g={[0.62, 0.5, 0.5]} p={[0, 0.25, 0]} m={surf("wood_floor_worn", 1, 1, "#e0c8a8", 0.6)} /><Bx g={[0.66, 0.04, 0.54]} p={[0, 0.51, 0]} m={M("#6a4020", null, 0.5)} /></group>
      <Cat t={t} p={[-0.55, 1.0, 0.0]} ry={fc(P, c) * 0 + 0.6} scale={1.1} pose="sit" mood="happy" sash seed={8} shadow={false} />
      {t > mythT - 0.01 ? <group position={[0.2, 1.8 + sy + bounce, -0.06]} rotation={[-0.9 + slam * 0.9, 0.04 * slam, 0.12 * (1 - slam)]}><mesh><planeGeometry args={[1.0, 0.42]} /><meshStandardMaterial map={sx8("signMyth")} roughness={0.5} side={THREE.DoubleSide} /></mesh></group> : null}
      {/* ballots drifting off in the wind once the myth stamp lands */}
      {t > mythT + 0.4 ? Array.from({ length: 14 }, (_, i) => { const u = (t - mythT - 0.4) * 0.5 + i * 0.07; return <mesh key={i} position={[0.2 + u * 5 + Math.sin(i) * 0.4, 1.6 + Math.sin(u * 5 + i) * 0.5 + u * 0.8, (i % 5 - 2) * 0.35]} rotation={[t * 3 + i, t * 2, i]}><planeGeometry args={[0.2, 0.2]} /><meshStandardMaterial map={sx8("ballot")} side={THREE.DoubleSide} /></mesh>; }) : null}
    </group>
  );
};
const Snow: React.FC<{ t: number; t0: number; n?: number; leaf?: boolean }> = ({ t, t0, n = 90, leaf }) => { const q = React.useMemo(() => { const r = rnd(5); return Array.from({ length: n }, () => ({ x: (r() - 0.5) * 16, z: 1 + r() * 9, ph: r(), sp: 0.4 + r() * 0.5, d: r() * 6 })); }, [n]); return <>{q.map((s, i) => { const y = 7 - (((t - t0) * s.sp + s.ph * 7) % 7); const x = s.x + Math.sin((t - t0) * 0.8 + s.d) * (leaf ? 0.9 : 0.35); return leaf ? <mesh key={i} position={[x, y, s.z]} rotation={[t * 1.4 + i, t + s.d, 0]}><planeGeometry args={[0.2, 0.14]} /><meshStandardMaterial color={["#d8782a", "#c8a020", "#a8481a"][i % 3]} side={THREE.DoubleSide} roughness={0.9} /></mesh> : <mesh key={i} position={[x, y, s.z]}><sphereGeometry args={[0.04, 6, 5]} /><meshBasicMaterial color="#ffffff" /></mesh>; })}</>; };
const CoinJar: React.FC<{ t: number; t0: number }> = ({ t, t0 }) => {
  const coins = React.useMemo(() => { const r = rnd(9); return Array.from({ length: 120 }, (_, i) => ({ x: (r() - 0.5) * 0.46, z: (r() - 0.5) * 0.46, y: 0.05 + Math.floor(i / 12) * 0.032 + r() * 0.01, rot: r() * 3 })); }, []);
  const shown = Math.floor(clamp((t - t0) / 2.4) * coins.length);
  return (
    <group>
      <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.32, 0.3, 1.0, 28, 1, true]} /><meshPhysicalMaterial color="#e8f4f0" transparent opacity={0.22} roughness={0.04} clearcoat={1} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 1.04, 0]}><torusGeometry args={[0.32, 0.018, 8, 28]} /><meshStandardMaterial color="#9aa4a8" metalness={0.8} roughness={0.35} transparent opacity={0.6} /></mesh>
      {coins.slice(0, shown).map((c, i) => <mesh key={i} position={[c.x * 0.8, c.y * 1.4, c.z * 0.8]} rotation={[PI / 2 + c.rot * 0.2, 0, c.rot]}><cylinderGeometry args={[0.075, 0.075, 0.012, 14]} /><meshStandardMaterial color={["#e8c040", "#d8a830", "#f0d060"][i % 3]} metalness={0.85} roughness={0.28} /></mesh>)}
    </group>
  );
};

const SHOTS0: Shot[] = [
  { id: "hook", at: 0, off: O.town, poses: [FP([0, 1.3, 6.6], 1.5, 0.15, 0.06, 0.5), FP([0, 1.4, 6.6], 2.4, 0.7, 0.1, 0.3, 44)], cam: (u) => ({ p: lv([1.3, 1.7, 11.4], [0.5, 1.6, 10.4], ez(u)), l: [0.0, 1.9, 6.6], fov: 40 }), render: (t, c) => <><Town t={t} /><Podium t={t} c={c} at={SP} /><Crowd t={t} c={c} street /></> },
  { id: "queue", at: ST[1], off: O.town, poses: [FP([6.2, 0.6, 4.8], 1.1, 0.9, 0.12, 0.4)], cam: (u) => ({ p: lv([9.6, 1.5, 9.4], [8.6, 1.5, 8.8], ez(u)), l: [4.6, 1.0, 4.6], fov: 44 }), keep: true, render: (t, c) => <><Town t={t} />
      <Cat t={t} p={[6.2, 0, 4.8]} ry={fc([6.2, 0, 4.8], c)} scale={1.7} pose="sit" mood="happy" sash seed={3} />
      {([["tourA", 3.6, 4.4, "happy"], ["tourB", 2.2, 4.8, "grin"], ["tourC", 0.8, 4.4, "smile"]] as [string, number, number, string][]).map(([lk, x, z, e], i) => ch(lk, lk, t, [x, 0, z], c, 30 + i, K([[0, e]]), { pose: "idle", handR: i % 2 === 0 ? <Ph id="Camera_01" h={0.2} p={[0, -0.05, 0.08]} /> : undefined }))}
      {ch("tD", "tourD", t, [-1.0, 0.28, 3.2], c, 24, K([[0, "happy"]]))}</> },
  { id: "walk", at: WALK0, off: O.town, cam: (u, t) => { const w = walkPath(t); return { p: [w.x - 1.6, 1.0, 8.2], l: [w.x + 1.0, 0.8, w.z], fov: 44 }; }, keep: true, render: (t, c) => { const w = walkPath(t); return <><Town t={t} />
      <Cat t={t} p={[w.x, 0, w.z]} ry={PI / 2 - 0.1} scale={1.7} pose="walk" walk={w.ph} mood="happy" sash seed={3} />
      {ch("tA", "tourA", t, [3.6, 0, 4.4], c, 30, K([[0, "happy"]]))}{ch("tB", "tourB", t, [2.2, 0, 4.8], c, 31, K([[0, "grin"]]))}</>; } },
  { id: "drink", at: WALK0 + WALKD, off: O.town, poses: [FP([12.0, 0.8, 4.0], 1.1, 0.12, 0.1, 0.42), FP([12.1, 0.75, 4.0], 0.8, 0.25, 0.15, 0.5)], cam: (u) => ({ p: [11.8, 0.9, 7.5] as V3, l: [12.0, 0.8, 4.0] as V3, fov: 40 }), render: (t, c) => { const d = clamp((t - (WALK0 + WALKD)) / 0.6); const lap = Math.max(0, Math.sin((t - WALK0 - WALKD - 0.5) * 3)); return <><Town t={t} />
      <Ph id="wooden_stool_01" p={[12.02, 0, 4.0]} h={0.38} /><WineGlass p={[12.02, 0.38, 4.0]} s={1.1} />
      <Cat t={t} p={[11.5, 0, 4.0]} ry={PI / 2} scale={1.8} pose="sit" dip={0.5 * sm(d) + 0.5 * sm(d) * (0.7 + 0.3 * lap)} mood="happy" sash seed={3} />
      {ch("wt", "tourC", t, [16.0, 0, 5.6], c, 29, K([[0, "smile"]]))}</>; } },
  { id: "box", at: ST[2], off: O.town, poses: [FP([-12.6, 0.5, 2.7], 0.95, 0.3, 0.25, 0.42), FP([-12.6, 0.45, 2.7], 0.8, 0.9, 0.3, 0.5)], cam: (u) => ({ p: [-10.6, 0.95, 6.2] as V3, l: [-12.6, 0.4, 2.5] as V3, fov: 40 }), render: (t, c) => <><Town t={t} tod={0.1} /><KittenBox t={t} c={c} />
      {ch("mg", "mgr", t, [-14.4, 0, 4.1], c, 25, K([[0, "worried"], [ST[2] + 3.0, "smile"]]))}</> },
  { id: "pick", at: ST[3], off: O.town, poses: [FP([-12.6, 0.55, 2.7], 0.9, 0.35, 0.2, 0.42), FP([-12.6, 0.6, 2.6], 0.55, 0.15, 0.2, 0.52)], cam: (u) => ({ p: [-10.6, 1.4, 6.2] as V3, l: [-12.6, 0.5, 2.6] as V3, fov: 40 }), render: (t, c) => <><Town t={t} tod={0.1} /><KittenBox t={t} c={c} stubbsLook />
      {ch("mg", "mgr", t, [-14.4, 0, 4.1], c, 25, K([[0, "smile"], [ST[3] + 2.6, "happy"]]), { pose: "point" })}</> },
  { id: "named", at: ST[4], off: O.store, poses: [FP([-1.7, 1.45, -1.1], 0.75, 0.12, 0.12, 0.42), FP([-1.7, 1.45, -1.1], 0.75, 0.6, 0.1, 0.5)], cam: (u) => ({ p: lv([0.9, 1.55, 3.0], [0.0, 1.5, 2.3], ez(u)), l: [-1.7, 1.45, -1.1], fov: 38 }), render: (t, c) => <><StoreInside t={t} />
      <Cat t={t} p={[-1.7, 1.11, -1.1]} ry={fc([-1.7, 0, -1.1], c)} scale={1.5} pose="sit" mood="happy" sash seed={3} />
      {ch("mg", "mgr", t, [-3.0, 0, -2.2], c, 25, K([[0, "smile"]]), { pose: "idle" })}</> },
  { id: "letters", at: ST[4] + 2.6, off: O.town, poses: [FP([0, 1.4, 6.6], 1.0, -0.4, 0.15, 0.45)], cam: (u) => ({ p: lv([5.4, 1.6, 9.4], [3.0, 1.9, 8.2], ez(u)), l: [0.4, 1.6, 3.0], fov: 46 }), keep: true, render: (t, c) => <><Town t={t} tod={0.2} /><Podium t={t} c={c} at={SP} />
      <Letters t={t} from={[-8, 11, 16]} to={[0, 1.6, 6.4]} n={46} />
      {ch("mg", "mgr", t, [1.9, 0, 5.6], c, 25, K([[0, "happy"]]), { pose: "cheer" })}{ch("tA", "tourA", t, [-3.0, 0, 7.6], c, 21, K([[0, "happy"]]))}{ch("tB", "tourB", t, [3.2, 0, 7.9], c, 22, K([[0, "grin"]]))}</> },
  { id: "bb", at: ST[5], off: O.town, poses: [FP([-3.9, 0.45, 4.3], 0.8, 0.5, 0.15, 0.42), FP([-3.9, 0.45, 4.3], 0.8, -0.4, 0.2, 0.5)], cam: (u) => ({ p: lv([-1.6, 1.2, 4.4], [-2.2, 1.3, 3.9], ez(u)), l: [-4.6, 0.9, 1.5], fov: 44 }), render: (t, c) => <><Town t={t} tod={0.2} />
      <Ph id="Barrel_01" p={[-4.7, 0, 4.1]} h={1.0} /><Ph id="wooden_crate_01" p={[-5.3, 0, 4.7]} h={0.6} r={0.3} /><Cat t={t} p={[-3.9, 0, 4.3]} ry={fc([-3.9, 0, 4.3], c) + 0.3} scale={1.6} pose="lie" mood="scared" seed={3} look={0.5} />
      {ch("teenA", "teenA", t, [-13.0, 0, 9.2], c, 41, K([[0, "grin"]]), { pose: "point" })}{ch("teenB", "teenB", t, [-11.4, 0, 9.6], c, 42, K([[0, "laugh"]]), { pose: "idle" })}
      <GunSpark p={[-4.8, 1.0, 4.4]} t={t} t0={ST[5] + 0.9} /><GunSpark p={[-4.6, 0.6, 4.6]} t={t} t0={ST[5] + 2.1} /><GunSpark p={[-5.0, 0.9, 4.0]} t={t} t0={ST[5] + 3.4} /></> },
  { id: "fryer", at: ST[6], off: O.kit, poses: [FP([1.2, 1.85, -2.3], 0.95, 0.1, 0.3, 0.45), FP([1.2, 1.85, -2.3], 0.95, -0.4, 0.35, 0.52)], cam: (u) => ({ p: lv([0.7, 1.9, 1.2], [1.0, 1.7, 0.6], ez(u)), l: [1.2, 1.25, -2.3], fov: 40 }), render: (t, c) => { const s = t - ST[6]; const mood = s < 1.8 ? "surprised" : "calm"; return <><Kitchen t={t} />
      <Cat t={t} p={[1.2, 1.64, -2.3]} ry={fc([1.2, 0, -2.3], c)} scale={1.3} pose="sit" mood={mood as any} sash seed={3} /></>; } },
  { id: "truck", at: ST[6] + 4.0, off: O.town, cam: (u, t) => { const tx = -6 + (t - (ST[6] + 4.0)) * 7.5; return { p: [tx + 3.6, 3.3, 12.4], l: [tx + 2.4, 2.7, 8.6], fov: 44 }; }, keep: true, render: (t, c) => { const tx = -6 + (t - (ST[6] + 4.0)) * 7.5; return <><Town t={t} tod={0.3} /><Truck p={[tx, 0, 8.6]} wheel={tx * 1.7} />
      <Cat t={t} p={[tx + 2.4, 2.35, 8.6]} ry={PI / 2} scale={1.7} pose="sit" mood="calm" sash seed={3} />
      {ch("wv", "tourD", t, [4.6, 0, 5.4], c, 51, K([[0, "shock"]]))}</>; } },
  { id: "vet", at: ST[7], off: O.vet, poses: [FP([0, 1.2, -1.0], 0.55, 0.2, 0.15, 0.4), FP([0, 1.2, -1.0], 0.55, -0.55, 0.2, 0.5)], cam: (u) => ({ p: lv([0.7, 1.7, 1.4], [0.3, 1.55, 0.7], ez(u)), l: [0, 1.15, -1.0], fov: 38 }), render: (t, c) => <><VetRoom t={t} />
      <Cat t={t} p={[0, 1.0, -1.0]} ry={fc([0, 0, -1.0], c) + 0.3} scale={1.3} pose="lie" mood="sad" bandage seed={3} />
      {ch("vt", "vet", t, [-1.9, 0, -0.7], c, 61, K([[0, "worried"], [ST[7] + 3, "think"]]), { pose: "idle" })}{ch("mg", "mgr", t, [1.8, 0, -0.5], c, 25, K([[0, "worried"], [ST[7] + 3.5, "sad"]]))}</> },
  { id: "money", at: ST[8], off: O.town, poses: [FP([0.6, 0.8, 3.6], 1.3, 0.4, 0.15, 0.4)], cam: (u) => ({ p: lv([3.4, 1.5, 7.0], [1.4, 1.6, 6.2], ez(u)), l: [0.5, 0.9, 3.6], fov: 42 }), keep: true, render: (t, c) => <><Town t={t} tod={0.4} />
      <Letters t={t} from={[-18, 10, 16]} to={[0.6, 1.6, 3.4]} n={50} seed={8} />
      <group position={[0.6, 0.28, 3.6]}><CoinJar t={t} t0={ST[8] + 0.2} /></group>
      {ch("tA", "tourA", t, [-2.6, 0.28, 4.0], c, 21, K([[0, "happy"]]))}{ch("tD", "tourD", t, [4.0, 0, 6.2], c, 24, K([[0, "smile"]]))}{ch("mg", "mgr", t, [-1.2, 0.28, 2.6], c, 25, K([[0, "relieved"]]))}</> },
  { id: "home", at: ST[8] + 2.8, off: O.town, cam: (_u, t) => { const uu = clamp((t - (ST[8] + 2.8)) / 2.0); const x = 7.6 - uu * 5.4, z = 5.5 - uu * 0.4; return { p: [x + 2.6, 1.0, z + 3.6], l: [x - 0.4, 0.55, z], fov: 40 }; }, keep: true, render: (t, c) => { const u = clamp((t - (ST[8] + 2.8)) / 2.0); const x = 7.6 - u * 5.4, z = 5.5 - u * 0.4; return <><Town t={t} tod={0.4} />
      <Cat t={t} p={[x, 0, z]} ry={-PI / 2 + 0.2} scale={1.6} pose={u < 1 ? "walk" : "sit"} walk={(t * 1.1) % 1} mood="happy" bandage seed={3} />
      {ch("mg", "mgr", t, [0.6, 0.28, 3.2], c, 25, K([[0, "relieved"], [ST[8] + 4.5, "happy"]]), { pose: "cheer" })}{ch("tB", "tourB", t, [-3.2, 0.28, 3.6], c, 22, K([[0, "happy"]]))}{ch("tC", "tourC", t, [9.5, 0, 6.8], c, 23, K([[0, "smile"]]))}</>; } },
  { id: "years", at: ST[9], off: O.town, poses: [FP([0, 1.0, 6.6], 1.2, -0.4, 0.2, 0.4), FP([0, 1.0, 6.6], 1.2, 0.6, 0.15, 0.45)], cam: (u) => ({ p: lv([-2.8, 0.95, 5.2], [3.2, 1.8, 7.8], ez(u)), l: [0, 1.25, 1.8], fov: 38 }), render: (t, c) => <><Town t={t} tod={0.45 + 0.4 * clamp((t - ST[9]) / (ST[10] - ST[9]))} /><Podium t={t} c={c} lie mood={t > ST[9] + 2.6 ? "sleepy" : "calm"} sash={false} at={SP} />
      <Snow t={t} t0={ST[9]} leaf n={70} />{t > ST[9] + 2.4 ? <Snow t={t} t0={ST[9] + 2.4} n={100} /> : null}
      <Ph id="Lantern_01" p={[1.5, 0, 7.4]} h={0.4} emissive={0.8} />{[[-1.1, 7.6], [-0.7, 7.8], [-1.4, 7.3]].map(([x, z], i) => <Tree key={i} name="Flower_4_Clump" h={0.45} p={[x, 0, z]} ry={i} tint={["#c8a0b8", "#d8c070", "#e0d8c8"][i]} />)}</> },
  { id: "vote", at: ST[10], off: O.town, poses: [FP([-1.8, 1.2, 13.4], 1.6, 0.05, 0.12, 0.45), FP([-1.8, 1.2, 13.4], 1.6, -0.5, 0.15, 0.5)], cam: (u) => ({ p: lv([0.8, 1.9, 21.5], [-0.8, 1.7, 19.2], ez(u)), l: [-1.8, 1.15, 13.4], fov: 40 }), render: (t, c) => <><Town t={t} tod={0.2} /><VoteStation t={t} c={c} />
      {ch("vA", "voterA", t, [-3.2, 0, 11.6], c, 71, K([[0, "grin"]]))}{ch("vB", "voterB", t, [-1.8, 0, 10.9], c, 72, K([[0, "smile"]]))}{ch("vC", "voterC", t, [-0.4, 0, 11.6], c, 73, K([[0, "happy"]]))}
      <Ballot from={[-3.2, 1.3, 11.8]} to={[-1.92, 1.0, 13.8]} t={t} t0={ST[10] + 1.4} rot={0.3} /><Ballot from={[-1.8, 1.3, 11.1]} to={[-1.84, 1.012, 13.82]} t={t} t0={ST[10] + 2.6} rot={-0.4} /><Ballot from={[-0.4, 1.3, 11.8]} to={[-1.76, 1.024, 13.78]} t={t} t0={ST[10] + 3.8} rot={0.9} /></> },
  { id: "myth", at: ST[11], off: O.town, poses: [FP([-1.8, 1.3, 13.4], 1.4, 0.1, 0.12, 0.5), FP([-1.8, 1.3, 13.4], 1.4, 0.6, 0.1, 0.55)], cam: (u) => ({ p: lv([-0.4, 1.9, 18.2], [-1.2, 1.75, 17.0], ez(u)), l: [-1.8, 1.4, 13.4], fov: 38 }), render: (t, c) => <><Town t={t} tod={0.2} /><VoteStation t={t} c={c} mythT={ST[11] + 1.0} />
      {ch("vA", "voterA", t, [-3.2, 0, 11.6], c, 71, K([[0, "shock"]]))}{ch("vB", "voterB", t, [-1.8, 0, 10.9], c, 72, K([[0, "shock"], [ST[11] + 2.4, "embarrassed"]]), { pose: "shake" })}{ch("vC", "voterC", t, [-0.4, 0, 11.6], c, 73, K([[0, "shock"]]))}</> },
  { id: "end", at: ST[12], off: O.town, poses: [FP([0, 1.2, 6.6], 1.7, 0.1, 0.06, 0.4, 40), FP([0, 1.2, 6.6], 1.7, -0.5, 0.1, 0.3, 40)], cam: (u) => ({ p: lv([-1.4, 1.5, 12.0], [1.3, 1.7, 11.4], ez(u)), l: [0.0, 1.9, 6.6], fov: 40 }), render: (t, c) => <><Town t={t} tod={0.7} /><Podium t={t} c={c} mood="happy" at={SP} /><Crowd t={t} c={c} pose="idle" street /></> },
];
/** Rick's-style pacing: a new framing about every 2.5 s. Long static-world shots are split into pieces: same world, new framing (wide / closer / other side), one continuous camera path under each. */
const VAR: { f: number; rot: number; fov: number; up: number }[] = [{ f: 1, rot: 0, fov: 1, up: 0 }, { f: 0.66, rot: 0.38, fov: 1, up: 0.05 }, { f: 0.9, rot: -0.42, fov: 0.88, up: 0.1 }];
const WIPE = new Set(["queue", "box", "named", "bb", "fryer", "truck", "vet", "money", "years", "vote", "myth"]);
const SHOTS: Shot[] = (() => {
  const out: Shot[] = []; let prevEnd: Cam | null = null; let prevOff = -1;
  SHOTS0.forEach((s0, i) => {
    let s: Shot = s0;
    const end = SHOTS0[i + 1]?.at ?? ST_TOTAL; const d = end - s.at;
    let raw: (u: number, t: number) => Cam;
    if (s.poses) {
      const rot = (c: Cam, a: number, m: number, dy = 1): Cam => { const dx = c.p[0] - c.l[0], dz = c.p[2] - c.l[2]; const co = Math.cos(a), si = Math.sin(a); return { p: [c.l[0] + (dx * co - dz * si) * m, c.l[1] + (c.p[1] - c.l[1]) * dy, c.l[2] + (dx * si + dz * co) * m] as V3, l: c.l, fov: c.fov }; };
      // zoom after zoom: a new move (out, in, swing) about every 2.6 s, always gliding
      const base = s.poses; const want = Math.max(base.length, Math.round(d / 2.6)); const ps: Cam[] = [];
      for (let k = 0; k < want; k++) { const b = base[k % base.length]; const ph = k % 4; ps.push(ph === 0 ? b : ph === 1 ? rot(b, 0.35, 1.7, 1.15) : ph === 2 ? rot(b, -0.3, 0.72, 0.95) : rot(b, 0.18, 1.2, 1.05)); }
      
      const first = ps[0]; const start = i === 0 ? first : approach(first);
      const f = camFromPoses(ps, start); raw = (u) => f(u);
    } else raw = s.cam;
    const cam2 = raw;
    out.push({ id: s.id, at: s.at, off: s.off, cam: cam2, render: s.render });
    prevEnd = raw(1, end - 0.0001); prevOff = s.off;
  });
  return out;
})();
const NoLights: React.FC<{ children: React.ReactNode }> = ({ children }) => { const r = React.useRef<THREE.Group>(null); useLayoutEffect(() => { r.current?.traverse((o: any) => { if (o.isLight) { o.visible = false; o.castShadow = false; } }); }); return <group ref={r}>{children}</group>; };
const shotIdx = (t: number) => { let k = 0; for (let i = 0; i < SHOTS.length; i++) if (t >= SHOTS[i].at) k = i; return k; };
const Rig: React.FC<{ p: number[]; l: number[]; fov: number; roll: number }> = ({ p, l, fov, roll }) => { const c = useThree((s) => s.camera) as THREE.PerspectiveCamera; useLayoutEffect(() => { c.fov = fov; c.near = 0.06; c.far = 2400; c.updateProjectionMatrix(); c.position.set(p[0], p[1], p[2]); c.up.set(0, 1, 0); c.lookAt(l[0], l[1], l[2]); c.rotateZ(roll); c.updateMatrixWorld(); }); return null; };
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
export const useAssets = () => {
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("assets"); Promise.all([loadFonts(), loadModels(), loadSurfaces([...STUB_TEX, ...LAND_TEX]), loadPh(STUB_PH), loadCats()]).then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  return ok;
};
const SND = (cat: string, i: number, at: number, vol: number) => <Sequence key={`${cat}${i}${at}`} from={Math.max(0, Math.round(at * FPS))} layout="none"><Audio src={staticFile(sfx(cat, i))} volume={vol} /></Sequence>;
const FOG: Record<number, { c: string; fog: string; n: number; f: number }> = { [O.town]: { c: "#cfe0ee", fog: "#d8e4ec", n: 70, f: 700 }, [O.store]: { c: "#3a2a1c", fog: "#3a2a1c", n: 18, f: 60 }, [O.kit]: { c: "#2a2a2c", fog: "#2a2a2c", n: 18, f: 60 }, [O.vet]: { c: "#2a3030", fog: "#2a3030", n: 18, f: 60 } };
export const StubbsVideo: React.FC = () => {
  OUT.k = 1.35;
  const f = useCurrentFrame(); const { width, height } = useVideoConfig(); const t = f / FPS; const ok = useAssets();
  if (!ok) return <AbsoluteFill style={{ background: "#2a1c14" }} />;
  const si = shotIdx(t); const TT = 1.3;
  // a change of place is ONE camera flight: both sets are drawn, each with its own cat clone; the camera travels from the old place to the new one and the old cat is left behind
  const tj = SHOTS.findIndex((x, j) => j > 0 && Math.abs(t - x.at) < TT / 2);
  const mk = (idx: number) => { const S = SHOTS[idx]; const d = (SHOTS[idx + 1]?.at ?? ST_TOTAL) - S.at; const u = clamp((t - S.at) / d); const cam = S.cam(u, t); return { S, cam, ox: S.off, s: Math.max(0, t - S.at) }; };
  const A = tj >= 0 ? mk(tj - 1) : mk(si); const Bn = tj >= 0 ? mk(tj) : null;
  const e = tj >= 0 ? (() => { const g = clamp((t - (SHOTS[tj].at - TT / 2)) / TT); return g * g * g * (g * (6 * g - 15) + 10); })() : 0;
  const wp = (x: { cam: Cam; ox: number }): V3 => [x.cam.p[0] + x.ox, x.cam.p[1] + OY(x.ox), x.cam.p[2]]; const wl = (x: { cam: Cam; ox: number }): V3 => [x.cam.l[0] + x.ox, x.cam.l[1] + OY(x.ox), x.cam.l[2]];
  const far = Bn ? OY(Bn.ox) !== OY(A.ox) : false; const arc = far ? 0 : 2.5 * Math.sin(PI * e);
  const p: V3 = Bn ? [lv(wp(A), wp(Bn), e)[0], lv(wp(A), wp(Bn), e)[1] + arc, lv(wp(A), wp(Bn), e)[2]] : wp(A);
  const dirOf = (x: { cam: Cam; ox: number }) => new THREE.Vector3(...wl(x)).sub(new THREE.Vector3(...wp(x))).normalize();
  const l: V3 = Bn ? (() => { const dA = dirOf(A), dB = dirOf(Bn); const hz = far ? new THREE.Vector3(...wp(Bn)).sub(new THREE.Vector3(...wp(A))).normalize() : dB; const d0 = dA.clone().lerp(hz, Math.min(1, e * 2.2)); const d1 = d0.clone().lerp(dB, clamp((e - 0.45) / 0.55)); const dd = (e < 0.5 ? d0 : d1).normalize(); return [p[0] + dd.x * 12, p[1] + dd.y * 12, p[2] + dd.z * 12] as V3; })() : wl(A);
  const fovv = Bn ? A.cam.fov + (Bn.cam.fov - A.cam.fov) * e : A.cam.fov;
  const focus = new THREE.Vector3(...p).distanceTo(new THREE.Vector3(...l)); const S = (Bn ?? A).S; const s = (Bn ?? A).s; const cam = { fov: fovv };
  const FA = FOG[A.ox], FB = Bn ? FOG[Bn.ox] : FA; const cc = new THREE.Color(FA.c).lerp(new THREE.Color(FB.c), e); const fc2 = new THREE.Color(FA.fog).lerp(new THREE.Color(FB.fog), e);
  const B = { c: "#" + cc.getHexString(), fog: "#" + fc2.getHexString(), n: FA.n + (FB.n - FA.n) * e, f: FA.f + (FB.f - FA.f) * e };
  const groupOf = (x: { S: Shot; ox: number; s: number }, noLights: boolean) => <ShotAge.Provider key={x.S.id} value={x.s}><group position={[x.ox, OY(x.ox), 0]}>{noLights ? <NoLights>{x.S.render(t, [p[0] - x.ox, p[1] - OY(x.ox), p[2]])}</NoLights> : x.S.render(t, [p[0] - x.ox, p[1] - OY(x.ox), p[2]])}</group></ShotAge.Provider>;
  const duck = (fr: number) => { const tt = fr / FPS; for (const x of SENT) if (tt > x.start - 0.25 && tt < x.end + 0.35) return 0.035; return 0.07; };
  const zone = (tt: number) => SHOTS[shotIdx(tt)].off;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: cam.fov, position: p }} gl={{ antialias: true }}>
        <Rig p={p} l={l} fov={cam.fov} roll={0} />
        <color attach="background" args={[B.c]} /><fog attach="fog" args={[B.fog, B.n, B.f]} />
        {Bn ? groupOf(A, A.ox === Bn.ox) : null}{Bn ? groupOf(Bn, false) : groupOf(A, false)}
        <PostFX focus={Math.min(focus, 60)} range={Math.max(2.0, focus * 0.7)} bokeh={1.5} frame={f} grain={0.14} contrast={0.14} sat={0.16} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0) 54%, rgba(10,6,4,.4) 100%)" }} />
      <Captions t={t} />
      <Audio src={staticFile("stubbs/narration.wav")} volume={1.3} />
      <Audio src={staticFile("music_cc0/town_theme.mp3")} volume={duck} loop />
      <Audio src={staticFile("japan/real_sfx/birds_morning_874864.mp3")} volume={(fr) => (zone(fr / FPS) === O.town ? 0.12 : 0)} loop />
      <Audio src={staticFile("japan/real_sfx/wind_forest_854010.mp3")} volume={(fr) => (zone(fr / FPS) === O.town ? 0.08 : 0)} loop />
      {SHOTS.slice(1).map((x, i) => SND("whoosh", i % 6, x.at - 0.1, 0.12))}
      {SND("cat_meow", 0, 1.9, 0.3)}<Sequence from={15} layout="none"><Audio src={staticFile("japan/real_sfx/crowd_cheer_small_462362.mp3")} volume={0.12} /></Sequence>{SND("camera_shutter", 0, ST[1] + 0.9, 0.25)}{SND("camera_shutter", 1, ST[1] + 1.8, 0.22)}{SND("footsteps_grass", 0, WALK0, 0.14)}{SND("cat_meow", 1, ST[3] + 2.4, 0.25)}
      {SND("cash_coin", 0, ST[4] + 0.4, 0.25)}{SND("paper_page", 0, ST[4] + 2.8, 0.2)}{SND("impact_hit", 0, ST[5] + 0.9, 0.18)}{SND("impact_hit", 1, ST[5] + 2.1, 0.16)}{SND("cartoon_boing", 0, ST[6] + 1.4, 0.25)}{SND("car_horn_engine", 0, ST[6] + 4.0, 0.2)}
      {SND("heartbeat", 0, ST[7] + 0.3, 0.25)}{SND("sigh_sad", 0, ST[7] + 2.5, 0.15)}{SND("cash_coin", 1, ST[8] + 0.5, 0.3)}{SND("cash_coin", 2, ST[8] + 1.4, 0.25)}{SND("cat_meow", 2, ST[8] + 4.0, 0.25)}{SND("paper_page", 1, ST[10] + 1.4, 0.2)}{SND("paper_page", 2, ST[10] + 2.6, 0.2)}
      {SND("impact_hit", 2, ST[11] + 1.05, 0.4)}{SND("cat_meow", 3, ST[12] + 1.5, 0.22)}
    </AbsoluteFill>
  );
};
export const StubbsThumb: React.FC = () => {
  OUT.k = 1.35; const { width, height } = useVideoConfig(); const ok = useAssets();
  if (!ok) return <AbsoluteFill style={{ background: "#2a1c14" }} />;
  const t = 1; const p: V3 = [1.1, 1.7, 10.2]; const l: V3 = [0, 1.55, 6.6];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: 40, position: p }} gl={{ antialias: true }}>
        <Rig p={p} l={l} fov={40} roll={0} /><color attach="background" args={["#cfe0ee"]} /><fog attach="fog" args={["#d8e4ec", 70, 700]} />
        <Town t={t} /><Podium t={t} c={p} at={SP} /><Crowd t={t} c={p} street />
        <PostFX focus={4} range={3} bokeh={1.3} frame={0} grain={0.12} contrast={0.14} sat={0.18} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
