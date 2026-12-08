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
import { NumBoard } from "../svalbard/seeds";
import { sx6, loadSurfaces } from "./tx6";
import { Room, Sea, SkyDome, Submarine, HuelvaBeach, Cemetery, Briefcase, Canister, Uniform, OfficerCap, PocketLitter, ChartSheet, ChartArrow, Pin, chartXZ } from "./world";
import timing from "./timing.json";

export const FPS = 30;
export const MM_TOTAL = (timing as any).total as number;
const SENT = (timing as any).sentences as { text: string; start: number; end: number; words: { w: string; t0: number; t1: number }[] }[];
const ST = SENT.map((s) => s.start);
const PI = Math.PI;

const mk = (name: string, base: string, o: any) => { if (!LOOKS[name]) LOOKS[name] = { ...(LOOKS as any)[base], ...o, toon: true }; };
mk("navyA", "gendarme", { hat: "cap", hatColor: "#1e2a44", shirt: "#26344f", shirtShade: "#141c30", shirtHi: "#4a5e8e", mustache: false, pattern: undefined });
mk("navyB", "ombud", { shirt: "#5a5a48", shirtShade: "#3a3a2c", shirtHi: "#8a8a6a", bowtie: undefined, pattern: undefined });
mk("gerA", "gendarme", { hat: "cap", hatColor: "#4a525a", hatBand: "#7a8088", shirt: "#5a6458", shirtShade: "#3a4238", shirtHi: "#8a9684", mustache: false });
mk("gerB", "victor", { hat: undefined, shirt: "#6a6e72", shirtShade: "#44484c", shirtHi: "#9a9ea4", bowtie: undefined, mustache: false, glasses: true });
mk("fisher", "gus", { hatColor: "#c8a868", hatBand: "#7a5a2a", shirt: "#e8e4d4", shirtShade: "#b8b4a0", shirtHi: "#ffffff", pattern: "stripes" });
mk("spaOff", "victor", { hat: undefined, shirt: "#2a2a30", shirtShade: "#16161a", shirtHi: "#505058" });
mk("hist", "ned", { shirt: "#8a5a4a", shirtShade: "#5e3a30", shirtHi: "#b88a78", pattern: undefined });

type Cam = { p: V3; l: V3; fov: number; roll?: number };
const lv = (a: number[], b: number[], k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] as V3;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x: number) => x * x * (3 - 2 * x);
const ez = (u: number) => { const k = clamp(u); return 0.55 * k + 0.45 * sm(k); };
const K = (l: [number, string][]): FaceKey[] => l.map(([t, e]) => ({ t, e }));
const TINT = "#f0e8d8";
const ch = (id: string, look: string, t: number, p: V3, c: V3, seed: number, keys: FaceKey[], extra: Partial<React.ComponentProps<typeof Char>> = {}) =>
  <Char key={id} look={look} t={t} p={p} cam={c} scale={1.15} tint={TINT} seed={seed} face={facePerf(keys, t, seed)} {...extra} />;

const O = { beach: 0, london: 200, berlin: 400, sea: 600, grave: 800, arch: 1000, deck: 1200 };
let CUR: { c: string; fog: string; n: number; f: number } | null = null;
const bg = (c: string, fogc: string, n = 40, f = 160) => { CUR = { c, fog: fogc, n, f }; return null; };
type Shot = { id: string; at: number; off: number; cam: (u: number, t: number) => Cam; render: (t: number, c: V3) => React.ReactNode };

