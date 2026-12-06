import * as THREE from "three";
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, useDelayRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { PostFX } from "../hotel/PostFX";
import { loadJapanFonts } from "../japan/fonts";
import { loadModels } from "../japan/models";
import { Char, ShotAge, Bx, Cy, Sp, M, Glow, type V3 } from "../eiffel/kit";
import { facePerf, type FaceKey } from "../full/face";
import { SENT, TOTAL, ss, clamp, sm } from "./timeline";
import { ttx } from "../tama/tex";
import { Sea, Ship, Pond, Bottle, Plate, wave, type Calm } from "./world";
import timing from "./timing.json";

export const FPS = 30;
export const STORM_TOTAL = TOTAL;
type Cam = { p: V3; l: V3; fov: number; roll?: number };
const lv = (a: number[], b: number[], k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] as V3;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ez = (u: number) => { const k = clamp(u); return 0.55 * k + 0.45 * sm(k); };
const K = (l: [number, string][]): FaceKey[] => l.map(([t, e]) => ({ t, e }));
const TINT = "#fff6e6";
const ch = (id: string, look: string, t: number, p: V3, c: V3, seed: number, keys: FaceKey[], extra: Partial<React.ComponentProps<typeof Char>> = {}) =>
  <Char key={id} look={look} t={t} p={p} cam={c} scale={1.12} tint={TINT} seed={seed} face={facePerf(keys, t, seed)} {...extra} />;
const walk = (t: number, t0: number, t1: number, from: V3, to: V3) => { const u = sm(clamp((t - t0) / (t1 - t0))); return { p: [from[0] + (to[0] - from[0]) * u, from[1], from[2] + (to[2] - from[2]) * u] as V3, moving: t > t0 && t < t1 }; };
const shake = (t: number, t0: number, a = 0.05) => (t < t0 ? 0 : Math.sin((t - t0) * 55) * a * Math.exp(-(t - t0) * 1.2));

