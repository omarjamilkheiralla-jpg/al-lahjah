import * as THREE from "three";
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, useDelayRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { PostFX } from "../hotel/PostFX";
import { loadFonts } from "../full/fonts";
import { ShotAge } from "../eiffel/kit";
import { SENT, TOTAL, ss, se, wt, clamp, sm, LX } from "./timeline";
import { Store } from "./worlds";
import { RedLights } from "./scenes";
import { ACT, pathAt, QZ } from "./choreo";
import timing from "./timing.json";

export const FPS = 30;
export const STORE_TOTAL = TOTAL;
type V3 = [number, number, number];
type Cam = { p: V3; l: V3; fov: number; roll?: number };
const lv = (a: number[], b: number[], k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] as V3;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ez = (u: number) => { const k = clamp(u); return 0.55 * k + 0.45 * sm(k); };
const gap = (i: number) => (i <= 0 ? 0 : (se(i - 1) + ss(i)) / 2);
const OXC = 400; // the car scene lives at its own offset
const ACTS = ACT();
const samAt = (t: number) => pathAt(ACTS.sam, t);
const ringSeq = [2, 1, 2, 0, 3, 1, 2, 3, 0, 1];
const ringAt = (t: number) => ringSeq[Math.floor(t * 1.4) % ringSeq.length];

type Shot = { id: string; at: number; tr: "iris" | "dip" | "flash"; car?: boolean; cam: (u: number, s: number, d: number, t: number) => Cam; render: (t: number, cam: V3) => React.ReactNode };
const SHOTS: Shot[] = [
  { id: "bird", at: 0, tr: "dip", cam: (u) => ({ p: lv([0.6, 27, 11], [0.6, 22, 9], ez(u)), l: [0, 0, 6], fov: 58, roll: 0.04 * (1 - u) }), render: (t, c) => <Store t={t} cam={c} ceiling={false} rings={ringAt(t)} /> },
  { id: "basket", at: gap(1), tr: "iris", cam: (u, _s, _d, t) => { const q = samAt(t); return { p: [q.x + 0.1, 0.7, q.z - 1.9], l: [q.x, 2.1, q.z], fov: 70, roll: Math.sin(t * 3.2) * 0.03 }; }, render: (t, c) => <Store t={t} cam={c} basket /> },
  { id: "lanes", at: gap(2), tr: "iris", cam: (u) => ({ p: lv([-12, 2.7, 19], [4.5, 2.5, 16], ez(u)), l: lv([-7, 2.4, 3], [3.5, 2.2, 3], ez(u)), fov: 52 }), render: (t, c) => <Store t={t} cam={c} /> },
  { id: "belt", at: gap(3), tr: "iris", cam: (u) => ({ p: lv([LX[2] + 0.1, 1.05, 1.4], [LX[2] + 0.3, 1.15, 2.6], ez(u)), l: lv([LX[2] + 1.6, 1.95, 6.4], [LX[2] + 1.5, 2.0, 7.4], u), fov: mix(62, 54, u) }), render: (t, c) => <Store t={t} cam={c} /> },
  { id: "jump", at: gap(4), tr: "flash", cam: (_u, _s, _d, t) => { const q = samAt(t); return { p: [q.x + 3.6, 1.9, q.z + 6.8], l: [q.x - 0.4, 1.6, q.z], fov: 50 }; }, render: (t, c) => <Store t={t} cam={c} /> },
  { id: "scanner", at: gap(5), tr: "iris", cam: (u) => ({ p: lv([LX[1], 1.2, 0.75], [LX[1], 1.24, 0.35], u), l: lv([LX[1], 2.3, -2.7], [LX[1], 2.4, -2.7], u), fov: mix(66, 60, u) }), render: (t, c) => <Store t={t} cam={c} lasers={LX[1]} /> },
  { id: "rocket", at: gap(6), tr: "iris", cam: (u) => { const a = mix(-1.1, 1.0, ez(u)), r = 7.8; return { p: [LX[2] + 0.9 + Math.sin(a) * r, mix(2.6, 3.8, u), 2.4 + Math.cos(a) * r], l: [LX[2] + 0.9, 1.7, 2.4], fov: 48 }; }, render: (t, c) => <Store t={t} cam={c} /> },
  { id: "whip", at: gap(7), tr: "flash", cam: (u) => ({ p: lv([10, 2.5, 17], [-10, 2.5, 15], ez(u)), l: lv([5, 2.1, 3], [-5, 2.1, 3], ez(u)), fov: 50 }), render: (t, c) => <Store t={t} cam={c} /> },
  { id: "bird2", at: gap(8), tr: "iris", cam: (u) => ({ p: lv([0, 24, 10], [0, 19, 9], ez(u)), l: [0, 0, 6], fov: 60 }), render: (t, c) => <Store t={t} cam={c} ceiling={false} rings={ringAt(t + 3)} /> },
  { id: "stare", at: gap(9), tr: "iris", cam: (u) => ({ p: lv([LX[2] + 1.8, 2.0, 11.2], [LX[2] + 1.8, 2.0, 15.5], u), l: [LX[2] + 0.2, 2.6, -6], fov: mix(34, 62, u) }), render: (t, c) => <Store t={t} cam={c} /> },
  { id: "dash", at: gap(10), tr: "iris", car: true, cam: (u) => ({ p: [0.1, 1.55, 3.3], l: lv([0, 3.0, -30], [0, 3.6, -30], u), fov: mix(56, 50, u) }), render: (t) => <RedLights t={t} /> },
  { id: "bird3", at: gap(11), tr: "iris", cam: (u) => ({ p: lv([-2, 15, -11], [8, 13, -9], ez(u)), l: lv([0, 0, 6], [1, 0, 6], u), fov: 56 }), render: (t, c) => <Store t={t} cam={c} ceiling={false} rings={ringAt(t * 1.2)} /> },
  { id: "bag", at: gap(12), tr: "dip", cam: (u) => ({ p: lv([LX[2] + 0.95, 1.55, 3.9], [LX[2] + 0.9, 1.55, 3.4], ez(u)), l: [LX[2] + 0.9, 1.95, -0.3], fov: mix(64, 56, u) }), render: (t, c) => <Store t={t} cam={c} bag /> },
];
const END = TOTAL;
const shotIdx = (t: number) => { let k = 0; for (let i = 0; i < SHOTS.length; i++) if (t >= SHOTS[i].at) k = i; return k; };
const Rig: React.FC<{ p: number[]; l: number[]; fov: number; roll: number }> = ({ p, l, fov, roll }) => {
  const c = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => { c.fov = fov; c.near = 0.1; c.far = 700; c.updateProjectionMatrix(); c.position.set(p[0], p[1], p[2]); c.up.set(0, 1, 0); c.lookAt(l[0], l[1], l[2]); c.rotateZ(roll); c.updateMatrixWorld(); });
  return null;
};

