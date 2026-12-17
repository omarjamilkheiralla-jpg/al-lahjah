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
import { surf as surf0 } from "../mincemeat/tx6";
import { Tree } from "../tama/world";
import { rnd } from "../eiffel/tex";
import { loadSurfaces, surf } from "../mincemeat/tx6";
import { RealElephant, loadElephant } from "../elephant/realelephant";
import { Zoo, Lab, Bubble, SoundRings, ELE_TEX, ELE_PH, loadSculta } from "../elephant/world";
import "../elephant/tx9";
import { LAND_TEX } from "../wojtek/world";
import timing from "./timing.json";

export const FPS = 30;
export const ST_TOTAL = (timing as any).total as number;
const SENT = (timing as any).sentences as { text: string; start: number; end: number; words: { w: string; t0: number; t1: number }[] }[];
const ST = SENT.map((s) => s.start);
const PI = Math.PI;

type Cam = { p: V3; l: V3; fov: number; roll?: number };
const lv = (a: number[], b: number[], k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] as V3;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x: number) => x * x * (3 - 2 * x);
const ez = (u: number) => { const k = clamp(u); return 0.55 * k + 0.45 * sm(k); };
const K = (l: [number, string][]): FaceKey[] => l.map(([t, e]) => ({ t, e }));
const TINT = "#fff0dc";
const PALETTE: Record<string, string[]> = { happy: ["happy", "grin", "smile", "laugh"], grin: ["grin", "laugh", "happy", "smug"], smile: ["smile", "happy", "hopeful", "smug"], worried: ["worried", "nervous", "sad", "hopeful"], shock: ["shock", "panic", "nervous", "worried"], relieved: ["relieved", "happy", "smile"], determined: ["determined", "smug", "angry"], sad: ["sad", "worried", "relieved"], embarrassed: ["embarrassed", "nervous", "smile"], laugh: ["laugh", "grin", "happy"] };
/** expressions never sit still: a new face every ~1.1-2 s, different for every person */
/** faces change on the words, not on a timer: one feeling per narration phrase (start of every sentence), each held for the whole phrase, a different pick for every person */
const alive = (keys: FaceKey[], seed: number): FaceKey[] => {
  if (keys.length > 1) return keys; const base = keys[0].e; const pal = PALETTE[base] ?? [base, "smile", "deadpan"]; const out: FaceKey[] = [{ t: 0, e: base }]; const r = rnd(seed * 13 + 5);
  SENT.forEach((s, i) => { if (i === 0) return; out.push({ t: s.start + 0.05, e: i % 2 === 1 ? pal[Math.floor(r() * pal.length)] : base }); });
  return out;
};
const ch = (id: string, look: string, t: number, p: V3, c: V3, seed: number, keys: FaceKey[], extra: Partial<React.ComponentProps<typeof Char>> = {}) =>
  <Char key={id} look={look} t={t} p={[p[0] + 0.03 * Math.sin(t * 1.3 + seed), p[1] + 0.05, p[2]]} cam={c} scale={1.12 * (1 + 0.014 * Math.sin(t * 2.6 + seed * 1.7))} tint={TINT} seed={seed} face={facePerf(alive(keys, seed), t, seed)} {...extra} />;
const fc = (p: V3, c: V3) => Math.atan2(c[0] - p[0], c[2] - p[2]);
const O = { zoo: 0, lab: 300 };
const mat = (c: string, rough = 0.6) => M(c, null, rough, undefined, 1, {});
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
type Shot = { id: string; at: number; off: number; cam: (u: number, t: number) => Cam; render: (t: number, c: V3) => React.ReactNode; poses?: Cam[]; keep?: boolean; exact?: boolean };