type Shot = { id: string; at: number; off?: number; cam: (u: number, t: number) => Cam; render: (t: number, c: V3) => React.ReactNode };
const T = (i: number) => ss(i);
const SHIP: V3 = [0, 0.2, 0];
const patch = (t: number, t0: number, t1: number, r = 16): Calm[] => [{ x: 0, z: 0, r: r * sm(clamp((t - t0) / (t1 - t0))) + 0.01, k: 1 }];
const SHOTS: Shot[] = [
  { id: "hook", at: 0, cam: (u, t) => ({ p: lv([-14, 3.2, 12], [-10, 2.6, 10], ez(u)), l: [0, 2.6, 0], fov: mix(48, 44, u), roll: Math.sin(t * 1.1) * 0.05 }), render: (t) => <><Sea t={t} rough={1} /><Ship t={t} at={SHIP} rough={1} /></> },
  { id: "bags", at: T(1), cam: (u) => ({ p: lv([-1.0, 3.0, 6.5], [0.4, 2.8, 5.2], ez(u)), l: [0.6, 1.8, 0.9], fov: 44 }), render: (t, c) => { const k = sm(clamp((t - T(1) - 1.4) / 2.0)); return <><Sea t={t} rough={0.9} calm={[{ x: 0, z: 3.4, r: 10 * k + 0.01, k: 0.9 }]} /><Ship t={t} at={SHIP} rough={0.9} bags={2}>{ch("a", "sailor", t, [-1.0, 1.55, 0.6], c, 71, K([[0, "worried"]]), { pose: "point" })}{ch("b", "sailor2", t, [1.6, 1.55, 0.4], c, 72, K([[0, "determined"], [T(1) + 3, "worried"]]))}</Ship></>; } },
  { id: "pliny", at: T(2), cam: (u) => ({ p: lv([3.5, 1.7, 4.6], [2.2, 1.8, 4.0], ez(u)), l: [0, 1.4, 0], fov: 42 }), render: (t, c) => <><Pond t={t} /><Bx g={[2.2, 0.12, 1.2]} p={[0, 0.9, 0.9]} m={M("#ffffff", ttx("wood", 1, 1), 0.8)} />{[-0.9, 0.9].map((x) => <Cy key={x} r={0.07} h={0.9} p={[x, 0.45, 0.9]} m={M("#6a4a30", null, 0.8)} s={8} />)}<Bx g={[0.9, 0.04, 0.55]} p={[0.2, 0.98, 0.9]} m={M("#efe0b8", null, 0.9)} />{ch("p", "hanB", t, [0, 0, -0.3], c, 81, K([[0, "think"], [T(2) + 2.8, "smile"]]), { pose: "point" })}</> },
  { id: "wake", at: T(3), cam: (u) => ({ p: lv([-15, 5.5, 14], [-11, 4.5, 11], ez(u)), l: [-1, 1.8, 0], fov: 48 }), render: (t, c) => { const calm: Calm[] = [-1, 1].flatMap((d) => [4, 8, 12, 16].map((k) => ({ x: -k * 2.2, z: d * 2.0 * 0 + (d > 0 ? 7 : -7), r: 3.4, k: 0.9 }))); return <><Sea t={t} rough={0.5} calm={calm} /><Ship t={t} at={[0, 0.2, 7]} rough={0.5} calm={calm}>{ch("f", "franklin", t, [0.6, 1.55, 0.2], c, 91, K([[0, "think"], [T(3) + 2.2, "shock"]]), { pose: "point" })}</Ship><Ship t={t} at={[6, 0.2, -7]} rough={0.5} calm={calm} /></>; } },
  { id: "cooks", at: T(4), cam: (u) => ({ p: lv([-0.4, 2.9, 5.6], [1.0, 2.6, 4.4], ez(u)), l: [0.6, 1.8, 0.6], fov: 44 }), render: (t, c) => { const k = sm(clamp((t - T(4) - 1.8) / 1.0)); return <><Sea t={t} rough={0.4} calm={[{ x: -3, z: 4, r: 8, k: 0.9 }]} /><Ship t={t} at={SHIP} rough={0.4}>{ch("cap", "captain", t, [-1.2, 1.55, 0.2], c, 93, K([[0, "neutral"], [T(4) + 0.8, "smile"]]), { pose: "point" })}{ch("cook", "sailor2", t, [1.4, 1.55, 0.8], c, 94, K([[0, "neutral"]]), { pose: "idle" })}<group position={[1.9, 2.1, 1.5]} rotation={[k * 1.0, 0, 0]}><Cy r={0.3} h={0.5} p={[0, 0, 0]} m={M("#7a5a30", null, 0.8)} s={14} /></group></Ship></>; } },
  { id: "pond", at: T(5), cam: (u) => ({ p: lv([6, 2.2, 8], [4.2, 2.0, 7], ez(u)), l: [0, 0.6, 0], fov: 46 }), render: (t, c) => <><Pond t={t} oil={sm(clamp((t - T(5) - 2.4) / 2.6))} />{ch("f", "franklin", t, [3.4, 0, 3.8], c, 95, K([[0, "proud"], [T(5) + 2.2, "smile"]]), { pose: "point" })}<Bottle p={[2.6, 0, 3.4]} /></> },
  { id: "spoon", at: T(5) + 3.2, cam: (u) => ({ p: lv([3, 1.4, 3.4], [1.8, 1.0, 2.6], ez(u)), l: [0, 0.2, 0], fov: 38 }), render: (t, c) => <><Pond t={t} oil={sm(clamp((t - T(5) - 3.4) / 1.6))} /><Sp r={0.1} p={[0, 0.5 - sm(clamp((t - T(5) - 3.2) / 0.8)) * 0.4, 0]} m={M("#e8c84a", null, 0.3, "#c8a020", 0.5)} sc={[1, 0.6, 1]} /></> },
  { id: "law", at: T(6), cam: (u) => ({ p: lv([-4.5, 2.4, 5.5], [-2.5, 2.4, 4.6], ez(u)), l: [0, 1.6, 0], fov: 46 }), render: (t, c) => <><Sea t={t} rough={0.7} /><Ship t={t} at={[0, 0.2, 0]} scale={0.7} rough={0.7} bags={1} /><Plate p={[-3.5, 0.2, 2.2]} txt="1894" bg="#2a4a6a" ry={0.3} /></> },
  { id: "film", at: T(7), cam: (u) => ({ p: lv([-6, 3.4, 10], [-3, 3.0, 8], ez(u)), l: [0, 0.2, 0], fov: 46 }), render: (t) => <><Sea t={t} rough={1} calm={patch(t, T(7) + 0.4, T(7) + 3.4, 14)} /><Ship t={t} at={[1, 0.1, -3]} scale={0.7} rough={1} calm={patch(t, T(7) + 0.4, T(7) + 3.4, 14)} bags={1} /></> },
  { id: "swell", at: T(8), cam: (u) => ({ p: lv([-16, 5.5, 14], [-12, 5, 12], ez(u)), l: [0, 0.4, 0], fov: 50 }), render: (t) => <><Sea t={t} rough={1} calm={patch(t, T(8) - 5, T(8), 40)} /><Ship t={t} at={[2, 0.1, -4]} scale={0.8} rough={1} calm={patch(t, T(8) - 5, T(8), 40)} /></> },
  { id: "small", at: T(9), cam: (u) => ({ p: lv([-8, 3.6, 9], [-5, 3.2, 7.4], ez(u)), l: [0, 1.2, 0], fov: 46 }), render: (t, c) => <><Sea t={t} rough={1} /><Ship t={t} at={[0, 0.1, 0]} scale={0.55} rough={1}>{ch("s", "sailor", t, [0, 1.6, 0.2], c, 97, K([[0, "worried"], [T(9) + 3, "smile"]]), { pose: "idle" })}</Ship></> },
  { id: "illegal", at: T(10), cam: (u) => ({ p: lv([-5, 2.2, 8], [-3, 2.2, 6.4], ez(u)), l: [0, 1.8, 0], fov: 44 }), render: (t) => <><Sea t={t} rough={0.2} /><Plate p={[0, 0, 0]} txt="NO OIL" bg="#c7312a" ry={0} w={2.4} /></> },
  { id: "storm", at: T(11), cam: (u, t) => ({ p: lv([-13, 4, 12], [-10, 3.2, 10], ez(u)), l: [0, 2.4, 0], fov: 46, roll: Math.sin(t * 1.1) * 0.05 }), render: (t) => <><Sea t={t} rough={1} /><Ship t={t} at={SHIP} rough={1} /></> },
  { id: "end", at: T(12), cam: (u) => ({ p: lv([-7, 2.6, 9], [-4, 2.2, 7.4], ez(u)), l: [0, 1.4, 0], fov: 44 }), render: (t, c) => <><Sea t={t} rough={0.35} sky="#e8c8a0" /><Ship t={t} at={SHIP} scale={0.8} rough={0.35}>{ch("e", "sailor", t, [0, 1.6, 0.2], c, 99, K([[0, "worried"], [T(12) + 2.4, "smile"]]), { pose: "idle" })}</Ship></> },
];
const shotIdx = (t: number) => { let k = 0; for (let i = 0; i < SHOTS.length; i++) if (t >= SHOTS[i].at) k = i; return k; };
const Rig: React.FC<{ p: number[]; l: number[]; fov: number; roll: number }> = ({ p, l, fov, roll }) => {
  const c = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => { c.fov = fov; c.near = 0.1; c.far = 900; c.updateProjectionMatrix(); c.position.set(p[0], p[1], p[2]); c.up.set(0, 1, 0); c.lookAt(l[0], l[1], l[2]); c.rotateZ(roll); c.updateMatrixWorld(); });
  return null;
};
const chunks = SENT.flatMap((s) => { const out: { t0: number; t1: number; words: { w: string; t0: number }[] }[] = []; let cur: { w: string; t0: number; t1: number }[] = [];
  s.words.forEach((w, i) => { cur.push(w); const end = /[.,!?]$/.test(w.w) || cur.length >= 3 || i === s.words.length - 1; if (end) { out.push({ t0: cur[0].t0, t1: w.t1, words: cur.map((c) => ({ w: c.w, t0: c.t0 })) }); cur = []; } }); return out; });