/** word-by-word captions in the lower third */
const chunks = SENT.flatMap((s, si) => { const out: { t0: number; t1: number; words: { w: string; t0: number }[] }[] = []; let cur: { w: string; t0: number; t1: number }[] = [];
  s.words.forEach((w, i) => { cur.push(w); const end = /[.,!?]$/.test(w.w) || cur.length >= 3 || i === s.words.length - 1; if (end) { out.push({ t0: cur[0].t0, t1: w.t1, words: cur.map((c) => ({ w: c.w, t0: c.t0 })) }); cur = []; } }); void si; return out; });
const Captions: React.FC<{ t: number }> = ({ t }) => {
  let ci = -1; for (let i = 0; i < chunks.length; i++) if (chunks[i].t0 <= t + 0.02) ci = i;
  if (ci < 0) return null; const c = chunks[ci]; const nxt = chunks[ci + 1]; const hold = c.t1 + 0.28; if (t > hold && !(nxt && nxt.t0 - c.t1 < 0.1)) return null;
  const cur = c.words.reduce((a, w, i) => (w.t0 <= t + 0.02 ? i : a), 0);
  return (
    <div style={{ position: "absolute", left: 40, right: 40, bottom: 330, textAlign: "center", fontFamily: "'Lilita One', sans-serif", fontSize: 92, lineHeight: 1.05, color: "#fff", textTransform: "uppercase", letterSpacing: 1, WebkitTextStroke: "11px #1a1014", paintOrder: "stroke fill", textShadow: "0 8px 0 rgba(0,0,0,.4), 0 0 22px rgba(0,0,0,.45)" }}>
      {c.words.map((w, i) => <span key={i} style={{ display: "inline-block", marginRight: 22, color: i === cur ? "#ffd84a" : "#fff", transform: i === cur ? `scale(${1 + 0.1 * Math.max(0, 1 - (t - w.t0) / 0.18)})` : "none" }}>{w.w.replace(/[“”"]/g, "")}</span>)}
    </div>
  );
};

/** iris / dip / flash transition overlay. closes in the last 0.3 s of a shot and opens in the first 0.3 s of the next */
const Overlay: React.FC<{ t: number; w: number; h: number }> = ({ t, w, h }) => {
  const WIN = 0.32; const R0 = Math.hypot(w, h) * 0.55;
  for (let i = 0; i < SHOTS.length; i++) {
    const B = SHOTS[i].at; const tr = SHOTS[i].tr;
    if (i === 0) { if (t < 0.5) return <AbsoluteFill style={{ background: `rgba(12,8,6,${1 - sm(t / 0.5)})` }} />; continue; }
    if (t >= B - WIN && t <= B + WIN) {
      const k = t < B ? (B - t) / WIN : (t - B) / WIN; // 1 = open ... 0 = closed
      if (tr === "iris") { const r = R0 * sm(k); return <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 46%, rgba(0,0,0,0) ${Math.max(0, r - 3)}px, #0c0806 ${r + 3}px)` }} />; }
      if (tr === "dip") return <AbsoluteFill style={{ background: `rgba(12,8,6,${1 - sm(k)})` }} />;
      return <AbsoluteFill style={{ background: `rgba(255,238,205,${1 - sm(k)})` }} />;
    }
  }
  if (t > END - 1.6 - 0.0) { const e = clamp((t - (END - 1.6)) / 0.0001); void e; }
  return null;
};

const BED_VOL = 0.14;
const duck = (f: number) => { const t = f / FPS; for (const s of SENT) if (t > s.start - 0.25 && t < s.end + 0.35) return BED_VOL * 0.5; return BED_VOL; };
const sfx = (name: string, at: number, vol = 0.6) => (
  <Sequence key={`${name}${at}`} from={Math.max(0, Math.round(at * FPS))} layout="none"><Audio src={staticFile(`store/sfx_${name}.wav`)} volume={vol} /></Sequence>
);
export const StoreVideo: React.FC = () => {
  const f = useCurrentFrame(); const { width, height } = useVideoConfig(); const t = f / FPS;
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("fonts"); loadFonts().then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  if (!ok) return <AbsoluteFill style={{ background: "#0c0806" }} />;
  const si = shotIdx(t); const S = SHOTS[si]; const d = (SHOTS[si + 1]?.at ?? END) - S.at; const s = t - S.at; const u = clamp(s / d);
  const ox = S.car ? OXC : 0; const cam = S.cam(u, s, d, t);
  const jit = (a: number) => Math.sin(t * 0.9 + a) * 0.015 + Math.sin(t * 2.3 + a * 2) * 0.006;
  const p: V3 = [cam.p[0] + ox + jit(0), cam.p[1] + jit(1), cam.p[2] + jit(2)]; const l: V3 = [cam.l[0] + ox, cam.l[1] + jit(3) * 0.5, cam.l[2]];
  const focus = new THREE.Vector3(...p).distanceTo(new THREE.Vector3(...l));
  const local: V3 = [p[0] - ox, p[1], p[2]];
  const boundaries = SHOTS.slice(1).map((x) => x.at);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: cam.fov, position: p }} gl={{ antialias: true }}>
        <Rig p={p} l={l} fov={cam.fov} roll={(cam.roll ?? 0) + Math.sin(t * 0.6) * 0.004} />
        <ShotAge.Provider value={s}><group position={[ox, 0, 0]} key={S.car ? "car" : "store"}>{S.render(t, local)}</group></ShotAge.Provider>
        <PostFX focus={Math.min(focus, 40)} range={Math.max(1.6, focus * 0.5)} bokeh={3.0} frame={f} grain={0.2} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 48%, rgba(8,5,6,.42) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(255,200,120,0.06), rgba(90,120,200,0.07))", mixBlendMode: "soft-light" }} />
      <Captions t={t} />
      <Overlay t={t} w={width} h={height} />
      {!(timing as any).estimate ? <Audio src={staticFile("store/narration.wav")} volume={1} /> : null}
      <Audio src={staticFile("store/bed.wav")} volume={duck} />
      {[0, 12, 24, 36, 48].map((a) => sfx("amb", a, 0.5))}
      {boundaries.map((b) => sfx("whoosh", b - 0.3, 0.3))}
      {sfx("chime", ss(1) - 0.2, 0.5)}
      {[0, 1, 2, 3, 4, 5].map((i) => sfx("beep", ss(1) + 5 + i * 0.6, 0.0))}
      {[0, 1, 2].map((i) => sfx("cart", ss(1) + i * 1.1, 0.35))}
      {sfx("sigh", ss(4) - 0.1, 0.5)}{sfx("whoosh", ss(4) + 0.5, 0.4)}
      {sfx("error", ss(5) + 0.5, 0.6)}{sfx("error", ss(5) + 1.9, 0.5)}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => sfx("beep", ss(6) + 0.8 + i * 0.22, 0.45))}
      {[0, 1, 2, 3].map((i) => sfx("tick", ss(9) + 0.4 + i * 0.9, 0.5))}
      {sfx("idle", ss(10) - 0.2, 0.4)}{sfx("turn", ss(10) + 1.2, 0.35)}{sfx("turn", ss(10) + 1.6, 0.35)}{sfx("turn", ss(10) + 2.0, 0.35)}
      {sfx("beep", ss(12) + 0.5, 0.5)}{sfx("cha", ss(12) + 1.0, 0.55)}{sfx("bag", ss(12) + 0.2, 0.4)}
      {sfx("tading", se(12) + 0.2, 0.8)}
    </AbsoluteFill>
  );
};