/* ---- looks ---- */
const mk = (name: string, base: string, o: any) => { if (!LOOKS[name]) LOOKS[name] = { ...(LOOKS as any)[base], ...o, toon: true }; };
mk("keeperA", "gus", { shirt: "#3f7a4a", shirtShade: "#285a34", shirtHi: "#74b07e", hat: "cap", hatColor: "#2f6a3c", hatBand: "#1c4a28" });
mk("keeperB", "pia", { shirt: "#3f7a4a", shirtShade: "#285a34", shirtHi: "#74b07e", apron: "#e8dcc0" });
mk("kidA", "kid", { shirt: "#e05a3a", shirtShade: "#a03018", shirtHi: "#f09070" });
mk("momA", "lena", { shirt: "#e0a030", shirtShade: "#a87018", shirtHi: "#f6cc68" });
mk("dadA", "ben", { shirt: "#2a7ab8", shirtShade: "#1a5080", shirtHi: "#5aa0d8", hat: "cap", hatColor: "#c8402a", hatBand: "#7a2210" });
mk("sci", "honestC", { shirt: "#f4f4f0", shirtShade: "#cfcfca", shirtHi: "#ffffff", glasses: true });
const LB = ["ben", "lena", "gus", "raj", "pia", "teen", "max", "granny", "ned", "ivy", "kid", "honestC"];
const LC: [string, string, string][] = [["#c85a4a", "#8a3226", "#e8907e"], ["#4a8ac8", "#2a5a90", "#82b4e8"], ["#58a868", "#357a44", "#8ad498"], ["#c8a040", "#8e7020", "#e8c878"], ["#9a68b8", "#6a4088", "#c498dc"], ["#d88a50", "#a05a28", "#f0b888"], ["#4aa8a0", "#2a7a74", "#7ad0c8"], ["#c85a8a", "#8e3a5e", "#e888b0"]];
for (let i = 0; i < 16; i++) mk(`ls${i}`, LB[i % LB.length], { shirt: LC[(i * 3) % 8][0], shirtShade: LC[(i * 3) % 8][1], shirtHi: LC[(i * 3) % 8][2] });

/* ---- shared pieces ---- */
const EP: V3 = [0, 0, 3];
const MOUTH: [number, number, number][] = [[-1.0, 0, 0], [2.0, 0, 0], [1.0, 0, 0]];
const scl = (r: [number, number, number][], k: number) => r.map((a) => a.map((x) => x * k) as [number, number, number]);
/** the elephant: act, how far the trunk is in the mouth (0..1) and a little head sway */
const Ele: React.FC<{ t: number; c: V3; p?: V3; face?: V3; act?: any; actT?: number; mouth?: number; scale?: number }> = ({ t, c, p = EP, face, act = "Idle", actT, mouth = 0, scale = 0.5 }) => {
  const ry = face ? fc(p, face) : 1.1;
  return <><mesh rotation={[-PI / 2, 0, ry]} position={[p[0], 0.045, p[2]]} scale={[1.0, 2.1, 1]} renderOrder={1}><circleGeometry args={[0.9 * (scale / 0.5), 40]} /><meshBasicMaterial color="#1c1430" transparent opacity={0.34} depthWrite={false} /></mesh><RealElephant t={t} actT={actT ?? t} p={p} ry={ry} scale={scale} act={act} trunkRot={mouth > 0.001 ? scl(MOUTH, mouth) : undefined} /></>;
};
const kRail = (x: number): V3 => [x, 0, 13.6];
const WORDS_T = (t: number, t0: number, dur: number) => clamp((t - t0) / 0.22) * (1 - clamp((t - (t0 + dur)) / 0.22));

const HEAD: V3 = [1.6, 2.3, 3.8];
const MOUTHP: V3 = [1.9, 1.9, 4.1];
const BUB = (dx: number, dy: number): V3 => [HEAD[0] + dx, HEAD[1] + dy, HEAD[2] + 0.3];
const zooPeople = (t: number, c: V3, keys?: Record<string, string>) => <>
  {ch("kpA", "keeperA", t, [-6.4, 0, 6.4], c, 31, K([[0, keys?.k ?? "smile"]]), { pose: "idle" })}
  {ch("kid", "kidA", t, [2.2, 0, 15.9], c, 32, K([[0, keys?.kid ?? "happy"]]), { pose: "idle" })}
  {ch("mom", "momA", t, [3.8, 0, 16.2], c, 33, K([[0, "smile"]]), { pose: "idle" })}
  {ch("dad", "dadA", t, [-4.2, 0, 16.3], c, 34, K([[0, "happy"]]), { pose: "idle" })}
