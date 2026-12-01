import * as THREE from "three";
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, useDelayRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { PostFX } from "../hotel/PostFX";
import { loadFonts } from "../full/fonts";
import { ShotAge } from "../eiffel/kit";
import { SENT, TOTAL, ss, se, wt, clamp, sm } from "./timeline";
import { PriceWorld, lerpPath, MiaPath } from "./world";
import timing from "./timing.json";

export const FPS = 30;
export const PRICE_TOTAL = TOTAL;
type V3 = [number, number, number];
type Cam = { p: V3; l: V3; fov: number; roll?: number };
const lv = (a: number[], b: number[], k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] as V3;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ez = (u: number) => { const k = clamp(u); return 0.5 * k + 0.5 * sm(k); };
const at = (i: number, f: number) => ss(i) + f * (se(i) - ss(i));
const mia = (t: number): V3 => { const m = lerpPath(MiaPath(), t); return [m.x, 0, m.z]; };
/** each shot is a function of time: p/l/fov at absolute time t, u = progress 0..1 inside the shot */
type Shot = { id: string; at: number; cam: (t: number, u: number) => Cam };
const SHOTS: Shot[] = [
  { id: "read", at: 0, cam: (t, u) => ({ p: lv([-2.4, 2.9, 8.2], [2.4, 2.9, 7.7], ez(u)), l: lv([-1.5, 2.9, 5.5], [1.5, 2.9, 5.5], ez(u)), fov: 40 }) },
  { id: "reveal", at: at(0, 0.45), cam: (t, u) => ({ p: lv([0, 3.2, 9.0], [0, 6.0, 19.5], ez(u)), l: lv([0, 2.4, 0], [0, 2.0, -8], u), fov: mix(52, 62, u) }) },
  { id: "estab", at: at(1, 0.0), cam: (t, u) => ({ p: lv([24, 8.5, 84], [12, 3.4, 52], ez(u)), l: lv([0, 3.0, 24], [3, 1.3, 36], ez(u)), fov: mix(56, 50, u) }) },
  { id: "enter", at: at(1, 0.3), cam: (t, u) => { const m = mia(t); return { p: lv([12, 1.7, 46], [5.5, 1.7, 27], ez(u)), l: [m[0], 1.6, m[2]], fov: 50 }; } },
  { id: "front", at: at(1, 0.62), cam: (t, u) => { const m = mia(t); return { p: [m[0] + 0.7, 1.55, m[2] - 3.3], l: [m[0], 1.6, m[2]], fov: mix(48, 40, u), roll: 0.02 }; } },
  { id: "rack1", at: at(2, 0.0), cam: (t, u) => ({ p: lv([-6.2, 1.5, -2.4], [-2.5, 1.5, -2.7], ez(u)), l: lv([-3.8, 1.5, -4.6], [-2.4, 1.33, -4.55], ez(u)), fov: mix(46, 34, u) }) },
  { id: "rack2", at: at(2, 0.34), cam: (t, u) => ({ p: lv([0.6, 1.5, -2.2], [2.5, 1.45, -2.7], ez(u)), l: lv([1.2, 1.5, -4.6], [2.7, 1.33, -4.55], ez(u)), fov: mix(46, 34, u) }) },
  { id: "lowMia", at: at(2, 0.68), cam: (t, u) => ({ p: lv([0, 0.6, 3.2], [0, 1.0, 1.6], ez(u)), l: [0, 1.65, -1.5], fov: mix(56, 46, u), roll: -0.03 * (1 - u) }) },
  { id: "eyes", at: at(3, 0.0), cam: (t, u) => { const m = mia(t); return { p: [m[0] + 0.4, 1.74, m[2] + 2.7], l: [m[0], 1.7, m[2]], fov: mix(34, 28, u) }; } },
  { id: "pan", at: at(3, 0.5), cam: (t, u) => ({ p: [0, 1.55, -1.7], l: lv([-2.5, 1.35, -4.55], [2.7, 1.35, -4.55], ez(u * 1.4)), fov: 50 }) },
  { id: "grab", at: at(4, 0.0), cam: (t, u) => { const m = mia(t); return { p: [m[0] + 1.4, 0.9, m[2] + 2.6], l: [m[0], 1.5, m[2]], fov: 52, roll: 0.05 * (1 - u) }; } },
  { id: "proud", at: at(4, 0.5), cam: (t, u) => { const m = mia(t); const a = mix(0.35, 2.8, ez(u)); return { p: [m[0] + Math.cos(a) * 3.2, 1.5, m[2] + Math.abs(Math.sin(a)) * 3.2 + 0.4], l: [m[0], 1.5, m[2]], fov: 44 }; } },
  { id: "scan", at: at(5, 0.0), cam: (t, u) => ({ p: lv([-0.6, 3.0, 8.6], [0.4, 3.0, 8.0], ez(u)), l: [0, 2.9, 5.5], fov: mix(36, 32, u) }) },
  { id: "pov", at: at(5, 0.3), cam: (t, u) => ({ p: lv([-1.6, 1.7, 4.2], [-2.2, 1.7, -1.0], ez(u)), l: lv([-3.0, 1.55, -4.6], [-2.6, 1.4, -4.6], ez(u)), fov: 62 }) },
  { id: "macro", at: at(5, 0.68), cam: (t, u) => ({ p: lv([-3.2, 1.6, -2.4], [-3.62, 1.46, -3.7], ez(u)), l: [-3.67, 1.38, -4.5], fov: mix(34, 22, u) }) },
  { id: "fly", at: at(6, 0.0), cam: (t, u) => ({ p: lv([14, 1.7, 7], [-12, 1.7, 6], ez(u)), l: lv([8, 1.5, 0], [-18, 1.5, -2], ez(u)), fov: 58 }) },
  { id: "deal", at: at(6, 0.5), cam: (t, u) => ({ p: lv([-1.2, 2.4, 12.2], [0.4, 3.0, 10.2], ez(u)), l: [0.2, 3.0, 5.5], fov: mix(52, 46, u) }) },
  { id: "tables", at: at(7, 0.0), cam: (t, u) => ({ p: lv([-9.5, 2.0, -6.0], [9.5, 2.0, -6.2], ez(u)), l: lv([-5, 1.3, -11.5], [8, 1.3, -11.5], ez(u)), fov: 50 }) },
  { id: "crowd", at: at(7, 0.55), cam: (t, u) => ({ p: lv([-4.0, 1.7, -4.4], [1.5, 1.9, -5.0], ez(u)), l: lv([-5, 1.3, -10.6], [1, 1.3, -10.6], ez(u)), fov: mix(48, 42, u) }) },
  { id: "poster", at: at(8, 0.0), cam: (t, u) => ({ p: lv([19.6, 1.5, 4.0], [10.0, 3.9, 4.0], ez(u)), l: lv([22.6, 0.95, 4.0], [22.6, 3.9, 4.0], ez(u)), fov: mix(36, 60, u) }) },
  { id: "round", at: at(9, 0.0), cam: (t, u) => ({ p: lv([2.6, 2.4, 11.4], [-0.8, 3.0, 9.4], ez(u)), l: [0, 2.9, 5.5], fov: mix(52, 44, u) }) },
  { id: "smart", at: at(9, 0.5), cam: (t, u) => { const m = mia(t); return { p: [m[0] - 0.7, 1.7, m[2] + 1.6], l: [m[0], 1.7, m[2]], fov: mix(36, 30, u), roll: 0.03 }; } },
  { id: "desk", at: at(10, 0.0), cam: (t, u) => ({ p: lv([-9.2, 1.9, -6.8], [-11.6, 1.75, -7.8], ez(u)), l: [-14.7, 1.6, -12.4], fov: 46 }) },
  { id: "out", at: at(10, 0.55), cam: (t, u) => ({ p: lv([-11.6, 1.75, -7.8], [2, 9, 62], ez(u)), l: lv([-14.4, 1.6, -12.4], [0, 3.5, 20], ez(u)), fov: mix(46, 62, ez(u)) }) },
];
const END = TOTAL;
const idx = (t: number) => { let k = 0; for (let i = 0; i < SHOTS.length; i++) if (t >= SHOTS[i].at) k = i; return k; };
const shotU = (i: number, t: number) => clamp((t - SHOTS[i].at) / Math.max(0.01, (SHOTS[i + 1]?.at ?? END) - SHOTS[i].at));
const pose = (i: number, t: number) => SHOTS[i].cam(t, shotU(i, t));
const BLEND = 0.55;
/** camera = current shot path; for the first 0.55 s it flies in from where the previous shot's path would be (no cut, no fade) */
const camAt = (t: number): { c: Cam; b: number } => {
  const i = idx(t); const cur = pose(i, t); const s = t - SHOTS[i].at;
  if (i === 0 || s >= BLEND) return { c: cur, b: 0 };
  const prev = pose(i - 1, t); const k = sm(s / BLEND); const c: Cam = { p: lv(prev.p, cur.p, k), l: lv(prev.l, cur.l, k), fov: mix(prev.fov, cur.fov, k), roll: mix(prev.roll ?? 0, cur.roll ?? 0, k) };
  return { c, b: Math.sin(Math.PI * k) };
};
const EVENTS = [{ t: at(3, 0.25), a: 0.035 }, { t: at(4, 0.4), a: 0.045 }, { t: at(5, 0.02), a: 0.06 }, { t: at(6, 0.55), a: 0.03 }, { t: at(9, 0.4), a: 0.05 }, { t: at(10, 0.8), a: 0.04 }];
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