/** Shorts cover (1080x1920). Render: npx remotion still src/index.ts StoreThumb out\otherline_thumb.png */
export const StoreThumb: React.FC = () => {
  const { width, height } = useVideoConfig();
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("fonts"); loadFonts().then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  if (!ok) return <AbsoluteFill style={{ background: "#0c0806" }} />;
  const t = ss(6) + 1.6; const q = samAt(t); const p: V3 = [q.x + 2.3, 1.7, q.z + 5.2]; const l: V3 = [q.x - 0.9, 1.9, q.z - 1.5];
  const stroke: React.CSSProperties = { fontFamily: "'Lilita One', sans-serif", textTransform: "uppercase", WebkitTextStroke: "20px #140a0c", paintOrder: "stroke fill", textShadow: "0 14px 0 rgba(0,0,0,.5), 0 0 60px rgba(0,0,0,.7)", lineHeight: 0.9, position: "absolute", left: 0, right: 0, textAlign: "center" };
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: 60, position: p }} gl={{ antialias: true }}>
        <Rig p={p} l={l} fov={60} roll={-0.04} />
        <Store t={t} cam={p} />
        <PostFX focus={6} range={14} bokeh={2.2} frame={0} grain={0.16} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(255,230,160,.22) 0%, rgba(0,0,0,0) 50%)", mixBlendMode: "screen" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 38%, rgba(8,5,6,.7) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(10,8,20,.8) 0%, rgba(10,8,20,0) 25%, rgba(10,8,20,0) 62%, rgba(10,8,20,.85) 100%)" }} />
      <div style={{ ...stroke, top: 90, fontSize: 170, color: "#fff" }}>The other line</div>
      <div style={{ ...stroke, bottom: 60, fontSize: 210, color: "#ffd84a", transform: "rotate(-3deg)", WebkitTextStroke: "22px #140a0c" }}>is always<br />faster</div>
      <div style={{ position: "absolute", top: 500, right: 40, fontFamily: "'Lilita One', sans-serif", fontSize: 100, color: "#fff", background: "#c7312a", padding: "8px 36px", borderRadius: 20, transform: "rotate(8deg)", boxShadow: "0 8px 0 rgba(0,0,0,.5)" }}>WHY?</div>
    </AbsoluteFill>
  );
};