</>;
const SHOTS0: Shot[] = [
  { id: "hook", at: 0, off: O.zoo, poses: [FP([1.0, 2.0, 3.8], 3.4, -0.5, 0.05, 0.55, 42), FP(HEAD, 1.9, -0.45, 0.04, 0.6)], exact: true, cam: () => ({ p: [0, 2, 9], l: HEAD, fov: 40 }), render: (t, c) => <><Zoo t={t} /><Ele t={t} c={c} mouth={clamp((t - 0.1) / 0.4)} />
      <Bubble word="ANNYONG" p={HEAD} dx={0} dy={2.2} c={c} s={1.3} pop={clamp((t - 0.7) / 0.3) * (1 - clamp((t - 4.2) / 0.3))} /><SoundRings p={MOUTHP} t={t} t0={0.7} dir={[0.4, 0, 1]} /><SoundRings p={MOUTHP} t={t} t0={2.2} dir={[0.4, 0, 1]} />
      {zooPeople(t, c, { k: "grin", kid: "shock" })}</> },
  { id: "words", at: ST[1], off: O.zoo, poses: [FP([1.0, 2.0, 3.8], 4.2, 0.3, 0.1, 0.55, 42), FP([1.2, 2.0, 3.8], 3.4, -0.4, 0.08, 0.5, 42)], cam: () => ({ p: [0, 2, 9], l: HEAD, fov: 40 }), render: (t, c) => <><Zoo t={t} /><Ele t={t} c={c} mouth={0.8 + 0.2 * Math.sin(t * 5)} />
      <Bubble word="SIT" p={HEAD} dx={0.9} dy={2.3} c={c} s={1.1} pop={WORDS_T(t, ST[1] + 0.6, 1.4)} /><Bubble word="NO" p={HEAD} dx={-0.4} dy={2.6} c={c} s={1.1} pop={WORDS_T(t, ST[1] + 2.0, 1.4)} /><Bubble word="GOOD" p={HEAD} dx={0.5} dy={2.9} c={c} s={1.1} pop={WORDS_T(t, ST[1] + 3.4, 1.6)} />
      <SoundRings dir={[0.4, 0, 1]} p={MOUTHP} t={t} t0={ST[1] + 0.6} /><SoundRings dir={[0.4, 0, 1]} p={MOUTHP} t={t} t0={ST[1] + 2.0} /><SoundRings dir={[0.4, 0, 1]} p={MOUTHP} t={t} t0={ST[1] + 3.4} />
      {zooPeople(t, c, { k: "worried", kid: "grin" })}</> },
  { id: "name", at: ST[2], off: O.zoo, poses: [FP([-2.2, 1.9, 16.2], 2.8, 0.2, 0.1, 0.45, 42), FP([-0.2, 1.8, 11], 4.2, 0.35, 0.1, 0.45, 42)], exact: true, cam: () => ({ p: [-8, 2.4, 24], l: [0, 1.5, 6], fov: 42 }), render: (t, c) => <><Zoo t={t} /><Ele t={t} c={c} p={[1.6, 0, 9.4]} face={[-6, 0, 24]} />
      {ch("w1", "momA", t, [-20 + (t - ST[2]) * 1.2, 0, 20.6], c, 41, K([[0, "happy"]]), { pose: "walk" })}{ch("w2", "dadA", t, [-22 + (t - ST[2]) * 1.2, 0, 20.0], c, 42, K([[0, "smile"]]), { pose: "walk" })}
      {ch("kpA", "keeperA", t, [7, 0, 8.2], c, 31, K([[0, "smile"]]), { pose: "idle" })}</> },
  { id: "alone", at: ST[3], off: O.zoo, poses: [FP([0.6, 1.3, 3.6], 3.8, -0.4, 0.1, 0.5, 42), FP([0.6, 1.5, 3.6], 4.6, -0.55, 0.12, 0.5, 42), FP([0.6, 1.3, 3.6], 3.2, -0.3, 0.08, 0.5, 40)], exact: true, cam: () => ({ p: [0, 2, 9], l: HEAD, fov: 40 }), render: (t, c) => <><Zoo t={t} tod={0.15} /><Ele t={t} c={c} act="Eating" actT={t - ST[3]} p={[0, 0, 3.4]} />
      {/* seven tally marks on the keeper's board */}
      <group position={[-6.5, 1.5, 6]} rotation={[0, 0.5, 0]}><Bx g={[2.4, 1.6, 0.12]} p={[0, 0, 0]} m={surf("weathered_planks", 2, 1.2, "#b89868", 0.9)} />{Array.from({ length: 7 }, (_, i) => t - ST[3] > 0.6 + i * 0.5 ? <Bx key={i} g={[0.07, 0.8, 0.05]} p={[-0.9 + i * 0.3, 0, 0.09]} m={mat("#2a1c10", 0.6)} /> : null)}</group></> },
  { id: "answer", at: ST[4], off: O.zoo, poses: [FP([-1.6, 1.7, 6.4], 3.2, 0.3, 0.1, 0.5, 42), FP([1.5, 2.1, 3.8], 2.8, 0.25, 0.06, 0.55, 40)], cam: () => ({ p: [0, 2, 9], l: HEAD, fov: 40 }), render: (t, c) => <><Zoo t={t} /><Ele t={t} c={c} face={[-2.2, 0, 8]} mouth={clamp((t - ST[4] - 3.6) / 0.5)} />
      {ch("kpA", "keeperA", t, [-4.6, 0, 7.4], c, 31, K([[0, "smile"], [ST[4] + 3.4, "shock"]]), { pose: t - ST[4] < 2.6 ? "point" : "idle" })}<Bubble word="HELLO" p={[-4.6, 3.2, 7.4]} c={c} s={1.2} pop={WORDS_T(t, ST[4] + 0.8, 1.8)} />
      <Bubble word="ANNYONG" p={HEAD} dx={0} dy={2.5} c={c} s={1.3} pop={WORDS_T(t, ST[4] + 3.8, 1.2)} /><SoundRings dir={[0.4, 0, 1]} p={MOUTHP} t={t} t0={ST[4] + 3.8} /></> },
  { id: "trunk", at: ST[5], off: O.zoo, poses: [FP(HEAD, 1.7, -0.45, 0.03, 0.55, 38), FP([1.6, 2.0, 3.8], 2.0, -0.9, 0.05, 0.62, 36)], cam: () => ({ p: [0, 2, 9], l: HEAD, fov: 40 }), render: (t, c) => <><Zoo t={t} /><Ele t={t} c={c} mouth={clamp((t - ST[5]) / 0.6)} />
      <SoundRings dir={[0.4, 0, 1]} p={MOUTHP} t={t} t0={ST[5] + 1.2} /><SoundRings dir={[0.4, 0, 1]} p={MOUTHP} t={t} t0={ST[5] + 2.4} /><SoundRings dir={[0.4, 0, 1]} p={MOUTHP} t={t} t0={ST[5] + 3.4} /></> },
  { id: "lab", at: ST[6], off: O.lab, poses: [FP([-0.5, 1.4, -4.3], 4.8, 0.05, 0.08, 0.5, 44), FP([0, 1.6, 0.5], 4.0, 0.0, 0.2, 0.5, 46), FP([0, 1.6, 0.5], 4.6, 0.6, 0.15, 0.5, 46)], exact: true, cam: () => ({ p: [0, 3, 8], l: [0, 1.5, 0], fov: 46 }), render: (t, c) => <><Lab t={t} />
      <Bx g={[10, 0.1, 1.1]} p={[0, 0.95, 0.4]} m={surf("wood_floor_worn", 5, 0.5, "#c8a878", 0.7)} /><Bx g={[10, 0.1, 1.1]} p={[0, 0.95, 3.4]} m={surf("wood_floor_worn", 5, 0.5, "#c8a878", 0.7)} />
      {Array.from({ length: 16 }, (_, i) => { const row = Math.floor(i / 8), col = i % 8; return ch(`ls${i}`, `ls${i}`, t, [-4.2 + col * 1.2, 0, 1.3 + row * 3.0], c, 60 + i, K([[0, ["think", "smile", "happy", "think"][i % 4]]]), { pose: i % 3 === 0 ? "hold" : "idle" }); })}
      {ch("sci", "sci", t, [-1.2, 0, -4.1], c, 80, K([[0, "happy"]]), { pose: "point" })}<SoundRings p={[0.8, 1.3, -4.1]} t={t} t0={ST[6] + 0.8} dir={[0, 0, 1]} /></> },
  { id: "throat", at: ST[7], off: O.lab, poses: [FP([-2.6, 3.2, -6.7], 3.0, 0.1, 0.0, 0.55, 40), FP([-2.6, 3.0, -6.7], 3.0, 0.4, 0.0, 0.55, 40)], cam: () => ({ p: [0, 3, 8], l: [0, 1.5, 0], fov: 46 }), render: (t, c) => <><Lab t={t} />{ch("sci", "sci", t, [-0.1, 0, -5.4], c, 80, K([[0, "think"]]), { pose: "point" })}</> },
  { id: "bars", at: ST[8], off: O.lab, poses: [FP([2.8, 3.2, -6.7], 3.0, -0.1, 0.0, 0.55, 40), FP([2.8, 3.0, -6.7], 3.0, -0.4, 0.0, 0.55, 40)], cam: () => ({ p: [0, 3, 8], l: [0, 1.5, 0], fov: 46 }), render: (t, c) => <><Lab t={t} />{ch("sci", "sci", t, [5.5, 0, -5.2], c, 80, K([[0, "smile"]]), { pose: "idle" })}</> },
  { id: "bond", at: ST[9], off: O.zoo, poses: [FP([1.2, 1.6, 4.4], 4.4, -0.45, 0.08, 0.5, 42), FP([1.2, 1.6, 4.4], 3.8, -0.15, 0.08, 0.5, 40), FP([1.2, 1.6, 4.4], 4.8, 0.2, 0.1, 0.5, 42)], exact: true, cam: () => ({ p: [0, 2, 9], l: HEAD, fov: 40 }), render: (t, c) => <><Zoo t={t} tod={0.25} /><Ele t={t} c={c} p={[1.7, 0, 2.2]} face={[-0.2, 0, 6.9]} />
      {ch("kpA", "keeperA", t, [-0.2, 0, 6.9], c, 31, K([[0, "smile"], [ST[9] + 3, "happy"]]), { pose: t - ST[9] > 3.4 ? "cheer" : "idle" })}<Bubble word="?" p={HEAD} dx={0.6} dy={2.6} c={c} s={1.4} pop={WORDS_T(t, ST[9] + 0.6, 2.6)} /></> },
  { id: "end", at: ST[10], off: O.zoo, poses: [FP([1.0, 2.1, 3.8], 4.0, -0.25, 0.08, 0.5, 44), FP([1.0, 2.0, 3.8], 3.4, -0.5, 0.05, 0.55, 42)], exact: true, cam: () => ({ p: [0, 2, 9], l: HEAD, fov: 40 }), render: (t, c) => <><Zoo t={t} tod={0.35} /><Ele t={t} c={c} mouth={clamp((t - ST[10] - 0.4) / 0.5)} />
      {["HELLO", "SIT", "NO", "LIE DOWN", "GOOD"].map((w, i) => <Bubble key={w} word={w} p={HEAD} dx={[-0.75, 0.75, -0.75, 0.75, 0][i]} dy={[1.0, 1.75, 2.5, 3.25, 4.0][i]} c={c} s={1.15} pop={clamp((t - (ST[10] + 1.0 + i * 0.55)) / 0.3)} />)}
      {zooPeople(t, c, { k: "smile", kid: "happy" })}</> },
];