const BED_VOL = 0.14;
const duck = (f: number) => { const t = f / FPS; for (const s of SENT) if (t > s.start - 0.25 && t < s.end + 0.35) return BED_VOL * 0.5; return BED_VOL; };
const sfx = (name: string, atT: number, vol = 0.6) => (
  <Sequence key={`${name}${atT}`} from={Math.max(0, Math.round(atT * FPS))} layout="none"><Audio src={staticFile(`price/sfx_${name}.wav`)} volume={vol} /></Sequence>
);
export const PriceVideo: React.FC = () => {
  const f = useCurrentFrame(); const { width, height } = useVideoConfig(); const t = f / FPS;
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("fonts"); loadFonts().then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  if (!ok) return <AbsoluteFill style={{ background: "#0c0806" }} />;
  const si = idx(t); const sAge = t - SHOTS[si].at; const { c: cam, b } = camAt(t);
  // reactive camera: damped wobble after story beats, heartbeat while Mia is tempted, walking bob in first-person shots
  let wob = 0; for (const e of EVENTS) { const tau = t - e.t; if (tau > 0 && tau < 1.6) wob += e.a * Math.exp(-3.2 * tau) * Math.sin(17 * tau); }
  const heart = t > at(2, 0.7) && t < at(4, 0.0) ? Math.pow(Math.max(0, Math.sin(2 * Math.PI * 1.35 * t)), 6) : 0;
  const bob = SHOTS[si].id === "pov" ? Math.sin(t * 7.5) * 0.045 : 0;
  const jit = (a: number) => Math.sin(t * 0.9 + a) * 0.012 + Math.sin(t * 2.3 + a * 2) * 0.005;
  const p: V3 = [cam.p[0] + jit(0), cam.p[1] + jit(1) + bob, cam.p[2] + jit(2)]; const l: V3 = [cam.l[0], cam.l[1] + jit(3) * 0.5, cam.l[2]];
  const fov = cam.fov * (1 + 0.025 * heart) + 12 * b; const roll = (cam.roll ?? 0) + wob + 0.05 * b * Math.sin(si * 2.1) + Math.sin(t * 0.6) * 0.004;
  const focus = new THREE.Vector3(...p).distanceTo(new THREE.Vector3(...l));
  const mode: "tag" | "rounded" = t > at(9, 0.46) ? "rounded" : "tag";
  const bounds = SHOTS.slice(1).map((x) => x.at);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ filter: b > 0.02 ? `blur(${(b * 3.2).toFixed(2)}px)` : "none" }}>
        <ThreeCanvas width={width} height={height} flat shadows camera={{ fov, position: p }} gl={{ antialias: true }}>
          <Rig p={p} l={l} fov={fov} roll={roll} />
          <ShotAge.Provider value={sAge}><PriceWorld t={t} cam={p} priceMode={mode} /></ShotAge.Provider>
          <PostFX focus={Math.min(focus, 36)} range={Math.max(1.6, focus * 0.5)} bokeh={3.0} frame={f} grain={0.2} />
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 50%, rgba(8,5,6,.38) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(255,210,140,0.06), rgba(90,120,200,0.06))", mixBlendMode: "soft-light" }} />
      <Captions t={t} />
      {t < 0.35 ? <AbsoluteFill style={{ background: `rgba(10,8,6,${1 - t / 0.35})` }} /> : null}
      {!(timing as any).estimate ? <Audio src={staticFile("price/narration.wav")} volume={1} /> : null}
      <Audio src={staticFile("price/bed.wav")} volume={duck} />
      {[0, 12, 24, 36, 48].map((a) => sfx("amb", a, 0.5))}
      {bounds.map((x) => sfx("whoosh", x - 0.15, 0.3))}
      {sfx("chime", ss(1) + 0.2, 0.5)}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => sfx("swish", at(2, 0.04) + i * 0.38, 0.22))}
      {Array.from({ length: 8 }, (_, i) => sfx("beat", at(2, 0.7) + i * 0.74, 0.5))}
      {sfx("gasp", at(3, 0.25), 0.45)}{sfx("pop", at(4, 0.4), 0.5)}{sfx("sparkle", at(4, 0.45), 0.4)}
      {sfx("beep", at(5, 0.04), 0.4)}{sfx("pop", wt(6, 13) - 0.1, 0.55)}{sfx("sparkle", wt(6, 13), 0.4)}
      {sfx("crowd", at(7, 0.1), 0.45)}{sfx("pop", at(7, 0.7), 0.4)}
      {sfx("sparkle", at(9, 0.46), 0.55)}{sfx("pop", at(9, 0.46), 0.5)}
      {sfx("beep", ss(10) + 3.0, 0.45)}{sfx("cha", ss(10) + 3.3, 0.55)}
      {sfx("tading", se(10) + 0.2, 0.8)}
    </AbsoluteFill>
  );
};

