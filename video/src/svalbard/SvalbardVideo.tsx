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
import { sx3 } from "./tx3";
import { Char, ShotAge, Bx, Cy, Sp, M, Glow, type V3 } from "../eiffel/kit";
import { facePerf, type FaceKey } from "../full/face";
import { stx } from "../showcase/tx";
import { Env } from "../jar/pot";
import { sfx } from "../sfx";
import { ArcticNight, PLAT } from "./arctic";
import { MountainCutaway } from "./cutaway";
import { VaultHall, WreckedBank } from "./world";
import { SeedTable, JarPair, NumBoard, Globe, loadEarth } from "./seeds";
import { Farm } from "./farm";
import { DetailedOffice } from "../showcase/scenes1";
import "./tx3";
import timing from "../svalbard-vault/timing.json";

export const FPS = 30;
export const SV_TOTAL = (timing as any).total as number;
const SENT = (timing as any).sentences as { text: string; start: number; end: number; words: { w: string; t0: number; t1: number }[] }[];
const ST = SENT.map((s) => s.start);

// extra characters (toon looks cloned from the existing kit)
const mk = (name: string, base: string, o: any) => { if (!LOOKS[name]) LOOKS[name] = { ...(LOOKS as any)[base], ...o, toon: true }; };
mk("engA", "jo", { hat: "cap", hatColor: "#f08a1a", shirt: "#e8782a", shirtShade: "#a84a14", shirtHi: "#ffa860", pattern: "stripes" });
mk("engB", "coupon", { hat: "cap", hatColor: "#f2d030", shirt: "#3a6ab8", shirtShade: "#24448a", shirtHi: "#7aa0e0" });
mk("sciA", "granny", { shirt: "#f2f4f6", shirtShade: "#c8ccd4", shirtHi: "#ffffff", pattern: undefined });
mk("sciB", "sam", { shirt: "#f2f4f6", shirtShade: "#c8ccd4", shirtHi: "#ffffff", pattern: undefined, glasses: true });
mk("guard", "honestC", { hat: "cap", hatColor: "#2a3a5a", shirt: "#3a4a6a", shirtShade: "#24304a", shirtHi: "#6a7aa0" });

type Cam = { p: V3; l: V3; fov: number; roll?: number };
const lv = (a: number[], b: number[], k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] as V3;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x: number) => x * x * (3 - 2 * x);
const ez = (u: number) => { const k = clamp(u); return 0.55 * k + 0.45 * sm(k); };
const K = (l: [number, string][]): FaceKey[] => l.map(([t, e]) => ({ t, e }));
const TINT = "#e8f0ff"; const TINTW = "#fff0dc";
const ch = (id: string, look: string, t: number, p: V3, c: V3, seed: number, keys: FaceKey[], extra: Partial<React.ComponentProps<typeof Char>> = {}) =>
  <Char key={id} look={look} t={t} p={p} cam={c} scale={1.15} tint={TINT} seed={seed} face={facePerf(keys, t, seed)} {...extra} />;

const O = { hill: 0, cut: 200, hall: 400, table: 600, map: 800, news: 1000, syr: 1200, field: 1400, jars: 1600, count: 1800 };
let CUR: { c: string; fog: string; n: number; f: number } | null = null;
const bg = (c: string, fogc: string, n = 40, f = 160) => { CUR = { c, fog: fogc, n, f }; return null; };
type Shot = { id: string; at: number; off: number; cam: (u: number, t: number) => Cam; render: (t: number, c: V3) => React.ReactNode; fx?: { range?: number; bokeh?: number; sat?: number; contrast?: number } };