/** chart table in the middle of a room: dark wood, the Mediterranean chart, pins and arrows */
const TABLE_Z = -3.3;
const TableChart: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => (
  <group position={[0, 0, TABLE_Z]}>
    <Bx g={[4.9, 0.12, 2.5]} p={[0, 0.88, 0]} m={M("#ffffff", null, 0.45, undefined, 1, {})} />
    <mesh position={[0, 0.9, 0]} castShadow receiveShadow><boxGeometry args={[4.9, 0.1, 2.5]} /><meshStandardMaterial color="#4a2c16" roughness={0.45} metalness={0.05} /></mesh>
    {[[-2.2, -1.1], [2.2, -1.1], [-2.2, 1.1], [2.2, 1.1]].map(([x, z], i) => <Bx key={i} g={[0.16, 0.86, 0.16]} p={[x, 0.43, z]} m={M("#3a2410", null, 0.5)} />)}
    <ChartSheet W={4.2} y={0.955} />
    <group position={[0, 0.955, 0]}>{children}</group>
    <Ph id="desk_lamp_arm_01" p={[2.15, 0.95, -0.95]} h={0.7} r={-0.9} emissive={0.7} /><Ph id="vintage_oil_lamp" p={[-2.2, 0.95, 0.9]} h={0.32} />
    <pointLight color="#ffd890" intensity={20} distance={6} decay={1.7} position={[1.9, 2.0, -0.6]} />
  </group>
);
const px = (lon: number, lat: number): V3 => { const [x, z] = chartXZ(lon, lat, 4.2); return [x, 0, z]; };
const room = (kind: "london" | "berlin" | "archive", t: number, extra?: React.ReactNode, o: { chart?: boolean; desk?: boolean } = {}) => <>{bg(kind === "berlin" ? "#5a626a" : "#8a7a5a", kind === "berlin" ? "#6a727a" : "#9a8a68", 14, 44)}<Env /><Room kind={kind} t={t} chart={o.chart ?? true} desk={o.desk ?? true} />{extra}</>;
const DAWN = (t: number, extra?: React.ReactNode, back = true) => <>{bg("#f0c8a8", "#f2d2b8", 120, 760)}<Env dusk={1} />{extra}{back ? <directionalLight color="#ffd0a0" intensity={2.4} position={[-20, 9, -30]} /> : null}<directionalLight color="#c8d8ff" intensity={back ? 1.5 : 0.7} position={[-10, 7, 24]} /><hemisphereLight args={["#cfdcf0", "#8a7a60", 0.9]} /></>;

