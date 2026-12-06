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
import { Land, Track, Thermo, Sign, Push, Haze, Train, kz } from "./world";
import { PY } from "../tama/world";
import timing from "./timing.json";

export const FPS = 30;
export const RAIL_TOTAL = TOTAL;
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

const T = (i: number) => ss(i);
const worker = (id: string, look: string, t: number, p: V3, c: V3, seed: number, f: [number, string][], extra: Partial<React.ComponentProps<typeof Char>> = {}) => ch(id, look, t, p, c, seed, K(f), extra);
type Shot = { id: string; at: number; off?: number; cam: (u: number, t: number) => Cam; render: (t: number, c: V3) => React.ReactNode };
const HOT = (t: number, extra?: React.ReactNode, k = 0, gaps = false) => <><Land hot={1} /><Track kink={k} gaps={gaps} glow={0.5} /><Haze t={t} />{extra}</>;
const SHOTS: Shot[] = [
  { id: "hook", at: 0, cam: (u) => ({ p: lv([-9, 1.1, 4.5], [-5.5, 1.4, 4.0], ez(u)), l: [0, 0.4, 0], fov: mix(46, 40, u), roll: 0.03 }), render: (t) => <>{HOT(t, null, sm(clamp((t - 0.6) / 2.2)))}</> },
  { id: "walk", at: T(1), cam: (u) => ({ p: lv([-6, 1.5, 4.2], [-3, 1.6, 4.0], ez(u)), l: [2, 1.3, 1.4], fov: 46 }), render: (t, c) => { const w = walk(t, T(1), T(1) + 3.6, [-4, 0, 2.6], [3, 0, 2.6]); const tx = -40 + clamp((t - T(1) - 1.4) / 2.2) * 80; return <><Land /><Track gaps />{<Train x={tx} />}{ch("w", "kaito", t, w.p, c, 31, K([[0, "happy"], [T(1) + 3, "think"]]), { pose: w.moving ? "walk" : "idle", gait: 1.4, amp: 1.2 })}</>; } },
  { id: "gap", at: T(2), cam: (u) => ({ p: lv([-2.2, 0.75, 1.9], [-1.2, 0.6, 1.4], ez(u)), l: [0, 0.25, 0.72], fov: 34 }), render: (t) => <><Land /><Track gaps />{/* a drop of light in the gap */}<Glow p={[0, 0.3, 0.72]} s={1.2} c="#fff2c8" o={0.25} /></> },
  { id: "tight", at: T(3), cam: (u) => ({ p: lv([4, 1.6, 5], [2.5, 1.7, 4], ez(u)), l: [0, 0.8, 0.5], fov: 44 }), render: (t, c) => <><Land /><Track />{ch("a", "riku", t, [-1.4, 0, 1.9], c, 41, K([[0, "determined"]]), { pose: "point" })}{ch("b", "sora", t, [1.6, 0, 2.0], c, 42, K([[0, "determined"], [T(3) + 1.6, "smile"]]))}</> },
  { id: "heat", at: T(4), cam: (u) => ({ p: lv([-3, 1.6, 6], [-1.5, 1.8, 5.2], ez(u)), l: [0, 1.4, 0], fov: 46 }), render: (t) => { const k = sm(clamp((t - T(4)) / 2.2)); return <>{HOT(t, null)}<Thermo p={[-2.2, 0, 2.6]} v={0.25 + 0.7 * k} /><Push p={[3, 0.5, 0.72]} k={k} /><Push p={[3, 0.5, -0.72]} k={k} /><Glow p={[2, 3.5, -2]} s={9} c="#fff0b0" o={0.4} /></>; } },
  { id: "force", at: T(5), cam: (u, t) => ({ p: lv([0, 2.6, 6.5], [0, 2.1, 5.0], ez(u)), l: [0, 0.3, 0], fov: 44, roll: Math.sin(t * 40) * 0.003 * u }), render: (t) => { const k = 0.6 + 0.4 * Math.abs(Math.sin((t - T(5)) * 4)); return <>{HOT(t, null)}<Push p={[-3.2, 0.5, 0.72]} k={k} col="#ff6a3a" /><Push p={[3.2, 0.5, 0.72]} k={k} col="#ff6a3a" /><Push p={[-3.2, 0.5, -0.72]} k={k} col="#ff6a3a" /><Push p={[3.2, 0.5, -0.72]} k={k} col="#ff6a3a" /></>; } },
  { id: "kink", at: T(6), cam: (u) => ({ p: lv([-10, 3.2, 8], [-6.5, 2.6, 7], ez(u)), l: [0, 0.2, 0.4], fov: 44 }), render: (t) => <>{HOT(t, null, sm(clamp((t - T(6) - 0.3) / 1.8)))}<Sign p={[3, 0, 3.6]} txt="SUN KINK" bg="#c7312a" ry={-0.5} /></> },
  { id: "stop", at: T(7), cam: (u) => ({ p: lv([-4, 1.8, 9], [-1.5, 1.9, 8], ez(u)), l: [-1.5, 1.4, 0], fov: 46 }), render: (t) => { const x = -34 + sm(clamp((t - T(7)) / 3.4)) * 15; return <>{HOT(t, null, 1)}<Train x={x} /></>; } },
  { id: "weld", at: T(8), cam: (u) => ({ p: lv([-16, 1.2, 4.2], [-6, 1.5, 4.8], ez(u)), l: lv([-8, 0.8, 0], [4, 1.0, 0], ez(u)), fov: 46 }), render: (t) => <><Land /><Track />{<Train x={-34 + clamp((t - T(8)) / 6) * 60} />}</> },
  { id: "fix", at: T(9), cam: (u) => ({ p: lv([3.2, 1.4, 4], [1.8, 1.5, 3.4], ez(u)), l: [0, 0.6, 0.6], fov: 40 }), render: (t, c) => <><Land /><Track /><Thermo p={[-1.6, 0, 2.4]} v={0.5} />{ch("e", "sora", t, [0.6, 0, 1.7], c, 51, K([[0, "think"], [T(9) + 2.2, "smile"]]), { pose: "point" })}{ch("f", "tomo", t, [2.2, 0, 2.1], c, 52, K([[0, "determined"]]))}</> },
  { id: "slow", at: T(10), cam: (u) => ({ p: lv([-8, 2.2, 10], [-5, 2.3, 9], ez(u)), l: [0, 1.4, 0], fov: 46 }), render: (t) => <>{HOT(t, null)}<Sign p={[-1.2, 0, 3.4]} txt="SLOW" bg="#c7312a" ry={-0.35} /><Train x={-30 + clamp((t - T(10)) / 6) * 30} /></> },
  { id: "myth", at: T(11), cam: (u) => ({ p: lv([2.8, 1.5, 5.4], [1.6, 1.6, 4.6], ez(u)), l: [0, 1.2, 1], fov: 40 }), render: (t, c) => <><Land /><Track gaps />{ch("k", "kid", t, [0.2, 0, 2.4], c, 61, K([[0, "think"], [T(11) + 2.4, "smile"]]), { pose: "cross" })}{ch("o", "obaa", t, [-1.8, 0, 3.0], c, 62, K([[0, "neutral"], [T(11) + 2.4, "smile"]]))}</> },
  { id: "end", at: T(12), cam: (u) => ({ p: lv([-2.4, 0.7, 2.8], [-1.4, 0.65, 2.2], ez(u)), l: [0, 0.3, 0.7], fov: 36 }), render: (t) => <><Land dusk={1} /><Track gaps /><Train x={-40 + clamp((t - T(12) - 0.4) / 3) * 70} /><Glow p={[0, 0.3, 0.7]} s={1.6} c="#ffc890" o={0.3} /></> },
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


export const RailVideo: React.FC = () => {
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
      {!(timing as any).estimate ? <Audio src={staticFile("rail/narration.wav")} volume={1} /> : null}
      <Audio src={staticFile("rail/bed.wav")} volume={duck} />
      {[0, 12, 24, 36, 48].map((a) => <Sequence key={a} from={a * FPS} layout="none"><Audio src={staticFile("japan/sfx_wind.wav")} volume={0.1} /></Sequence>)}
      {SHOTS.slice(1).map((x) => sfx("whoosh", x.at - 0.12, 0.28))}
      {SHOTS.slice(1).map((x) => sfx("tick", x.at + 0.05, 0.12))}{sfx("tading", TOTAL - 2.4, 0.8)}
    </AbsoluteFill>
  );
};
/** vertical cover, NO text. Render: npx remotion still src/index.ts RailThumb out\jar_thumb.png */
export const RailThumb: React.FC = () => {
  const { width, height } = useVideoConfig(); const t = 3;
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("fonts+models"); Promise.all([loadJapanFonts(), loadModels()]).then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  if (!ok) return <AbsoluteFill style={{ background: "#120c0a" }} />;
  const p: V3 = [-8, 1.5, 4.4]; const l: V3 = [0, 0.4, 0];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: 38, position: p }} gl={{ antialias: true }}>
        <Rig p={p} l={l} fov={38} roll={0.03} />
        <Land hot={1} /><Track kink={1} glow={0.5} /><Haze t={3} />
        <PostFX focus={3.2} range={3.4} bokeh={2.4} frame={0} grain={0.16} sat={0.3} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