/** Shorts cover (1080x1920). Render: npx remotion still src/index.ts PriceThumb out\price_thumb.png */
export const PriceThumb: React.FC = () => {
  const { width, height } = useVideoConfig();
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("fonts"); loadFonts().then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  if (!ok) return <AbsoluteFill style={{ background: "#0c0806" }} />;
  const t = at(2, 0.62); const p: V3 = [1.3, 1.5, 3.2]; const l: V3 = [-0.4, 1.95, -3.0];
  const stroke: React.CSSProperties = { fontFamily: "'Lilita One', sans-serif", textTransform: "uppercase", WebkitTextStroke: "20px #140a0c", paintOrder: "stroke fill", textShadow: "0 14px 0 rgba(0,0,0,.5), 0 0 60px rgba(0,0,0,.7)", lineHeight: 0.9, position: "absolute", left: 0, right: 0, textAlign: "center" };
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: 56, position: p }} gl={{ antialias: true }}>
        <Rig p={p} l={l} fov={56} roll={-0.03} />
        <PriceWorld t={t} cam={p} />
        <PostFX focus={5.5} range={14} bokeh={2.2} frame={0} grain={0.16} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(255,230,160,.2) 0%, rgba(0,0,0,0) 50%)", mixBlendMode: "screen" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 40%, rgba(8,5,6,.65) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(10,8,20,.78) 0%, rgba(10,8,20,0) 26%, rgba(10,8,20,0) 62%, rgba(10,8,20,.85) 100%)" }} />
      <div style={{ ...stroke, top: 80, fontSize: 150, color: "#fff" }}>Why prices<br />end in</div>
      <div style={{ ...stroke, bottom: 40, fontSize: 380, color: "#ffd84a", transform: "rotate(-3deg)", WebkitTextStroke: "26px #140a0c" }}>.99</div>
    </AbsoluteFill>
  );
};