const Captions: React.FC<{ t: number }> = ({ t }) => {
  let ci = -1; for (let i = 0; i < chunks.length; i++) if (chunks[i].t0 <= t + 0.02) ci = i;
  if (ci < 0) return null; const c = chunks[ci]; const nxt = chunks[ci + 1]; const hold = c.t1 + 0.28; if (t > hold && !(nxt && nxt.t0 - c.t1 < 0.1)) return null;
  const cur = c.words.reduce((a, w, i) => (w.t0 <= t + 0.02 ? i : a), 0);
  return (
    <div style={{ position: "absolute", left: 40, right: 40, bottom: 330, textAlign: "center", fontFamily: "'Lilita One', sans-serif", fontSize: 88, lineHeight: 1.05, color: "#fff", WebkitTextStroke: "11px #1a1014", paintOrder: "stroke fill", textShadow: "0 8px 0 rgba(0,0,0,.4)" }}>
      {c.words.map((w, i) => <span key={i} style={{ display: "inline-block", marginRight: 20, color: i === cur ? "#ffd84a" : "#fff", transform: i === cur ? `scale(${1 + 0.1 * Math.max(0, 1 - (t - w.t0) / 0.18)})` : "none" }}>{w.w.replace(/[“”"]/g, "")}</span>)}
    </div>
  );
};
const Flash: React.FC<{ t: number }> = ({ t }) => {
  for (let i = 1; i < SHOTS.length; i++) { const B = SHOTS[i].at; if (Math.abs(t - B) < 0.14) return <AbsoluteFill style={{ background: `rgba(255,240,210,${0.5 * (1 - Math.abs(t - B) / 0.14)})` }} />; }
  return null;
};
const sfx = (name: string, at: number, vol = 0.6, dir = "tama") => <Sequence key={`${name}${at}`} from={Math.max(0, Math.round(at * FPS))} layout="none"><Audio src={staticFile(`${dir}/sfx_${name}.wav`)} volume={vol} /></Sequence>;
const BED = 0.14;
const duck = (f: number) => { const t = f / FPS; for (const s of SENT) if (t > s.start - 0.25 && t < s.end + 0.35) return BED * 0.5; return BED; };


export const StormVideo: React.FC = () => {
  const f = useCurrentFrame(); const { width, height } = useVideoConfig(); const t = f / FPS;
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("fonts+models"); Promise.all([loadJapanFonts(), loadModels()]).then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  if (!ok) return <AbsoluteFill style={{ background: "#120c0a" }} />;
  const si = shotIdx(t); const S = SHOTS[si]; const d = (SHOTS[si + 1]?.at ?? TOTAL) - S.at; const s = t - S.at; const u = clamp(s / d);
  const ox = S.off ?? 0; const cam = S.cam(u, t);
  const jit = (a: number) => Math.sin(t * 0.9 + a) * 0.012 + Math.sin(t * 2.3 + a * 2) * 0.005;
  const p: V3 = [cam.p[0] + ox + jit(0), cam.p[1] + jit(1), cam.p[2] + jit(2)]; const l: V3 = [cam.l[0] + ox, cam.l[1] + jit(3) * 0.5, cam.l[2]];
  const focus = new THREE.Vector3(...p).distanceTo(new THREE.Vector3(...l)); const local: V3 = [p[0] - ox, p[1], p[2]];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: cam.fov, position: p }} gl={{ antialias: true }}>
        <Rig p={p} l={l} fov={cam.fov} roll={(cam.roll ?? 0) + Math.sin(t * 0.6) * 0.004} />
        <ShotAge.Provider value={s}><group position={[ox, 0, 0]} key={S.id}>{S.render(t, local)}</group></ShotAge.Provider>
        <PostFX focus={Math.min(focus, 40)} range={Math.max(2.2, focus * 0.55)} bokeh={2.6} frame={f} grain={0.2} sat={0.25} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 52%, rgba(8,5,6,.38) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(255,200,120,0.06), rgba(90,120,200,0.06))", mixBlendMode: "soft-light" }} />
      <Captions t={t} /><Flash t={t} />
      {!(timing as any).estimate ? <Audio src={staticFile("storm/narration.wav")} volume={1} /> : null}
      <Audio src={staticFile("storm/bed.wav")} volume={duck} />
      {[0, 12, 24, 36, 48].map((a) => <Sequence key={a} from={a * FPS} layout="none"><Audio src={staticFile("japan/sfx_wind.wav")} volume={0.1} /></Sequence>)}
      {SHOTS.slice(1).map((x) => sfx("whoosh", x.at - 0.12, 0.28))}
      {SHOTS.slice(1).map((x) => sfx("whoosh", x.at - 0.12, 0.25))}{sfx("tading", TOTAL - 2.4, 0.8)}
    </AbsoluteFill>
  );
};
/** vertical cover, NO text. Render: npx remotion still src/index.ts StormThumb out\jar_thumb.png */
export const StormThumb: React.FC = () => {
  const { width, height } = useVideoConfig(); const t = 3;
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("fonts+models"); Promise.all([loadJapanFonts(), loadModels()]).then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  if (!ok) return <AbsoluteFill style={{ background: "#120c0a" }} />;
  const p: V3 = [-10, 3.0, 9]; const l: V3 = [0, 2.2, 0];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: 38, position: p }} gl={{ antialias: true }}>
        <Rig p={p} l={l} fov={38} roll={0.03} />
        <Sea t={3} rough={1} /><Ship t={3} at={SHIP} rough={1} />
        <PostFX focus={3.2} range={3.4} bokeh={2.4} frame={0} grain={0.16} sat={0.3} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