const SHOTS: Shot[] = [
  { id: "hook-sea", at: 0, off: O.beach, cam: (u) => ({ p: lv([0.4, 0.5, 0.6], [-0.3, 0.45, 1.6], ez(u)), l: [-0.5, 0.35, 6.4], fov: 52 }), render: (t) => DAWN(t, <HuelvaBeach t={t} />, false) },
  { id: "hook-case", at: 3.0, off: O.london, cam: (u) => ({ p: lv([1.3, 1.7, -1.6], [0.6, 1.5, -2.0], ez(u)), l: [0.2, 1.05, TABLE_Z], fov: 46 }), render: (t) => room("london", t, <><Briefcase p={[0, 0.95, TABLE_Z]} r={[0, 0.25, 0]} chain={1} /><OfficerCap p={[-0.95, 0.95, TABLE_Z - 0.1]} r={0.5} /></>) },
  { id: "chart-obvious", at: ST[1], off: O.london, cam: (u) => ({ p: lv([0, 3.4, -0.6], [0.6, 2.8, -1.4], ez(u)), l: [0.2, 0.95, TABLE_Z], fov: 50 }), render: (t) => { const k = clamp((t - ST[1] - 0.8) / 1.8); return room("london", t, <TableChart t={t}><group>{(() => { const [x, , z] = px(14.0, 37.6); return <Pin p={[x, 0, z]} color="#e03a2a" t={t} s={1.3} />; })()}<ChartArrow from={[10.2, 36.0]} to={[13.6, 37.3]} W={4.2} k={k} color="#e03a2a" lift={0.5} /></group></TableChart>, { desk: false, chart: true }); } },
  { id: "chart-officers", at: ST[1] + 3.2, off: O.london, cam: (u) => ({ p: lv([0.3, 1.7, 0.3], [0.0, 1.8, -0.5], ez(u)), l: [0, 1.5, TABLE_Z - 0.6], fov: 52 }), render: (t, c) => room("london", t, <><TableChart t={t} />{ch("navyA", "navyA", t, [-1.0, 0, TABLE_Z - 1.5], c, 11, K([[0, "smug"], [ST[1] + 5.0, "laugh"]]))}{ch("navyB", "navyB", t, [1.0, 0, TABLE_Z - 1.6], c, 12, K([[0, "deadpan"], [ST[1] + 4.2, "smirk"]]))}</>, { desk: false }) },
  { id: "berlin-look", at: ST[2], off: O.berlin, cam: (u) => ({ p: lv([-0.6, 2.3, 0.4], [0.6, 2.4, -1.4], ez(u)), l: [1.0, 2.5, -6.2], fov: 56 }), render: (t, c) => room("berlin", t, <>{ch("gerA", "gerA", t, [0.9, 0, -4.2], c, 21, K([[0, "worried"], [ST[2] + 2.2, "thinking"]]), { pose: "point" })}{ch("gerB", "gerB", t, [2.7, 0, -4.4], c, 22, K([[0, "deadpan"], [ST[2] + 3.0, "worried"]]))}</>) },
  { id: "canister", at: ST[3], off: O.london, cam: (u) => ({ p: lv([-3.2, 1.8, -0.4], [-1.8, 1.6, -0.6], ez(u)), l: [-0.2, 0.8, -3.6], fov: 54 }), render: (t, c) => room("london", t, <><Canister p={[-0.6, 0.0, -3.0]} r={[0, 0.5, 0]} t={t} /><Uniform p={[2.2, 0, -5.2]} />{ch("navyA", "navyA", t, [-2.4, 0, -4.4], c, 11, K([[0, "deadpan"]]))}{ch("navyB", "navyB", t, [1.0, 0, -4.2], c, 12, K([[0, "serious"], [ST[3] + 3.0, "smug"]]))}</>, { desk: false }) },
  { id: "uniform", at: ST[3] + 3.6, off: O.london, cam: (u) => ({ p: lv([3.4, 1.9, -1.6], [2.9, 1.8, -2.4], ez(u)), l: [2.2, 1.5, -5.2], fov: 46 }), render: (t) => room("london", t, <><Uniform p={[2.2, 0, -5.2]} /><OfficerCap p={[1.0, 0.95, -4.6]} r={0.4} /><Ph id="WoodenTable_03" p={[1.0, 0, -4.6]} h={0.95} /></>, { desk: false }) },
  { id: "litter-a", at: ST[4], off: O.london, cam: (u) => ({ p: lv([0.1, 2.1, TABLE_Z + 1.5], [-0.3, 1.9, TABLE_Z + 0.9], ez(u)), l: lv([0.2, 0.95, TABLE_Z], [-0.4, 0.95, TABLE_Z], u), fov: 48 }), render: (t) => room("london", t, <><PocketLitter p={[0, 0.95, TABLE_Z]} /></>) },
  { id: "litter-ring", at: ST[4] + 3.4, off: O.london, cam: (u) => ({ p: lv([0.0, 1.35, TABLE_Z + 0.5], [-0.15, 1.2, TABLE_Z + 0.2], ez(u)), l: [-0.2, 0.98, TABLE_Z - 0.38], fov: 44 }), render: (t) => room("london", t, <><PocketLitter p={[0, 0.95, TABLE_Z]} /></>) },
  { id: "litter-ticket", at: ST[4] + 5.6, off: O.london, cam: (u) => ({ p: lv([0.9, 1.6, TABLE_Z + 0.8], [0.6, 1.45, TABLE_Z + 0.9], ez(u)), l: [0.45, 0.97, TABLE_Z + 0.4], fov: 46 }), render: (t) => room("london", t, <><PocketLitter p={[0, 0.95, TABLE_Z]} /></>) },
  { id: "case-chain", at: ST[5], off: O.london, cam: (u) => ({ p: lv([-0.5, 1.3, TABLE_Z + 1.2], [0.7, 1.25, TABLE_Z + 1.3], ez(u)), l: [0.1, 1.1, TABLE_Z], fov: 44 }), render: (t) => room("london", t, <><Briefcase p={[0, 0.95, TABLE_Z]} r={[0, 0.2, 0]} chain={1} /><mesh position={[0.1, 1.0, TABLE_Z + 0.4]} rotation={[-PI / 2, 0, 0.3]}><planeGeometry args={[0.5, 0.7]} /><meshStandardMaterial map={sx6("loveLetter")} roughness={0.9} /></mesh></>) },
  { id: "sub-wide", at: ST[6], off: O.sea, cam: (u) => ({ p: lv([-16, 2.4, 14], [-13, 2.0, 12], ez(u)), l: [0, 1.8, 0], fov: 52 }), render: (t) => { const rise = clamp((t - ST[6]) / 1.6); return DAWN(t, <><><SkyDome sun={[0, 11, -760]} /><Sea t={t} w={320} d={320} zc={0} shore={false} amp={0.12} tint="#6f9ab8" /></><Submarine p={[0, -1.6 + ez(rise) * 1.6, 0]} r={0} t={t} /></>); } },
  { id: "sub-deck", at: ST[6] + 2.9, off: O.deck, cam: (u) => ({ p: lv([1.0, 2.3, 4.6], [-0.6, 2.1, 3.8], ez(u)), l: [-3.2, 1.8, 0], fov: 50 }), render: (t, c) => DAWN(t, <><><SkyDome sun={[0, 11, -760]} /><Sea t={t} w={320} d={320} zc={0} shore={false} amp={0.12} tint="#6f9ab8" /></><Submarine p={[0, 0, 0]} r={0} t={t} /><group position={[0, 0.2 + Math.sin(t * 0.7) * 0.05, 0]}><Canister p={[-3.4, 1.62, 0]} t={t} />{ch("navyA", "navyA", t, [-1.5, 1.6, 0.95], c, 31, K([[0, "serious"]]), { scale: 1.0 })}{ch("navyB", "navyB", t, [-5.4, 1.6, -0.95], c, 32, K([[0, "serious"], [ST[6] + 3.4, "sad"]]), { scale: 1.0 })}</group></>) },
  { id: "fisher", at: ST[7], off: O.beach, cam: (u) => ({ p: lv([0.6, 1.3, 8.0], [0.9, 1.25, 6.8], ez(u)), l: [0.9, 1.1, 3.0], fov: 50 }), render: (t, c) => DAWN(t, <><HuelvaBeach t={t} />{ch("fisher", "fisher", t, [0.9, 0, 3.0], c, 41, K([[0, "surprised"], [ST[7] + 1.6, "worried"]]), { pose: "point" })}</>, false) },
  { id: "spain-papers", at: ST[7] + 2.7, off: O.berlin, cam: (u) => ({ p: lv([0.7, 1.6, 0.9], [0.7, 1.55, 0.2], ez(u)), l: [0.7, 1.3, -3.6], fov: 52 }), render: (t, c) => room("berlin", t, <>{ch("spaOff", "spaOff", t, [-0.1, 0, -3.6], c, 42, K([[0, "deadpan"], [ST[7] + 3.4, "smug"]]), { pose: "hold", handR: <Bx g={[0.34, 0.02, 0.24]} p={[0, -0.05, 0.12]} m={M("#f0e8d0", null, 0.8)} /> })}{ch("gerA", "gerA", t, [1.5, 0, -3.6], c, 21, K([[0, "interested"], [ST[7] + 3.6, "smile"]]))}</>) },
  { id: "believed", at: ST[8], off: O.berlin, cam: (u) => ({ p: lv([0.4, 2.2, 1.2], [1.2, 2.2, 0.2], ez(u)), l: [1.2, 2.2, -5.6], fov: 54 }), render: (t, c) => room("berlin", t, <>{ch("gerA", "gerA", t, [2.0, 0, -4.4], c, 21, K([[0, "satisfied"]]), { pose: "point" })}{ch("gerB", "gerB", t, [0.2, 0, -4.2], c, 22, K([[0, "interested"], [ST[8] + 1.8, "smile"]]))}</>) },
  { id: "troops", at: ST[8] + 2.3, off: O.london, cam: (u) => ({ p: lv([-0.2, 5.0, TABLE_Z + 1.6], [0.4, 4.6, TABLE_Z + 1.2], ez(u)), l: [0.2, 0.95, TABLE_Z - 0.05], fov: 54 }), render: (t) => { const k = clamp((t - ST[8] - 2.5) / 1.6); return room("london", t, <TableChart t={t}>{(() => { const a = px(22.2, 39.3), b = px(9, 40.1); return <><Pin p={[a[0], 0, a[2]]} color="#4a6aa0" t={t} s={1.2} /><Pin p={[b[0], 0, b[2]]} color="#4a6aa0" t={t} s={1.2} /></>; })()}<ChartArrow from={[12, 48]} to={[22.2, 39.8]} W={4.2} k={k} color="#7a96c8" lift={0.5} bow={-0.4} /><ChartArrow from={[9, 47]} to={[9, 40.6]} W={4.2} k={k} color="#7a96c8" lift={0.4} /></TableChart>, { desk: false }); } },
  { id: "landing", at: ST[9], off: O.london, cam: (u) => ({ p: lv([0.2, 5.0, TABLE_Z + 1.6], [-0.4, 4.4, TABLE_Z + 1.2], ez(u)), l: [0.1, 0.95, TABLE_Z - 0.05], fov: 54 }), render: (t) => { const k = clamp((t - ST[9] - 0.8) / 1.8); return room("london", t, <TableChart t={t}>{(() => { const s = px(14.0, 37.6); return <Pin p={[s[0], 0, s[2]]} color="#3a8ae0" t={t} s={1.3} />; })()}<ChartArrow from={[10.2, 35.8]} to={[13.6, 37.3]} W={4.2} k={k} color="#4ab0ff" lift={0.45} /><ChartArrow from={[14.4, 35.5]} to={[14.3, 37.0]} W={4.2} k={k} color="#4ab0ff" lift={0.3} /><ChartArrow from={[20, 31]} to={[15.0, 36.9]} W={4.2} k={k} color="#4ab0ff" lift={0.5} bow={-0.4} /></TableChart>, { desk: false }); } },
  { id: "zero", at: ST[9] + 3.0, off: O.london, cam: (u) => ({ p: lv([0.2, 2.5, 1.0], [0.0, 2.55, 0.2], ez(u)), l: [0, 2.5, -5.2], fov: 50 }), render: (t) => room("london", t, <group position={[0, 2.5, -5.6]}><NumBoard value={0} digits={1} s={1.6} /></group>) },
  { id: "grave-a", at: ST[10], off: O.grave, cam: (u) => ({ p: lv([3.6, 1.6, 10], [1.4, 1.3, 6.4], ez(u)), l: [0, 1.2, 1.2], fov: 50 }), render: (t) => <>{bg("#0a1030", "#1a2250", 30, 160)}<Cemetery t={t} /></> },
  { id: "archive", at: ST[11], off: O.arch, cam: (u) => ({ p: lv([-0.8, 1.9, 0.4], [0.2, 1.75, -0.2], ez(u)), l: [0, 1.4, -3.4], fov: 50 }), render: (t, c) => room("archive", t, <>{ch("hist", "hist", t, [-0.2, 0, -4.3], c, 51, K([[0, "interested"], [ST[11] + 3.2, "surprised"]]), { pose: "hold" })}<Bx g={[0.7, 0.04, 0.95]} p={[0.5, 0.97, -3.4]} m={M("#c8a468", null, 0.8)} r={[0, 0.2, 0]} /><mesh position={[0.5, 1.0, -3.4]} rotation={[-PI / 2, 0, 0.2]}><planeGeometry args={[0.66, 0.9]} /><meshStandardMaterial map={sx6("fileCover")} roughness={0.85} /></mesh><Ph id="magnifying_glass_01" p={[1.1, 0.95, -3.1]} h={0.1} r={0.8} /></>, { chart: false }) },
  { id: "archive-year", at: ST[11] + 3.0, off: O.arch, cam: (u) => ({ p: lv([0.1, 2.6, 0.8], [0.0, 2.7, 0.1], ez(u)), l: [0, 2.6, -5.4], fov: 50 }), render: (t) => room("archive", t, <group position={[0, 2.6, -5.5]}><NumBoard value={1996} digits={4} s={0.62} /></group>, { chart: false }) },
  { id: "plate", at: ST[12], off: O.grave, cam: (u) => ({ p: lv([0.6, 1.15, 4.4], [0.0, 7.0, 17], ez(u) * ez(u)), l: lv([0, 1.4, 1.2], [0, 9.0, -30], ez(u) * ez(u)), fov: 50 }), render: (t) => <>{bg("#0a1030", "#1a2250", 30, 200)}<Cemetery t={t} plate={clamp((t - ST[12] - 1.6) / 1.2)} /></> },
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
const PH_IDS = ["wooden_bookshelf_worn", "vintage_grandfather_clock_01", "drawer_cabinet", "hanging_picture_frame_01", "hanging_picture_frame_02", "wall_clock", "metal_trash_can", "potted_plant_02", "WoodenTable_03", "desk_lamp_arm_01", "binder_notebook", "vintage_oil_lamp", "WoodenChair_01", "hanging_industrial_lamp", "magnifying_glass_01", "steel_frame_shelves_02", "cardboard_box_01"];
export const useAssets = () => {
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("assets"); Promise.all([loadFonts(), loadModels(), loadSurfaces(["wood_floor", "wood_floor_worn", "concrete_floor_worn_001", "painted_plaster_wall", "grey_plaster", "dark_wood", "weathered_planks", "weathered_brown_planks"]), loadPh(PH_IDS)]).then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  return ok;
};
const SND = (cat: string, i: number, at: number, vol: number) => <Sequence key={`${cat}${i}${at}`} from={Math.max(0, Math.round(at * FPS))} layout="none"><Audio src={staticFile(sfx(cat, i))} volume={vol} /></Sequence>;
export const MincemeatVideo: React.FC = () => {
  OUT.k = 1.35;
  const f = useCurrentFrame(); const { width, height } = useVideoConfig(); const t = f / FPS; const ok = useAssets();
  if (!ok) return <AbsoluteFill style={{ background: "#0a0e1c" }} />;
  const si = shotIdx(t); const S = SHOTS[si]; const d = (SHOTS[si + 1]?.at ?? MM_TOTAL) - S.at; const s = t - S.at; const u = clamp(s / d);
  const cam = S.cam(u, t); const ox = S.off; const jit = (a: number) => Math.sin(t * 0.9 + a) * 0.01;
  const p: V3 = [cam.p[0] + ox + jit(0), cam.p[1] + jit(1), cam.p[2] + jit(2)]; const l: V3 = [cam.l[0] + ox, cam.l[1] + jit(3) * 0.5, cam.l[2]];
  const focus = new THREE.Vector3(...p).distanceTo(new THREE.Vector3(...l)); const local: V3 = [p[0] - ox, p[1], p[2]];
  CUR = null; const content = S.render(t, local); const B = CUR as { c: string; fog: string; n: number; f: number } | null;
  const duck = (fr: number) => { const tt = fr / FPS; for (const x of SENT) if (tt > x.start - 0.25 && tt < x.end + 0.35) return 0.05; return 0.1; };
  const outdoor = (tt: number) => { const o = SHOTS[shotIdx(tt)].off; return o === O.beach || o === O.sea || o === O.deck; };
  const night = (tt: number) => SHOTS[shotIdx(tt)].off === O.grave;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: cam.fov, position: p }} gl={{ antialias: true }}>
        <Rig p={p} l={l} fov={cam.fov} roll={(cam.roll ?? 0) + Math.sin(t * 0.6) * 0.004} />
        <color attach="background" args={[B ? B.c : "#000"]} />{B ? <fog attach="fog" args={[B.fog, B.n, B.f]} /> : null}
        <ShotAge.Provider value={s}><group position={[ox, 0, 0]} key={S.id}>{content}</group></ShotAge.Provider>
        <PostFX focus={Math.min(focus, 60)} range={Math.max(2.0, focus * 0.7)} bokeh={1.6} frame={f} grain={0.16} contrast={0.14} sat={0.12} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0) 52%, rgba(6,6,12,.46) 100%)" }} />
      <Captions t={t} />
      <Audio src={staticFile("mincemeat/narration.wav")} volume={1} />
      <Audio src={staticFile("music_cc0/dark_rainy_night.mp3")} volume={duck} loop />
      <Audio src={staticFile(sfx("sea_waves", 0))} volume={(fr) => (outdoor(fr / FPS) ? 0.3 : 0)} loop />
      <Audio src={staticFile(sfx("office_ambience", 0))} volume={(fr) => { const tt = fr / FPS; return !outdoor(tt) && !night(tt) ? 0.12 : 0; }} loop />
      <Audio src={staticFile("japan/real_sfx/crickets_evening_746366.mp3")} volume={(fr) => (night(fr / FPS) ? 0.2 : 0)} loop />
      <Audio src={staticFile("japan/real_sfx/birds_morning_874864.mp3")} volume={(fr) => { const tt = fr / FPS; return tt < 3 || (tt > ST[7] && tt < ST[7] + 2.7) ? 0.18 : 0; }} loop />
      {SHOTS.slice(1).map((x, i) => SND("whoosh", i % 6, x.at - 0.1, 0.16))}
      {SND("stinger_suspense", 0, 0.2, 0.3)}{SND("metal_clang_soft", 0, 3.4, 0.2)}
      {SND("paper_page", 0, ST[4] + 0.2, 0.35)}{SND("paper_page", 1, ST[4] + 2.0, 0.3)}{SND("pop_click_ui", 0, ST[4] + 3.6, 0.3)}{SND("cloth_rustle", 0, ST[4] + 5.7, 0.3)}
      {SND("metal_clang_soft", 1, ST[5] + 0.5, 0.25)}{SND("metal_clang_soft", 2, ST[5] + 1.6, 0.18)}
      {SND("typing_keyboard", 0, ST[2] + 0.4, 0.25)}{SND("scribble_pen", 0, ST[7] + 3.0, 0.3)}{SND("typing_keyboard", 1, ST[8] + 0.2, 0.3)}
      {SND("ship_horn", 0, ST[6] + 0.3, 0.14)}{SND("door_creak_slam", 0, ST[6] + 3.1, 0.3)}{SND("water_drip", 0, ST[6] + 4.2, 0.3)}
      {SND("reveal_riser", 0, ST[9] + 2.4, 0.3)}{SND("boom_hit_cinematic", 0, ST[9] + 3.0, 0.3)}{SND("heartbeat", 0, ST[12] + 0.2, 0.25)}{SND("bell_temple", 0, ST[12] + 1.6, 0.25)}
      {SND("clock_tick", 0, ST[1] + 6.0, 0.25)}{SND("sparkle_magic", 0, ST[12] + 2.8, 0.18)}{SND("pop_click_ui", 1, ST[11] + 3.2, 0.3)}
    </AbsoluteFill>
  );
};
export const MincemeatThumb: React.FC = () => {
  OUT.k = 1.35; const { width, height } = useVideoConfig(); const ok = useAssets();
  if (!ok) return <AbsoluteFill style={{ background: "#0a0e1c" }} />;
  const t = 2; const p: V3 = [0.9, 1.5, -2.0]; const l: V3 = [-0.05, 1.08, TABLE_Z];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: 46, position: p }} gl={{ antialias: true }}>
        <Rig p={p} l={l} fov={46} roll={0} />
        {room("london", t, <><Briefcase p={[0, 0.95, TABLE_Z]} r={[0, 0.25, 0]} chain={1} /><OfficerCap p={[-0.95, 0.95, TABLE_Z - 0.1]} r={0.5} /></>)}
        <PostFX focus={2.2} range={2.2} bokeh={1.4} frame={0} grain={0.14} contrast={0.14} sat={0.14} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