const HILL = (t: number, c: V3, extra?: React.ReactNode) => <>{bg("#0b1431", "#2a3c6e", 120, 640)}<ArcticNight t={t} />{extra}</>;
const OFFICE = (t: number, extra?: React.ReactNode, o: { desk?: boolean } = {}) => <>{bg("#d8c9a6", "#e8d9b8", 18, 46)}<Env /><DetailedOffice t={t} char={false} desk={o.desk ?? true} /><hemisphereLight args={["#ffe9c8", "#8a7458", 0.55]} /><pointLight color="#ffd08a" intensity={36} distance={14} decay={1.6} position={[1.5, 3.2, -1]} /><pointLight color="#9fd8d0" intensity={20} distance={14} decay={1.7} position={[-5, 2.4, 1]} />{extra}</>;
const SHOTS: Shot[] = [
  { id: "estab", at: 0, off: O.hill, cam: (u) => ({ p: lv([-34, 10, 50], [-15, 6.4, 24], ez(u)), l: lv([0, 16, -40], [0, 5.5, -12], ez(u)), fov: 56 }), render: (t) => HILL(t, [0, 0, 0]) },
  { id: "cutaway", at: 3.3, off: O.cut, cam: (u) => ({ p: lv([-3, -2.4, 13], [1.5, -2.4, 11], ez(u)), l: lv([-1, -2.6, 0], [2, -2.6, 0], u), fov: 54 }), render: (t) => <>{bg("#070d24", "#1a2a5a", 60, 420)}<MountainCutaway t={t} /><Env dusk={1} /></> },
  { id: "door", at: 7.0, off: O.hill, cam: (u) => ({ p: lv([1.2, 4.9, 1.2], [0.6, 4.5, -0.4], ez(u)), l: [0, 3.1, -6.0], fov: 56 }), render: (t) => HILL(t, [0, 0, 0], ch("engA", "engA", t, [0.1, PLAT, -2.9], [1.4, 3.0, 1], 3, K([[0, "grin"]]), { scale: 1.2 })) },
  { id: "map", at: ST[1] + 3.6, off: O.map, cam: (u) => ({ p: lv([0, 0.8, 12], [0, 0.8, 10], ez(u)), l: [0, 0.9, 0], fov: 52 }), render: (t) => <>{bg("#050912", "#050912", 60, 200)}<Globe t={t} arcs={0} /><NumBoard value={2008} digits={4} p={[0, 4.7, 0.6]} s={0.8} /></> },
  { id: "hall", at: ST[2], off: O.hall, cam: (u) => ({ p: lv([0.4, 1.7, 7.6], [0.2, 1.6, 1.6], ez(u)), l: lv([0, 1.6, -8], [0, 1.6, -9], u), fov: 62 }), render: (t) => <>{bg("#b8d4ea", "#cfe4f6", 6, 36)}<VaultHall t={t} /></> },
  { id: "seeds", at: ST[2] + 3.4, off: O.table, cam: (u) => ({ p: lv([-0.6, 1.8, 3.0], [1.0, 1.7, 2.4], ez(u)), l: lv([-0.4, 1.0, -1.2], [1.3, 1.0, -1.2], u), fov: 52 }), render: (t, c) => OFFICE(t, <group position={[0, 0, -1.2]}><SeedTable /></group>, { desk: false }) },
  { id: "threats", at: ST[3], off: O.map, cam: (u) => ({ p: lv([0, 0.6, 12.5], [0, 0.6, 10], ez(u)), l: [0, 0.9, 0], fov: 52 }), render: (t) => { const k = clamp((t - ST[3] - 0.8) / 4.2); return <>{bg("#050912", "#050912", 60, 200)}<Globe t={t} arcs={k} /></>; } },
  { id: "jars", at: ST[3] + 4.0, off: O.jars, cam: (u) => ({ p: lv([0.5, 2.4, 3.6], [0.1, 2.0, 2.6], ez(u)), l: [0, 1.1, -1.2], fov: 56 }), render: (t, c) => OFFICE(t, <><group position={[0, 0, -1.2]}><JarPair /></group>{ch("sciB", "sciB", t, [0, 0, -2.5], c, 21, K([[0, "worried"], [ST[3] + 5.5, "relieved"]]), { tint: TINTW })}</>, { desk: false }) },
  { id: "rock", at: ST[4], off: O.hill, cam: (u) => ({ p: lv([-13, 4.6, 3], [-9, 4.0, 4.6], ez(u)), l: [-1, 4.2, -9], fov: 58 }), render: (t, c) => HILL(t, c, <>{ch("engA", "engA", t, [-4.6, PLAT, -2.6], c, 3, K([[0, "grin"]]))}{ch("engB", "engB", t, [-2.9, PLAT, -2.9], c, 4, K([[0, "smug"]]))}</>) },
  { id: "frost", at: ST[4] + 3.4, off: O.cut, cam: (u) => ({ p: lv([-7.4, -3.0, 9], [-8.2, -2.8, 6.6], ez(u)), l: [-8.2, -2.8, 0], fov: 50 }), render: (t) => <>{bg("#070d24", "#1a2a5a", 60, 420)}<MountainCutaway t={t} reveal={clamp((t - ST[4] - 3.4) / 2.4)} /><Env dusk={1} /></> },
  { id: "boxes", at: ST[5], off: O.hall, cam: (u) => ({ p: lv([-0.4, 1.5, 3.2], [-0.2, 1.4, 1.8], ez(u)), l: [-2.45, 1.3, -1.0], fov: 54 }), render: (t, c) => <>{bg("#b8d4ea", "#cfe4f6", 6, 36)}<VaultHall t={t} />{ch("engB", "engB", t, [0.3, 0, -0.8], c, 31, K([[0, "smile"]]), { tint: TINTW })}</> },
  { id: "safe", at: ST[5] + 3.4, off: O.hall, cam: (u) => ({ p: lv([2.2, 1.6, 2.6], [1.2, 1.6, 1.0], ez(u)), l: [-2.3, 1.6, -3.0], fov: 56 }), render: (t, c) => <>{bg("#b8d4ea", "#cfe4f6", 6, 36)}<VaultHall t={t} />{ch("guard", "guard", t, [1.2, 0, -1.2], c, 33, K([[0, "deadpan"], [ST[5] + 4.2, "smug"]]), { tint: TINTW })}</> },
  { id: "yawn", at: ST[6], off: O.hall, cam: (u) => ({ p: lv([0.6, 1.6, 5.4], [0.3, 1.5, 4.2], ez(u)), l: [0, 1.4, -1.0], fov: 54 }), render: (t, c) => <>{bg("#b8d4ea", "#cfe4f6", 6, 36)}<VaultHall t={t} racks={false} len={20} /><Ph id="modern_arm_chair_01" p={[0.2, 0, 0.0]} h={1.2} r={Math.PI} />{ch("guard", "guard", t, [0.2, 0, -0.7], c, 41, K([[0, "sleepy"], [ST[6] + 1.2, "laugh"]]), { tint: TINTW })}<mesh position={[2.9, 2.4, -1.5]} rotation={[0, -Math.PI / 2, 0]}><circleGeometry args={[0.5, 32]} /><meshStandardMaterial map={stx("clock")} roughness={0.4} /></mesh></> },
  { id: "year", at: ST[7], off: O.count, cam: (u) => ({ p: lv([0, 2.5, 3.4], [0, 2.5, 2.2], ez(u)), l: [0, 2.6, -4.7], fov: 52 }), render: (t) => { const k = clamp((t - ST[7] - 1.0) / 0.6); const v = k < 0.5 ? 2008 : 2015; return OFFICE(t, <group position={[-0.2, 2.95, -4.0]}><NumBoard value={v} digits={4} s={0.8} /></group>); } },
  { id: "bank", at: ST[8], off: O.syr, cam: (u) => ({ p: lv([-1.0, 2.4, 7.4], [0.4, 2.0, 5.6], ez(u)), l: [0.4, 1.6, -3], fov: 58 }), render: (t, c) => <>{bg("#8a7a62", "#a89878", 10, 46)}<WreckedBank t={t} />{ch("sciA", "sciA", t, [-0.9, 0, -0.6], c, 51, K([[0, "worried"], [ST[8] + 2.8, "sad"]]), { tint: TINTW })}{ch("sciB", "sciB", t, [1.3, 0, -1.2], c, 52, K([[0, "worried"], [ST[8] + 3.2, "sad"]]), { tint: TINTW })}</> },
  { id: "ask", at: ST[8] + 4.6, off: O.syr, cam: (u) => ({ p: lv([-0.4, 1.9, 4.2], [0.2, 1.7, 3.4], ez(u)), l: [0, 1.6, -0.8], fov: 50 }), render: (t, c) => <>{bg("#8a7a62", "#a89878", 10, 46)}<WreckedBank t={t} />{ch("sciA", "sciA", t, [0, 0, -0.8], c, 51, K([[0, "hopeful"]]), { tint: TINTW, pose: "hold" })}</> },
  { id: "carry", at: ST[9], off: O.hall, cam: (u) => ({ p: lv([1.4, 1.5, 6.2], [0.4, 1.5, 4.0], ez(u)), l: lv([0, 1.4, -3], [0, 1.4, -2], u), fov: 56 }), render: (t, c) => { const x = clamp((t - ST[9]) / 4.2); return <>{bg("#b8d4ea", "#cfe4f6", 6, 36)}<VaultHall t={t} />{ch("engA", "engA", t, [-0.6, 0, 3.0 - x * 8], c, 61, K([[0, "determined"]]), { tint: TINTW, pose: "walk", handR: <Bx g={[0.46, 0.3, 0.36]} p={[0, -0.1, 0.1]} m={M("#24272e", null, 0.6)} /> })}</>; } },
  { id: "plant", at: ST[9] + 2.9, off: O.field, cam: (u) => ({ p: lv([-4, 2.6, 7], [-2, 2.2, 5.2], ez(u)), l: [0, 0.6, -1], fov: 58 }), render: (t, c) => <>{bg("#b8dcf4", "#d8ecf8", 40, 160)}<Farm t={t} />{ch("sciA", "sciA", t, [-1.2, 0, 0.6], c, 71, K([[0, "happy"]]), { tint: TINTW, pose: "point" })}{ch("sciB", "sciB", t, [1.0, 0, 0.2], c, 72, K([[0, "grin"]]), { tint: TINTW })}<Env /></> },
  { id: "first", at: ST[10], off: O.count, cam: (u) => ({ p: lv([0, 2.6, 3.4], [0, 2.6, 2.4], ez(u)), l: [0, 2.7, -4.7], fov: 50 }), render: (t) => OFFICE(t, <group position={[-0.2, 2.9, -4.0]}><NumBoard value={clamp((t - ST[10] - 1.3) / 0.3) > 0.5 ? 1 : 0} digits={1} s={1.9} /></group>) },
  { id: "news", at: ST[11], off: O.news, cam: (u) => ({ p: lv([0.5, 2.6, 0.6], [0.2, 2.1, -0.2], ez(u)), l: [0, 0.9, -1.8], fov: 48 }), render: (t) => OFFICE(t, <><mesh position={[0.1, 0.918, -1.7]} rotation={[-Math.PI / 2, 0, 0.12]}><planeGeometry args={[1.5, 2.0]} /><meshStandardMaterial map={sx3("newspaper")} roughness={0.9} /></mesh><mesh position={[1.5, 0.915, -1.5]} rotation={[-Math.PI / 2, 0, -0.5]}><planeGeometry args={[1.1, 1.5]} /><meshStandardMaterial map={sx3("newspaper")} roughness={0.9} color="#d8d0b8" /></mesh></>) },
  { id: "calm", at: ST[11] + 3.0, off: O.hill, cam: (u) => ({ p: lv([7, 3.8, 4.5], [4.6, 3.5, 2.0], ez(u)), l: [0.5, 3.4, -8], fov: 56 }), render: (t, c) => HILL(t, c, <>{ch("engA", "engA", t, [3.0, PLAT, -2.6], c, 3, K([[0, "smile"]]))}{ch("engB", "engB", t, [1.4, PLAT, -2.9], c, 4, K([[0, "smug"]]))}</>) },
  { id: "spare", at: ST[12], off: O.hall, cam: (u) => ({ p: lv([0, 1.8, 2.6], [0, 1.9, 7.6], ez(u)), l: lv([0, 1.6, -8], [0, 1.6, -3], u), fov: 62 }), render: (t) => <>{bg("#b8d4ea", "#cfe4f6", 6, 36)}<VaultHall t={t} /></> },
  { id: "cutwide", at: ST[12] + 3.8, off: O.cut, cam: (u) => ({ p: lv([0, -2.4, 12], [0, -2.4, 17], ez(u)), l: [0, -2.6, 0], fov: 54 }), render: (t) => <>{bg("#070d24", "#1a2a5a", 60, 420)}<MountainCutaway t={t} /><Env dusk={1} /></> },
  { id: "end", at: ST[12] + 7.4, off: O.hill, cam: (u) => ({ p: lv([-15, 6.4, 24], [-34, 10, 50], ez(u)), l: lv([0, 5.5, -12], [0, 16, -40], ez(u)), fov: 56 }), render: (t) => HILL(t, [0, 0, 0]) },
];
const shotIdx = (t: number) => { let k = 0; for (let i = 0; i < SHOTS.length; i++) if (t >= SHOTS[i].at) k = i; return k; };
const Rig: React.FC<{ p: number[]; l: number[]; fov: number; roll: number }> = ({ p, l, fov, roll }) => { const c = useThree((s) => s.camera) as THREE.PerspectiveCamera; useLayoutEffect(() => { c.fov = fov; c.near = 0.1; c.far = 1800; c.updateProjectionMatrix(); c.position.set(p[0], p[1], p[2]); c.up.set(0, 1, 0); c.lookAt(l[0], l[1], l[2]); c.rotateZ(roll); c.updateMatrixWorld(); }); return null; };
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
  React.useEffect(() => { const h = delayRender("assets"); Promise.all([loadFonts(), loadModels(), loadEarth(), loadPh(["wooden_display_shelves_01", "vintage_cabinet_01", "modern_arm_chair_01", "brass_pan_01", "jug_01", "tea_set_01", "wooden_bowl_01", "potted_plant_02", "potted_plant_04", "modern_ceiling_lamp_01", "ceramic_vase_01", "brass_vase_02", "CoffeeCart_01", "barrel_03", "Barrel_01"])]).then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  return ok;
};
const SND = (cat: string, i: number, at: number, vol: number) => <Sequence key={`${cat}${i}${at}`} from={Math.max(0, Math.round(at * FPS))} layout="none"><Audio src={staticFile(sfx(cat, i))} volume={vol} /></Sequence>;
export const SvalbardVideo: React.FC = () => {
  OUT.k = 1.35;
  const f = useCurrentFrame(); const { width, height } = useVideoConfig(); const t = f / FPS; const ok = useAssets();
  if (!ok) return <AbsoluteFill style={{ background: "#070d22" }} />;
  const si = shotIdx(t); const S = SHOTS[si]; const d = (SHOTS[si + 1]?.at ?? SV_TOTAL) - S.at; const s = t - S.at; const u = clamp(s / d);
  const cam = S.cam(u, t); const ox = S.off; const jit = (a: number) => Math.sin(t * 0.9 + a) * 0.012;
  const p: V3 = [cam.p[0] + ox + jit(0), cam.p[1] + jit(1), cam.p[2] + jit(2)]; const l: V3 = [cam.l[0] + ox, cam.l[1] + jit(3) * 0.5, cam.l[2]];
  const focus = new THREE.Vector3(...p).distanceTo(new THREE.Vector3(...l)); const local: V3 = [p[0] - ox, p[1], p[2]];
  CUR = null; const content = S.render(t, local); const B = CUR as { c: string; fog: string; n: number; f: number } | null;
  const duck = (fr: number) => { const tt = fr / FPS; for (const x of SENT) if (tt > x.start - 0.25 && tt < x.end + 0.35) return 0.05; return 0.1; };
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: cam.fov, position: p }} gl={{ antialias: true }}>
        <Rig p={p} l={l} fov={cam.fov} roll={(cam.roll ?? 0) + Math.sin(t * 0.6) * 0.004} />
        <color attach="background" args={[B ? B.c : "#000"]} />{B ? <fog attach="fog" args={[B.fog, B.n, B.f]} /> : null}
        <ShotAge.Provider value={s}><group position={[ox, 0, 0]} key={S.id}>{content}</group></ShotAge.Provider>
        <PostFX focus={Math.min(focus, 60)} range={Math.max(2.2, focus * 0.7)} bokeh={1.8} frame={f} grain={0.16} contrast={0.12} sat={0.16} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0) 52%, rgba(4,6,14,.42) 100%)" }} />
      <Captions t={t} />
      <Audio src={staticFile("svalbard-vault/narration.wav")} volume={1} />
      {/* music bed, looped so it never ends early; ducks under the voice */}
      <Audio src={staticFile("music_cc0/snowfall.mp3")} volume={duck} loop />
      {/* wind and blowing snow over the whole film, stronger outside */}
      <Audio src={staticFile(sfx("wind_howl", 0))} volume={(fr) => { const tt = fr / FPS; const out = SHOTS[shotIdx(tt)].off === O.hill; return out ? 0.34 : 0.1; }} loop />
      <Audio src={staticFile(sfx("wind_howl", 1))} volume={(fr) => (SHOTS[shotIdx(fr / FPS)].off === O.hill ? 0.2 : 0.04)} loop />
      {SHOTS.slice(1).map((x, i) => SND("whoosh", i, x.at - 0.12, 0.2))}
      {SND("whoosh", 3, 0.4, 0.25)}{SND("whoosh", 5, ST[4] + 0.1, 0.22)}
      {/* door thunk and steel creak at the vault entrance, frost crackle in the cold shots */}
      {SND("door_creak_slam", 0, 8.2, 0.45)}{SND("impact_hit", 1, 8.6, 0.3)}
      {SND("metal_clang_soft", 0, ST[5] + 0.6, 0.18)}{SND("metal_clang_soft", 1, ST[5] + 4.2, 0.16)}
      {/* seeds: rattle and rustle as the bowls come into view */}
      {SND("cloth_rustle", 0, ST[2] + 3.5, 0.3)}{SND("cloth_rustle", 1, ST[2] + 5.0, 0.3)}{SND("pop_click_ui", 2, ST[2] + 5.4, 0.2)}
      {/* clock ticks while the guard sleeps, counter clicks on the numbers, page turn for the paper */}
      {[0, 1, 2, 3, 4].map((i) => SND("clock_tick", i, ST[6] + 0.2 + i * 1.0, 0.28))}
      {SND("pop_click_ui", 0, ST[7] + 1.0, 0.4)}{SND("pop_click_ui", 1, ST[10] + 1.3, 0.4)}{SND("paper_page", 0, ST[11] + 0.1, 0.4)}
      {/* distant rumble for the war in Syria */}
      {SND("rumble_earthquake", 0, ST[8] + 0.1, 0.22)}{SND("heartbeat", 0, ST[8] + 3.0, 0.2)}
      {/* footsteps in the snow while the box is carried, birds in the field, a soft chime at the end */}
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <Sequence key={`fs${i}`} from={Math.round((ST[9] + 0.3 + i * 0.55) * FPS)} layout="none"><Audio src={staticFile(`japan/real_sfx/footsteps_snow_${i % 2 ? "432285" : "384423"}.mp3`)} volume={0.22} /></Sequence>)}
      <Sequence from={Math.round((ST[9] + 2.9) * FPS)} durationInFrames={Math.round(3.0 * FPS)} layout="none"><Audio src={staticFile("japan/real_sfx/birds_morning_874864.mp3")} volume={0.3} /></Sequence>
      {SND("impact_hit", 2, ST[4] + 0.2, 0.25)}{SND("chime_bell_small", 0, ST[12] + 9.5, 0.3)}
    </AbsoluteFill>
  );
};
export const SvalbardThumb: React.FC = () => {
  OUT.k = 1.35; const { width, height } = useVideoConfig(); const ok = useAssets();
  if (!ok) return <AbsoluteFill style={{ background: "#070d22" }} />;
  const t = 2; const p: V3 = [-6, 3.6, 8]; const l: V3 = [0, 3.4, -9]; const c = p;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: 54, position: p }} gl={{ antialias: true }}>
        <Rig p={p} l={l} fov={54} roll={0} />
        {HILL(t, c, <>{ch("engA", "engA", t, [-2.0, PLAT, -2.8], c, 3, K([[0, "grin"]]), { scale: 1.25 })}{ch("engB", "engB", t, [-0.3, PLAT, -2.7], c, 4, K([[0, "smug"]]), { scale: 1.2 })}</>)}
        <PostFX focus={19} range={14} bokeh={1.4} frame={0} grain={0.14} contrast={0.12} sat={0.18} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
export { ridge };