const VAR: { f: number; rot: number; fov: number; up: number }[] = [{ f: 1, rot: 0, fov: 1, up: 0 }, { f: 0.66, rot: 0.38, fov: 1, up: 0.05 }, { f: 0.9, rot: -0.42, fov: 0.88, up: 0.1 }];
const SHOTS: Shot[] = (() => {
  const out: Shot[] = []; let prevEnd: Cam | null = null; let prevOff = -1;
  SHOTS0.forEach((s0, i) => {
    let s: Shot = s0;
    const end = SHOTS0[i + 1]?.at ?? ST_TOTAL; const d = end - s.at;
    let raw: (u: number, t: number) => Cam;
    if (s.poses) {
      const rot = (c: Cam, a: number, m: number, dy = 1): Cam => { const dx = c.p[0] - c.l[0], dz = c.p[2] - c.l[2]; const co = Math.cos(a), si = Math.sin(a); return { p: [c.l[0] + (dx * co - dz * si) * m, c.l[1] + (c.p[1] - c.l[1]) * dy, c.l[2] + (dx * si + dz * co) * m] as V3, l: c.l, fov: c.fov }; };
      // zoom after zoom: a new move (out, in, swing) about every 2.6 s, always gliding
      const base = s.poses; const want = s.exact ? base.length : Math.max(base.length, Math.round(d / 2.6)); const ps: Cam[] = [];
      for (let k = 0; k < want; k++) { const b = base[k % base.length]; const ph = k % 4; ps.push(ph === 0 ? b : ph === 1 ? rot(b, 0.35, 1.7, 1.15) : ph === 2 ? rot(b, -0.3, 0.72, 0.95) : rot(b, 0.18, 1.2, 1.05)); }
      
      const first = ps[0]; const start = i === 0 ? first : first;
      const f = camFromPoses(ps, start); raw = (u) => f(u);
    } else raw = s.cam;
    // change of place = ONE continuous push: the camera dollies into the cat until fur fills the lens, the next place starts with fur filling the lens and pulls out to reveal it
    const CHAIN = new Set<string>([]);
    const nextId = SHOTS0[i + 1]?.id; const OUTD = 0.75, IND = 0.85, FILL = 0.2;
    const fillOf = (c: Cam): Cam => ({ p: [c.l[0] + (c.p[0] - c.l[0]) * FILL, c.l[1] + (c.p[1] - c.l[1]) * FILL, c.l[2] + (c.p[2] - c.l[2]) * FILL] as V3, l: c.l, fov: c.fov });
    const cam2 = (u: number, t: number): Cam => {
      let c = raw(u, t);
      if (nextId && !CHAIN.has(nextId)) { const g = clamp((t - (end - OUTD)) / OUTD); if (g > 0) c = mixCam(c, fillOf(c), g * g); }
      if (i > 0 && !CHAIN.has(s.id)) { const g = clamp((t - s.at) / IND); if (g < 1) c = mixCam(fillOf(c), c, 1 - (1 - g) * (1 - g)); }
      return c;
    };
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
  React.useEffect(() => { const h = delayRender("assets"); Promise.all([loadFonts(), loadModels(), loadSurfaces([...ELE_TEX, ...LAND_TEX]), loadPh(ELE_PH), loadElephant(), loadSculta()]).then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  return ok;
};
const SND = (cat: string, i: number, at: number, vol: number) => <Sequence key={`${cat}${i}${at}`} from={Math.max(0, Math.round(at * FPS))} layout="none"><Audio src={staticFile(sfx(cat, i))} volume={vol} /></Sequence>;
const FOG: Record<number, { c: string; fog: string; n: number; f: number }> = { [O.zoo]: { c: "#b8d4ea", fog: "#bcd2e4", n: 90, f: 800 }, [O.lab]: { c: "#d8e0e8", fog: "#d8e0e8", n: 30, f: 90 } };
export const ElephantVideo: React.FC = () => {
  OUT.k = 1.35;
  const f = useCurrentFrame(); const { width, height } = useVideoConfig(); const t = f / FPS; const ok = useAssets();
  if (!ok) return <AbsoluteFill style={{ background: "#2a1c14" }} />;
  const si = shotIdx(t); const S = SHOTS[si]; const d = (SHOTS[si + 1]?.at ?? ST_TOTAL) - S.at; const s = t - S.at; const u = clamp(s / d);
  const cam = S.cam(u, t); const ox = S.off;
  const p: V3 = [cam.p[0] + ox, cam.p[1], cam.p[2]]; const l: V3 = [cam.l[0] + ox, cam.l[1], cam.l[2]];
  const focus = new THREE.Vector3(...p).distanceTo(new THREE.Vector3(...l)); const local: V3 = [p[0] - ox, p[1], p[2]];
  const content = S.render(t, local); const B = FOG[S.off];
  const duck = (fr: number) => { const tt = fr / FPS; for (const x of SENT) if (tt > x.start - 0.25 && tt < x.end + 0.35) return 0.045; return 0.09; };
  const zone = (tt: number) => SHOTS[shotIdx(tt)].off;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: cam.fov, position: p }} gl={{ antialias: true }}>
        <Rig p={p} l={l} fov={cam.fov} roll={0} />
        <color attach="background" args={[B.c]} /><fog attach="fog" args={[B.fog, B.n, B.f]} />
        <ShotAge.Provider value={s}><group position={[ox, 0, 0]} key={S.id}>{content}</group></ShotAge.Provider>
        <PostFX focus={Math.min(focus, 60)} range={Math.max(2.0, focus * 0.7)} bokeh={1.5} frame={f} grain={0.14} contrast={0.14} sat={0.16} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0) 54%, rgba(10,6,4,.4) 100%)" }} />
      <Captions t={t} />
      <Audio src={staticFile("elephant/narration.wav")} volume={1.3} />
      <Audio src={staticFile("music_cc0/field_of_dreams.mp3")} volume={duck} loop />
      <Audio src={staticFile("japan/real_sfx/birds_morning_874864.mp3")} volume={(fr) => (zone(fr / FPS) === O.zoo ? 0.2 : 0)} loop />
      <Audio src={staticFile("japan/real_sfx/wind_forest_854010.mp3")} volume={(fr) => (zone(fr / FPS) === O.zoo ? 0.07 : 0)} loop />
      {/* the elephant's words: deep synthesised voice (original), tied to the speech bubbles */}
      {[["annyong", 0.7], ["sit", 0], ["annyong", 0]].slice(0, 1).map(([w, at]) => <Sequence key={`w${w}${at}`} from={Math.round((at as number) * FPS)} layout="none"><Audio src={staticFile(`elephant/word_${w}.wav`)} volume={0.42} /></Sequence>)}
      {[["anja", ST[1] + 0.6], ["aniya", ST[1] + 2.0], ["choah", ST[1] + 3.4], ["annyong", ST[4] + 3.8]].map(([w, at]) => <Sequence key={`w${w}${at}`} from={Math.round((at as number) * FPS)} layout="none"><Audio src={staticFile(`elephant/word_${w}.wav`)} volume={0.42} /></Sequence>)}
      {[["annyong", 0], ["anja", 1], ["aniya", 2], ["nuo", 3], ["choah", 4]].map(([w, i]) => <Sequence key={`e${w}`} from={Math.round((ST[10] + 1.0 + (i as number) * 0.55) * FPS)} layout="none"><Audio src={staticFile(`elephant/word_${w}.wav`)} volume={0.34} /></Sequence>)}
      <Sequence from={Math.round((ST[5] + 1.2) * FPS)} layout="none"><Audio src={staticFile("elephant/rumble.wav")} volume={0.35} /></Sequence>
      <Sequence from={Math.round((ST[4] + 3.0) * FPS)} layout="none"><Audio src={staticFile("elephant/trumpet.wav")} volume={0.12} /></Sequence>
      {SND("scribble_pen", 0, ST[6] + 1.0, 0.18)}{SND("scribble_pen", 1, ST[6] + 3.0, 0.16)}{SND("paper_page", 0, ST[6] + 2.0, 0.14)}{SND("footsteps_grass", 0, ST[2], 0.1)}{SND("sigh_sad", 0, ST[3] + 0.6, 0.12)}{SND("pop_click_ui", 0, ST[1] + 0.6, 0.14)}{SND("pop_click_ui", 1, ST[1] + 2.0, 0.14)}{SND("pop_click_ui", 2, ST[1] + 3.4, 0.14)}{SND("reveal_riser", 0, ST[7] - 0.3, 0.1)}{SND("notification_ding", 0, ST[8] + 1.2, 0.12)}
      <Audio src={staticFile(sfx("office_ambience", 0))} volume={(fr) => (zone(fr / FPS) === O.lab ? 0.1 : 0)} loop />
      {SHOTS.slice(1).map((x, i) => SND("whoosh", i % 6, x.at - 0.1, 0.12))}
    </AbsoluteFill>
  );
};
export const ElephantThumb: React.FC = () => {
  OUT.k = 1.35; const { width, height } = useVideoConfig(); const ok = useAssets();
  if (!ok) return <AbsoluteFill style={{ background: "#2a1c14" }} />;
  const t = 1; const cm = FP([1.0, 2.05, 3.8], 3.2, -0.5, 0.05, 0.6, 42); const p: V3 = cm.p; const l: V3 = cm.l;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: 40, position: p }} gl={{ antialias: true }}>
        <Rig p={p} l={l} fov={42} roll={0} /><color attach="background" args={["#b8d4ea"]} /><fog attach="fog" args={["#bcd2e4", 90, 800]} />
        <Zoo t={t} /><Ele t={t} c={p} mouth={1} />
        <PostFX focus={5} range={3} bokeh={1.3} frame={0} grain={0.12} contrast={0.14} sat={0.18} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
